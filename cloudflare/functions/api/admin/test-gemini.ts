import { errorResponse, jsonResponse, parseJsonBody, type Env } from '../_lib/http';
import { verifyAdminPin } from '../_lib/db';
import { testGeminiConnectionServer } from '../_lib/gemini';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await parseJsonBody<{ pin?: string; apiKey?: string; model?: string }>(request);
    const auth = await verifyAdminPin(env, body.pin);
    if (!auth.success) return errorResponse(auth.error || 'รหัส PIN ไม่ถูกต้อง', 401);

    const apiKey = body.apiKey && !body.apiKey.includes('••••') ? body.apiKey : undefined;
    const res = await testGeminiConnectionServer(env, apiKey, body.model);
    return jsonResponse(res, res.success ? 200 : 400);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
