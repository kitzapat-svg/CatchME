import { errorResponse, jsonResponse, parseJsonBody, type Env } from '../_lib/http';
import { getBangkokIsoNow, writeAuditLog } from '../_lib/db';

interface PatchReportBody {
  action?: 'update' | 'void';
  deviceSessionId?: string;
  reporterAlias?: string;
  reason?: string;
  updateData?: {
    legacyCode?: string;
    errorType?: string;
    process?: string;
    detectedStage?: string;
    drugName?: string;
    strength?: string;
    actual?: string;
    expected?: string;
    hn?: string;
    an?: string;
    wardClinic?: string;
    isLasa?: boolean;
    lasaType?: string;
    lasaPairKey?: string;
    isHad?: boolean;
    hadDrug?: string;
    hadCategory?: string;
  };
}

// GET /api/reports/:id
export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const recordId = String(params.id || '').trim();
  if (!recordId) return errorResponse('ไม่พบรหัสรายงาน', 400);

  try {
    const row = await env.DB.prepare('SELECT * FROM me_log WHERE record_id = ?')
      .bind(recordId)
      .first<Record<string, unknown>>();
    if (!row) return errorResponse('ไม่พบรายงานนี้ในระบบ', 404);

    const { results: reviews } = await env.DB.prepare(
      'SELECT * FROM me_review WHERE record_id = ? ORDER BY reviewed_at DESC',
    )
      .bind(recordId)
      .all<Record<string, unknown>>();

    return jsonResponse({
      success: true,
      report: {
        recordId: String(row.record_id),
        createdAt: String(row.created_at),
        mode: String(row.mode || 'OPD'),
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
        reviews: (reviews || []).map((r) => ({
          reviewId: String(r.review_id),
          recordId: String(r.record_id),
          reviewedAt: String(r.reviewed_at),
          reviewedBy: String(r.reviewed_by),
          lasa: Number(r.lasa) === 1,
          lasaPair: String(r.lasa_pair || ''),
          had: Number(r.had) === 1,
          hadDrug: String(r.had_drug || ''),
          contributingFactors: String(r.contributing_factors || ''),
          rootCauseNote: String(r.root_cause_note || ''),
          immediateAction: String(r.immediate_action || ''),
          correctiveAction: String(r.corrective_action || ''),
          followUpRequired: Number(r.follow_up_required) === 1,
          followUpDue: String(r.follow_up_due || ''),
          reviewStatus: String(r.review_status || 'Completed'),
          reviewNote: String(r.review_note || ''),
        })),
      },
    });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};

// PATCH /api/reports/:id — Update or Void report
export const onRequestPatch: PagesFunction<Env> = async ({ params, request, env }) => {
  const recordId = String(params.id || '').trim();
  if (!recordId) return errorResponse('ไม่พบรหัสรายงาน', 400);

  try {
    const body = await parseJsonBody<PatchReportBody>(request);
    const existing = await env.DB.prepare('SELECT * FROM me_log WHERE record_id = ?')
      .bind(recordId)
      .first<Record<string, unknown>>();
    if (!existing) return errorResponse('ไม่พบรายงานนี้ในระบบ', 404);

    const nowIso = getBangkokIsoNow();
    const reporterAlias = String(body.reporterAlias || existing.reporter_alias || 'Anon').trim();
    const deviceSessionId = String(body.deviceSessionId || '').trim();

    if (body.action === 'void') {
      const reason = String(body.reason || '').trim();
      if (!reason) return errorResponse('กรุณาระบุเหตุผลในการยกเลิกรายงาน (VOID)', 400);

      await env.DB.prepare(
        `UPDATE me_log SET status = 'VOID', void_reason = ?, updated_at = ? WHERE record_id = ?`,
      )
        .bind(reason, nowIso, recordId)
        .run();

      await writeAuditLog(env.DB, {
        recordId,
        reporterAlias,
        deviceSessionId,
        action: 'VOID_REPORT',
        fieldName: 'status',
        oldValue: String(existing.status || 'Confirmed'),
        newValue: `VOID (${reason})`,
        source: 'ReportDetail',
      });

      return jsonResponse({ success: true, recordId, status: 'VOID', updatedAt: nowIso });
    }

    const u = body.updateData || {};
    await env.DB.prepare(
      `UPDATE me_log SET
        legacy_code = ?,
        error_type_th = ?,
        process = ?,
        detected_stage_code = ?,
        drug_name = ?,
        strength = ?,
        actual_value = ?,
        expected_value = ?,
        hn = ?,
        an = ?,
        ward_clinic = ?,
        is_lasa = ?,
        lasa_type = ?,
        lasa_pair_key = ?,
        is_had = ?,
        had_drug = ?,
        had_category = ?,
        updated_at = ?
      WHERE record_id = ?`,
    )
      .bind(
        u.legacyCode ?? existing.legacy_code,
        u.errorType ?? existing.error_type_th,
        u.process ?? existing.process,
        u.detectedStage ?? existing.detected_stage_code,
        u.drugName ?? existing.drug_name,
        u.strength ?? existing.strength,
        u.actual ?? existing.actual_value,
        u.expected ?? existing.expected_value,
        u.hn ?? existing.hn,
        u.an ?? existing.an,
        u.wardClinic ?? existing.ward_clinic,
        u.isLasa !== undefined ? (u.isLasa ? 1 : 0) : existing.is_lasa,
        u.lasaType ?? existing.lasa_type,
        u.lasaPairKey ?? existing.lasa_pair_key,
        u.isHad !== undefined ? (u.isHad ? 1 : 0) : existing.is_had,
        u.hadDrug ?? existing.had_drug,
        u.hadCategory ?? existing.had_category,
        nowIso,
        recordId,
      )
      .run();

    await writeAuditLog(env.DB, {
      recordId,
      reporterAlias,
      deviceSessionId,
      action: 'UPDATE_REPORT',
      fieldName: 'FIELDS',
      oldValue: JSON.stringify({ legacyCode: existing.legacy_code, drugName: existing.drug_name }),
      newValue: JSON.stringify(u),
      source: 'ReportDetail',
    });

    return jsonResponse({ success: true, recordId, updatedAt: nowIso });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
