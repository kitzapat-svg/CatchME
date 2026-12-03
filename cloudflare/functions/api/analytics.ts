import { errorResponse, jsonResponse, parseJsonBody, type Env } from './_lib/http';
import { verifyAdminPin } from './_lib/db';

interface AnalyticsRequestBody {
  pin?: string;
  timeRange?: '7d' | '30d' | 'month' | 'all';
  filterMode?: 'ALL' | 'OPD' | 'IPD';
  exportCsv?: boolean;
}

function getCutoffIso(timeRange: string): string | null {
  const now = new Date();
  if (timeRange === '7d') return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  if (timeRange === '30d') return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  if (timeRange === 'month') return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  return null;
}

function csvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await parseJsonBody<AnalyticsRequestBody>(request);
    const auth = await verifyAdminPin(env, body.pin);
    if (!auth.success) {
      return errorResponse(auth.error || 'รหัส PIN ไม่ถูกต้อง', 401);
    }

    const timeRange = body.timeRange || '30d';
    const filterMode = (body.filterMode || 'ALL').toUpperCase();
    const cutoff = getCutoffIso(timeRange);

    const conditions: string[] = [];
    const bindings: unknown[] = [];
    if (cutoff) {
      conditions.push('created_at >= ?');
      bindings.push(cutoff);
    }
    if (filterMode !== 'ALL') {
      conditions.push('mode = ?');
      bindings.push(filterMode);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const stmt = env.DB.prepare(`SELECT * FROM me_log ${whereClause} ORDER BY created_at DESC`);
    const { results } = bindings.length
      ? await stmt.bind(...bindings).all<Record<string, unknown>>()
      : await stmt.all<Record<string, unknown>>();

    const rows = results || [];

    if (body.exportCsv) {
      const headers = [
        'record_id', 'created_at', 'mode', 'reporter_alias', 'raw_transcript',
        'process', 'legacy_code', 'error_type_th', 'detected_stage_code',
        'drug_name', 'strength', 'actual_value', 'expected_value',
        'hn', 'an', 'ward_clinic', 'severity', 'patient_reached', 'status',
        'is_lasa', 'lasa_type', 'lasa_pair_key', 'is_had', 'had_category', 'had_drug',
        'reviewed_at', 'reviewed_by', 'void_reason',
      ];
      const csvLines = [
        headers.join(','),
        ...rows.map((r) => headers.map((h) => csvCell(r[h])).join(',')),
      ];
      const dateTag = new Date().toISOString().slice(0, 10);
      return jsonResponse({
        success: true,
        filename: `CatchME_CatB_${filterMode}_${timeRange}_${dateTag}.csv`,
        csvContent: '\uFEFF' + csvLines.join('\r\n'),
        rowCount: rows.length,
      });
    }

    let totalNearMiss = 0;
    let hadCount = 0;
    let lasaCount = 0;
    let opdCount = 0;
    let ipdCount = 0;
    let voidCount = 0;
    let reviewedCount = 0;
    const stages = { Prescribing: 0, Transcribing: 0, 'Pre-dispensing': 0, Other: 0 };
    const errorCounts: Record<string, number> = {};
    const hadCatCounts = { cat1: 0, cat2: 0, cat3: 0 };
    const hadDrugCounts: Record<string, number> = {};

    for (const row of rows) {
      const voidReason = String(row.void_reason || '').trim();
      const status = String(row.status || '').toUpperCase();
      if (voidReason !== '' || status === 'VOID') {
        voidCount++;
        continue;
      }

      totalNearMiss++;
      const rowMode = String(row.mode || 'OPD').toUpperCase();
      if (rowMode === 'IPD') ipdCount++;
      else opdCount++;

      const proc = String(row.process || '').trim();
      const code = String(row.legacy_code || '').trim();
      if (proc === 'Prescribing' || /^A\d+/i.test(code)) stages.Prescribing++;
      else if (proc === 'Transcribing' || /^E\d+/i.test(code)) stages.Transcribing++;
      else if (proc === 'Pre-dispensing' || /^B\d+/i.test(code)) stages['Pre-dispensing']++;
      else stages.Other++;

      if (Number(row.is_had) === 1) {
        hadCount++;
        const hadCat = String(row.had_category || '');
        const hadDrug = String(row.had_drug || '').trim();
        if (/กลุ่มที่ 1|หมวดที่ 1|รุนแรงสูง|แคบ/i.test(hadCat)) hadCatCounts.cat1++;
        else if (/กลุ่มที่ 2|หมวดที่ 2|เสพติด|จิตประสาท/i.test(hadCat)) hadCatCounts.cat2++;
        else if (/กลุ่มที่ 3|หมวดที่ 3|scar|รุนแรง/i.test(hadCat)) hadCatCounts.cat3++;
        else hadCatCounts.cat1++;
        if (hadDrug) hadDrugCounts[hadDrug] = (hadDrugCounts[hadDrug] || 0) + 1;
      }

      if (Number(row.is_lasa) === 1) lasaCount++;

      const errLabel = `${code ? `${code}: ` : ''}${String(row.error_type_th || 'ไม่ระบุ')}`;
      errorCounts[errLabel] = (errorCounts[errLabel] || 0) + 1;

      if (String(row.reviewed_at || '').trim() !== '') reviewedCount++;
    }

    const topErrors = Object.entries(errorCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topDrugs = Object.entries(hadDrugCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    let topStage = '-';
    let maxStage = 0;
    for (const [stage, count] of Object.entries(stages)) {
      if (count > maxStage) {
        maxStage = count;
        topStage = stage;
      }
    }

    return jsonResponse({
      success: true,
      summary: {
        totalNearMiss,
        hadCount,
        lasaCount,
        topStage,
        opdCount,
        ipdCount,
        stages,
        topErrors,
        hadBreakdown: {
          ...hadCatCounts,
          topDrugs,
        },
        reviewedCount,
        voidCount,
      },
    });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
