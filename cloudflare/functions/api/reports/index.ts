import { errorResponse, jsonResponse, parseJsonBody, type Env } from '../_lib/http';
import { getBangkokIsoNow, writeAuditLog } from '../_lib/db';
import { sendTelegramSafetyAlert } from '../_lib/telegram';
import type { QuickReportPayload, ReportRecord, WorkMode } from '../../../shared/types';

function mapRowToReport(row: Record<string, unknown>): ReportRecord {
  return {
    recordId: String(row.record_id || ''),
    createdAt: String(row.created_at || ''),
    mode: (String(row.mode || 'OPD').toUpperCase() === 'IPD' ? 'IPD' : 'OPD') as WorkMode,
    reporterAlias: String(row.reporter_alias || 'Anon'),
    rawTranscript: String(row.raw_transcript || ''),
    normalizedTranscript: String(row.normalized_transcript || ''),
    parserVersion: String(row.parser_version || ''),
    confidence: String(row.parser_confidence || 'High'),
    legacyCode: String(row.legacy_code || ''),
    errorType: String(row.error_type_th || ''),
    process: String(row.process || ''),
    processStage: String(row.process_stage_code || ''),
    detectedStage: String(row.detected_stage_code || ''),
    drugName: String(row.drug_name || ''),
    strength: String(row.strength || ''),
    actual: String(row.actual_value || ''),
    expected: String(row.expected_value || ''),
    hn: String(row.hn || ''),
    an: String(row.an || ''),
    wardClinic: String(row.ward_clinic || ''),
    status: String(row.status || 'Confirmed'),
    isLasa: Number(row.is_lasa) === 1,
    lasaType: String(row.lasa_type || ''),
    lasaPairKey: String(row.lasa_pair_key || ''),
    lasaPrescribed: String(row.lasa_prescribed_drug || ''),
    lasaDispensed: String(row.lasa_dispensed_drug || ''),
    isHad: Number(row.is_had) === 1,
    hadCategory: String(row.had_category || ''),
    hadDrug: String(row.had_drug || ''),
    voidReason: String(row.void_reason || ''),
    updatedAt: String(row.updated_at || ''),
    reviewRequired: Number(row.review_required) === 1,
    reviewedAt: String(row.reviewed_at || ''),
    reviewedBy: String(row.reviewed_by || ''),
  };
}

// GET /api/reports?deviceSessionId=...&limit=10
// Privacy-first: ONLY returns reports from the requesting deviceSessionId.
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const deviceSessionId = (url.searchParams.get('deviceSessionId') || '').trim();
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') || 15)));

  if (!deviceSessionId) {
    return jsonResponse({ success: true, reports: [] });
  }

  try {
    const { results } = await env.DB.prepare(
      `SELECT * FROM me_log
       WHERE device_session_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
    )
      .bind(deviceSessionId, limit)
      .all<Record<string, unknown>>();

    return jsonResponse({
      success: true,
      reports: (results || []).map(mapRowToReport),
    });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};

// POST /api/reports — Save Quick Cat B Report
export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  try {
    const reportData = await parseJsonBody<QuickReportPayload>(request);

    // Cat B Hard Stop Verification
    if (reportData.catBEligible === false || reportData.patientReached === 'Yes') {
      return errorResponse('เหตุการณ์นี้ยาถึงตัวผู้ป่วยแล้ว ไม่สามารถบันทึกเป็น Category B ได้', 400);
    }

    const recordId = crypto.randomUUID();
    const nowIso = getBangkokIsoNow();
    const reporterAlias = String(reportData.reporterAlias || 'Anon').trim() || 'Anon';
    const deviceSessionId = String(reportData.deviceSessionId || '').trim();
    const mode: WorkMode = String(reportData.mode || 'OPD').toUpperCase() === 'IPD' ? 'IPD' : 'OPD';
    const reviewRequired = reportData.confidence && reportData.confidence !== 'High' ? 1 : 0;

    await env.DB.prepare(
      `INSERT INTO me_log (
        record_id, created_at, mode, reporter_alias, device_session_id,
        raw_transcript, normalized_transcript, parser_version, parser_confidence,
        needed_clarification, clarification_id, process, process_stage_code,
        standard_error_code, error_type_th, legacy_code, legacy_event,
        detected_stage_code, drug_name, strength, actual_value, expected_value,
        hn, an, ward_clinic, severity, patient_reached, status,
        confirmed_at, review_required, reviewed_at, reviewed_by,
        is_lasa, lasa_type, lasa_prescribed_drug, lasa_dispensed_drug, lasa_pair_key, trade_name,
        is_had, had_category, had_drug, void_reason, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, 'B', 'No', 'Confirmed',
        ?, ?, '', '',
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, '', ''
      )`,
    )
      .bind(
        recordId,
        nowIso,
        mode,
        reporterAlias,
        deviceSessionId,
        reportData.rawTranscript || '',
        reportData.normalizedTranscript || '',
        reportData.parserVersion || '1.0.0',
        reportData.confidence || 'High',
        reportData.neededClarification ? 1 : 0,
        reportData.clarificationId || '',
        reportData.process || '',
        reportData.processStage || '',
        reportData.standardErrorCode || '',
        reportData.errorType || '',
        reportData.legacyCode || '',
        reportData.legacyEvent || '',
        reportData.detectedStage || '',
        reportData.drugName || '',
        reportData.strength || '',
        reportData.actual || '',
        reportData.expected || '',
        reportData.hn || '',
        reportData.an || '',
        reportData.wardClinic || '',
        nowIso,
        reviewRequired,
        reportData.isLasa ? 1 : 0,
        reportData.lasaType || '',
        reportData.lasaPrescribed || '',
        reportData.lasaDispensed || '',
        reportData.lasaPairKey || '',
        reportData.tradeName || '',
        reportData.isHad ? 1 : 0,
        reportData.hadCategory || '',
        reportData.hadDrug || '',
      )
      .run();

    await writeAuditLog(env.DB, {
      recordId,
      reporterAlias,
      deviceSessionId,
      action: 'CREATE_REPORT',
      fieldName: 'ALL',
      oldValue: '',
      newValue: JSON.stringify({
        legacyCode: reportData.legacyCode,
        errorType: reportData.errorType,
        mode,
        isLasa: Boolean(reportData.isLasa),
        isHad: Boolean(reportData.isHad),
      }),
      source: 'QuickReporter',
    });

    // Non-blocking Telegram alert via Cloudflare waitUntil
    waitUntil(
      sendTelegramSafetyAlert(env, { ...reportData, mode, reporterAlias }, recordId, nowIso).catch(() => {
        // Ignore alert errors so report saving never fails
      }),
    );

    return jsonResponse({
      success: true,
      recordId,
      createdAt: nowIso,
    });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
