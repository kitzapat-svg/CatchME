import { errorResponse, jsonResponse, parseJsonBody, type Env } from './_lib/http';
import { getBangkokIsoNow, writeAuditLog } from './_lib/db';

interface ReviewPayload {
  recordId: string;
  reviewedBy: string;
  deviceSessionId?: string;
  lasa?: boolean;
  lasaPair?: string;
  had?: boolean;
  hadDrug?: string;
  contributingFactors?: string;
  rootCauseNote?: string;
  immediateAction?: string;
  correctiveAction?: string;
  followUpRequired?: boolean;
  followUpDue?: string;
  reviewStatus?: string;
  reviewNote?: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await parseJsonBody<ReviewPayload>(request);
    if (!body.recordId) return errorResponse('ไม่พบรหัสรายงาน (recordId)', 400);

    const reviewId = crypto.randomUUID();
    const nowIso = getBangkokIsoNow();
    const reviewer = String(body.reviewedBy || 'Pharmacist').trim() || 'Pharmacist';

    await env.DB.prepare(
      `INSERT INTO me_review (
        review_id, record_id, reviewed_at, reviewed_by, lasa, lasa_pair,
        had, had_drug, contributing_factors, root_cause_note,
        immediate_action, corrective_action, follow_up_required,
        follow_up_due, review_status, review_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        reviewId,
        body.recordId,
        nowIso,
        reviewer,
        body.lasa ? 1 : 0,
        body.lasaPair || '',
        body.had ? 1 : 0,
        body.hadDrug || '',
        body.contributingFactors || '',
        body.rootCauseNote || '',
        body.immediateAction || '',
        body.correctiveAction || '',
        body.followUpRequired ? 1 : 0,
        body.followUpDue || '',
        body.reviewStatus || 'Completed',
        body.reviewNote || '',
      )
      .run();

    await env.DB.prepare(
      `UPDATE me_log SET reviewed_at = ?, reviewed_by = ?, review_required = 0, updated_at = ? WHERE record_id = ?`,
    )
      .bind(nowIso, reviewer, nowIso, body.recordId)
      .run();

    await writeAuditLog(env.DB, {
      recordId: body.recordId,
      reporterAlias: reviewer,
      deviceSessionId: body.deviceSessionId || '',
      action: 'SAVE_REVIEW',
      fieldName: 'me_review',
      oldValue: '',
      newValue: JSON.stringify({ reviewId, reviewStatus: body.reviewStatus || 'Completed' }),
      source: 'PharmacistReview',
    });

    return jsonResponse({ success: true, reviewId, reviewedAt: nowIso });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
