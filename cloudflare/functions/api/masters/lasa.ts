import { errorResponse, jsonResponse, parseJsonBody, type Env } from '../_lib/http';
import { getBangkokIsoNow, writeAuditLog } from '../_lib/db';

interface PromoteLasaBody {
  drug1: string;
  drug2: string;
  lasaType?: string;
  scope?: string;
  riskLevel?: string;
  tallman1?: string;
  tallman2?: string;
  notes?: string;
  reporterAlias?: string;
}

// GET /api/masters/lasa (?emerging=1&mode=ALL&threshold=2)
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const isEmerging = url.searchParams.get('emerging') === '1';

  try {
    const { results: masterRows } = await env.DB.prepare(
      `SELECT pair_id, drug_1, drug_2, lasa_type, scope, risk_level, tallman_1, tallman_2, notes, active
       FROM lasa_master
       WHERE active = 1
       ORDER BY scope DESC, pair_id ASC`,
    ).all<Record<string, unknown>>();

    const items = (masterRows || []).map((r) => ({
      pairId: String(r.pair_id),
      drug1: String(r.drug_1),
      drug2: String(r.drug_2),
      lasaType: String(r.lasa_type || 'Look-alike'),
      scope: String(r.scope || 'OPD'),
      riskLevel: String(r.risk_level || 'Standard'),
      tallman1: String(r.tallman_1 || r.drug_1),
      tallman2: String(r.tallman_2 || r.drug_2),
      notes: String(r.notes || ''),
      active: Number(r.active) === 1,
    }));

    if (!isEmerging) {
      return jsonResponse({ success: true, items });
    }

    const modeFilter = (url.searchParams.get('mode') || 'ALL').toUpperCase();
    const threshold = Math.max(1, Number(url.searchParams.get('threshold') || 2));

    const existingSet = new Set<string>();
    for (const m of items) {
      const a = m.drug1.toLowerCase().trim();
      const b = m.drug2.toLowerCase().trim();
      existingSet.add([a, b].sort().join('__'));
    }

    const query =
      modeFilter !== 'ALL'
        ? env.DB.prepare(
            `SELECT lasa_pair_key, lasa_prescribed_drug, lasa_dispensed_drug, lasa_type, mode, created_at
             FROM me_log
             WHERE status != 'VOID' AND is_lasa = 1 AND mode = ?`,
          ).bind(modeFilter)
        : env.DB.prepare(
            `SELECT lasa_pair_key, lasa_prescribed_drug, lasa_dispensed_drug, lasa_type, mode, created_at
             FROM me_log
             WHERE status != 'VOID' AND is_lasa = 1`,
          );

    const { results: logs } = await query.all<Record<string, unknown>>();
    const grouped = new Map<
      string,
      { pairKey: string; drug1: string; drug2: string; count: number; scope: string; lasaType: string; lastSeen: string }
    >();

    for (const row of logs || []) {
      const d1 = String(row.lasa_prescribed_drug || '').trim();
      const d2 = String(row.lasa_dispensed_drug || '').trim();
      if (!d1 || !d2) continue;
      const canonical = [d1.toLowerCase(), d2.toLowerCase()].sort().join('__');
      if (existingSet.has(canonical)) continue;

      const prev = grouped.get(canonical);
      const createdAt = String(row.created_at || '');
      if (prev) {
        prev.count += 1;
        if (createdAt > prev.lastSeen) prev.lastSeen = createdAt;
      } else {
        grouped.set(canonical, {
          pairKey: String(row.lasa_pair_key || canonical),
          drug1: d1,
          drug2: d2,
          count: 1,
          scope: String(row.mode || 'OPD'),
          lasaType: String(row.lasa_type || 'Look-alike'),
          lastSeen: createdAt,
        });
      }
    }

    const emerging = Array.from(grouped.values())
      .filter((p) => p.count >= threshold)
      .sort((a, b) => b.count - a.count);

    return jsonResponse({ success: true, items: emerging });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};

// POST /api/masters/lasa — Promote emerging pair into LASA Master
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await parseJsonBody<PromoteLasaBody>(request);
    const drug1 = String(body.drug1 || '').trim();
    const drug2 = String(body.drug2 || '').trim();
    if (!drug1 || !drug2) {
      return errorResponse('กรุณาระบุชื่อยาทั้ง 2 รายการ', 400);
    }

    const scope = String(body.scope || 'OPD').toUpperCase() === 'IPD' ? 'IPD' : 'OPD';
    const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM lasa_master WHERE scope = ?')
      .bind(scope)
      .first<{ cnt: number }>();
    const nextNum = String((countRow?.cnt || 0) + 1).padStart(2, '0');
    const pairId = `LASA-${scope}-${nextNum}-${Date.now().toString().slice(-3)}`;
    const nowIso = getBangkokIsoNow();

    await env.DB.prepare(
      `INSERT INTO lasa_master (pair_id, drug_1, drug_2, lasa_type, scope, risk_level, tallman_1, tallman_2, notes, active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    )
      .bind(
        pairId,
        drug1,
        drug2,
        body.lasaType || 'Look-alike',
        scope,
        body.riskLevel || 'Standard',
        body.tallman1 || drug1,
        body.tallman2 || drug2,
        body.notes || 'เพิ่มจากระบบเฝ้าระวัง Emerging LASA',
        nowIso,
      )
      .run();

    await writeAuditLog(env.DB, {
      recordId: pairId,
      reporterAlias: body.reporterAlias || 'Pharmacist',
      deviceSessionId: '',
      action: 'PROMOTE_LASA',
      fieldName: 'lasa_master',
      oldValue: '',
      newValue: `${drug1} <-> ${drug2}`,
      source: 'LasaSurveillance',
    });

    return jsonResponse({
      success: true,
      pairId,
      message: `เพิ่มคู่ยา LASA (${drug1} ↔ ${drug2}) เข้าสู่บัญชีหลักเรียบร้อยแล้ว`,
    });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
