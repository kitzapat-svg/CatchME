import { errorResponse, jsonResponse, parseJsonBody, type Env } from '../_lib/http';
import { verifyAdminPin } from '../_lib/db';
import { testTelegramConnection } from '../_lib/telegram';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await parseJsonBody<{ pin?: string; token?: string; chatId?: string }>(request);
    const auth = await verifyAdminPin(env, body.pin);
    if (!auth.success) return errorResponse(auth.error || 'รหัส PIN ไม่ถูกต้อง', 401);

    const token = body.token && !body.token.includes('••••') ? body.token : undefined;
    const res = await testTelegramConnection(env, token, body.chatId);
    return jsonResponse(res, res.success ? 200 : 400);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
