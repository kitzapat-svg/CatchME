import { errorResponse, jsonResponse, type Env } from '../_lib/http';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    const { results } = await env.DB.prepare(
      `SELECT had_id, generic_name, trade_names, dosage_form, strengths, category_no, category_name, alert_message, active
       FROM had_master
       WHERE active = 1
       ORDER BY category_no ASC, had_id ASC`,
    ).all<Record<string, unknown>>();

    const items = (results || []).map((r) => ({
      hadId: String(r.had_id),
      genericName: String(r.generic_name),
      tradeNames: String(r.trade_names || ''),
      dosageForm: String(r.dosage_form || ''),
      strengths: String(r.strengths || ''),
      categoryNo: Number(r.category_no || 1),
      categoryName: String(r.category_name || ''),
      alertMessage: String(r.alert_message || ''),
      active: Number(r.active) === 1,
    }));

    return jsonResponse({ success: true, items });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
