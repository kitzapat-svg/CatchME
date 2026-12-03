import type { Env } from './http';

export function getBangkokIsoNow(): string {
  const now = new Date();
  const bangkokMs = now.getTime() + 7 * 60 * 60 * 1000;
  const d = new Date(bangkokMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+07:00`;
}

export async function getAppSetting(db: D1Database, key: string, defaultValue = ''): Promise<string> {
  const row = await db
    .prepare('SELECT setting_value FROM app_settings WHERE setting_key = ?')
    .bind(key)
    .first<{ setting_value: string }>();
  if (row && row.setting_value !== undefined && row.setting_value !== null) {
    return String(row.setting_value);
  }
  return defaultValue;
}

export async function setAppSetting(
  db: D1Database,
  key: string,
  value: string,
  description?: string,
): Promise<void> {
  const now = getBangkokIsoNow();
  await db
    .prepare(
      `INSERT INTO app_settings (setting_key, setting_value, description, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(setting_key) DO UPDATE SET
         setting_value = excluded.setting_value,
         description = CASE WHEN excluded.description != '' THEN excluded.description ELSE app_settings.description END,
         updated_at = excluded.updated_at`,
    )
    .bind(key, value, description || '', now)
    .run();
}

export async function verifyAdminPin(
  env: Env,
  inputPin: string | undefined | null,
): Promise<{ success: boolean; error?: string }> {
  const candidate = String(inputPin || '').trim();
  if (!candidate) {
    return { success: false, error: 'กรุณาระบุรหัส PIN ผู้ดูแลระบบ' };
  }
  const actualPin = env.ADMIN_PIN || (await getAppSetting(env.DB, 'admin_pin', '8888'));
  if (candidate === String(actualPin).trim()) {
    return { success: true };
  }
  return { success: false, error: 'รหัส PIN ไม่ถูกต้อง' };
}

export async function writeAuditLog(
  db: D1Database,
  entry: {
    recordId: string;
    reporterAlias: string;
    deviceSessionId: string;
    action: string;
    fieldName: string;
    oldValue: string;
    newValue: string;
    source?: string;
  },
): Promise<void> {
  const auditId = crypto.randomUUID();
  const timestamp = getBangkokIsoNow();
  await db
    .prepare(
      `INSERT INTO audit_log (
         audit_id, timestamp, record_id, reporter_alias, device_session_id,
         action, field_name, old_value, new_value, source
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      auditId,
      timestamp,
      entry.recordId,
      entry.reporterAlias,
      entry.deviceSessionId,
      entry.action,
      entry.fieldName,
      entry.oldValue,
      entry.newValue,
      entry.source || 'QuickReporter',
    )
    .run();
}

export function maskSecret(value: string): string {
  if (!value) return '';
  if (value.length <= 8) return '••••••••';
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}
