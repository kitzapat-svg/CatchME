import { errorResponse, jsonResponse, parseJsonBody, type Env } from '../_lib/http';
import { getAppSetting, maskSecret, setAppSetting, verifyAdminPin } from '../_lib/db';

interface SettingsRequestBody {
  action?: 'get' | 'update';
  pin?: string;
  settings?: {
    alertEnabled?: boolean;
    alertHadOnly?: boolean;
    telegramBotToken?: string;
    telegramChatId?: string;
    geminiApiKey?: string;
    geminiModel?: string;
    geminiEnabled?: boolean;
    newAdminPin?: string;
  };
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await parseJsonBody<SettingsRequestBody>(request);
    const auth = await verifyAdminPin(env, body.pin);
    if (!auth.success) {
      return errorResponse(auth.error || 'รหัส PIN ไม่ถูกต้อง', 401);
    }

    if (body.action === 'update' && body.settings) {
      const s = body.settings;
      if (s.alertEnabled !== undefined) {
        await setAppSetting(env.DB, 'alert_enabled', s.alertEnabled ? 'true' : 'false');
      }
      if (s.alertHadOnly !== undefined) {
        await setAppSetting(env.DB, 'alert_had_only', s.alertHadOnly ? 'true' : 'false');
      }
      if (s.telegramBotToken && !s.telegramBotToken.includes('••••')) {
        await setAppSetting(env.DB, 'telegram_bot_token', s.telegramBotToken.trim());
      }
      if (s.telegramChatId !== undefined) {
        await setAppSetting(env.DB, 'telegram_chat_id', s.telegramChatId.trim());
      }
      if (s.geminiApiKey && !s.geminiApiKey.includes('••••')) {
        await setAppSetting(env.DB, 'gemini_api_key', s.geminiApiKey.trim());
      }
      if (s.geminiModel && s.geminiModel.trim()) {
        await setAppSetting(env.DB, 'gemini_model', s.geminiModel.trim());
      }
      if (s.geminiEnabled !== undefined) {
        await setAppSetting(env.DB, 'gemini_enabled', s.geminiEnabled ? 'true' : 'false');
      }
      if (s.newAdminPin && /^\d{4,8}$/.test(s.newAdminPin.trim())) {
        await setAppSetting(env.DB, 'admin_pin', s.newAdminPin.trim());
      }
      return jsonResponse({ success: true, message: 'บันทึกการตั้งค่าระบบเรียบร้อยแล้ว' });
    }

    const rawTelegramToken = await getAppSetting(env.DB, 'telegram_bot_token', '');
    const rawGeminiKey = await getAppSetting(env.DB, 'gemini_api_key', '');

    return jsonResponse({
      success: true,
      settings: {
        alertEnabled: (await getAppSetting(env.DB, 'alert_enabled', 'false')) === 'true',
        alertHadOnly: (await getAppSetting(env.DB, 'alert_had_only', 'true')) === 'true',
        telegramBotToken: maskSecret(rawTelegramToken),
        telegramChatId: await getAppSetting(env.DB, 'telegram_chat_id', ''),
        geminiApiKey: maskSecret(rawGeminiKey),
        geminiModel: await getAppSetting(env.DB, 'gemini_model', 'gemini-2.5-flash'),
        geminiEnabled: (await getAppSetting(env.DB, 'gemini_enabled', 'true')) === 'true',
        hasEnvGeminiKey: Boolean(env.GEMINI_API_KEY),
        hasEnvTelegramToken: Boolean(env.TELEGRAM_BOT_TOKEN),
      },
    });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
