import type { Env } from './http';
import { getAppSetting } from './db';
import type { QuickReportPayload } from '../../../shared/types';

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendTelegramSafetyAlert(
  env: Env,
  report: QuickReportPayload,
  recordId: string,
  createdAt: string,
): Promise<void> {
  const alertEnabled = (await getAppSetting(env.DB, 'alert_enabled', 'false')) === 'true';
  if (!alertEnabled) return;

  const hadOnly = (await getAppSetting(env.DB, 'alert_had_only', 'true')) === 'true';
  if (hadOnly && !report.isHad) return;

  const token = env.TELEGRAM_BOT_TOKEN || (await getAppSetting(env.DB, 'telegram_bot_token', ''));
  const chatId = env.TELEGRAM_CHAT_ID || (await getAppSetting(env.DB, 'telegram_chat_id', ''));
  if (!token || !chatId) return;

  const badge = report.isHad ? '🚨 <b>HIGH ALERT DRUG (HAD)</b>' : '⚠️ <b>CatchME Cat B Near Miss</b>';
  const lines = [
    badge,
    `• โหมด: <b>${escapeHtml(report.mode)}</b> | รหัส: <b>${escapeHtml(report.legacyCode || '-')}</b>`,
    `• ประเภท: ${escapeHtml(report.errorType || '-')}`,
    report.drugName ? `• ยา: <b>${escapeHtml(report.drugName)}</b>` : '',
    report.isHad && report.hadCategory ? `• หมวด HAD: ${escapeHtml(report.hadCategory)}` : '',
    report.isLasa ? `• LASA: ${escapeHtml(report.lasaType || 'Yes')} (${escapeHtml(report.lasaPairKey || '-')})` : '',
    `• ข้อความ: "${escapeHtml(report.rawTranscript)}"`,
    `• ผู้รายงาน: ${escapeHtml(report.reporterAlias || 'Anon')} | เวลา: ${escapeHtml(createdAt)}`,
    `• ID: <code>${escapeHtml(recordId.slice(0, 8))}</code>`,
  ].filter(Boolean);

  await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: lines.join('\n'),
      parse_mode: 'HTML',
    }),
  });
}

export async function testTelegramConnection(
  env: Env,
  tokenOverride?: string,
  chatIdOverride?: string,
): Promise<{ success: boolean; message?: string; error?: string }> {
  const token = (tokenOverride || '').trim() || env.TELEGRAM_BOT_TOKEN || (await getAppSetting(env.DB, 'telegram_bot_token', ''));
  const chatId = (chatIdOverride || '').trim() || env.TELEGRAM_CHAT_ID || (await getAppSetting(env.DB, 'telegram_chat_id', ''));

  if (!token || !chatId) {
    return { success: false, error: 'กรุณาระบุ Telegram Bot Token และ Chat ID' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: '✅ <b>CatchME (Cloudflare)</b> ทดสอบการเชื่อมต่อ Telegram Alert สำเร็จ!',
        parse_mode: 'HTML',
      }),
    });
    const data = (await res.json()) as { ok?: boolean; description?: string };
    if (!res.ok || !data.ok) {
      return { success: false, error: data.description || `HTTP ${res.status}` };
    }
    return { success: true, message: 'ส่งข้อความทดสอบไปยัง Telegram สำเร็จ' };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}
