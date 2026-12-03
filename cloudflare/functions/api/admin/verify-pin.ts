import { errorResponse, jsonResponse, parseJsonBody, type Env } from '../_lib/http';
import { verifyAdminPin } from '../_lib/db';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await parseJsonBody<{ pin?: string }>(request);
    const res = await verifyAdminPin(env, body.pin);
    return jsonResponse(res, res.success ? 200 : 401);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
