import { useEffect, useState } from 'react';
import { api } from '../services/api';

interface AdminSettingsModalProps {
  adminPin: string;
  onPinVerified: (pin: string) => void;
  onClose: () => void;
}

export function AdminSettingsModal({ adminPin, onPinVerified, onClose }: AdminSettingsModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const [geminiEnabled, setGeminiEnabled] = useState(true);
  const [geminiModel, setGeminiModel] = useState('gemini-2.5-flash');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [hasEnvGeminiKey, setHasEnvGeminiKey] = useState(false);

  const [alertEnabled, setAlertEnabled] = useState(false);
  const [alertHadOnly, setAlertHadOnly] = useState(true);
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');
  const [hasEnvTelegramToken, setHasEnvTelegramToken] = useState(false);

  const [newAdminPin, setNewAdminPin] = useState('');

  useEffect(() => {
    if (!adminPin) return;
    setLoading(true);
    api
      .getAdminSettings(adminPin)
      .then((res) => {
        if (res.success && res.settings) {
          setGeminiEnabled(res.settings.geminiEnabled);
          setGeminiModel(res.settings.geminiModel);
          setGeminiApiKey(res.settings.geminiApiKey);
          setHasEnvGeminiKey(Boolean(res.settings.hasEnvGeminiKey));
          setAlertEnabled(res.settings.alertEnabled);
          setAlertHadOnly(res.settings.alertHadOnly);
          setTelegramBotToken(res.settings.telegramBotToken);
          setTelegramChatId(res.settings.telegramChatId);
          setHasEnvTelegramToken(Boolean(res.settings.hasEnvTelegramToken));
        }
      })
      .catch((err) => setMsg(`❌ ${err instanceof Error ? err.message : String(err)}`))
      .finally(() => setLoading(false));
  }, [adminPin]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    try {
      const res = await api.verifyAdminPin(pinInput);
      if (res.success) onPinVerified(pinInput);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'รหัส PIN ไม่ถูกต้อง');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const res = await api.updateAdminSettings(adminPin, {
        geminiEnabled,
        geminiModel,
        geminiApiKey,
        alertEnabled,
        alertHadOnly,
        telegramBotToken,
        telegramChatId,
        newAdminPin: newAdminPin.trim() || undefined,
      });
      if (newAdminPin.trim()) {
        onPinVerified(newAdminPin.trim());
        setNewAdminPin('');
      }
      setMsg(`✅ ${res.message || 'บันทึกการตั้งค่าแล้ว'}`);
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const handleTestGemini = async () => {
    setMsg('กำลังทดสอบการเชื่อมต่อ Gemini...');
    try {
      const res = await api.testGemini(adminPin, geminiApiKey, geminiModel);
      setMsg(res.success ? `✅ ${res.message}` : `❌ ${res.error}`);
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleTestTelegram = async () => {
    setMsg('กำลังทดสอบส่งข้อความ Telegram...');
    try {
      const res = await api.testTelegram(adminPin, telegramBotToken, telegramChatId);
      setMsg(res.success ? `✅ ${res.message}` : `❌ ${res.error}`);
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="admin-settings-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="admin-settings-title" className="modal-title">
            ⚙️ ตั้งค่าระบบ (Admin Settings)
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="ปิด">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {!adminPin ? (
          <form onSubmit={handleUnlock}>
            <p className="text-muted">ระบุรหัส PIN ผู้ดูแลระบบ (ค่าเริ่มต้น 8888)</p>
            <div className="input-group">
              <input
                type="password"
                inputMode="numeric"
                className="input-field"
                style={{ textAlign: 'center', fontSize: 20, letterSpacing: '0.25em' }}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                autoFocus
              />
            </div>
            {pinError && <div className="alert-box alert-had">{pinError}</div>}
            <button type="submit" className="btn btn-primary btn-block" disabled={!pinInput.trim()}>
              ปลดล็อกการตั้งค่า
            </button>
          </form>
        ) : loading ? (
          <div className="text-muted">กำลังโหลดการตั้งค่า...</div>
        ) : (
          <div>
            {msg && <div className="alert-box alert-info">{msg}</div>}

            <h3 className="card-title" style={{ fontSize: 15 }}>✨ Gemini AI (Server-side)</h3>
            {hasEnvGeminiKey && (
              <div className="alert-box alert-success" style={{ padding: '8px 12px' }}>
                ตรวจพบ <code>GEMINI_API_KEY</code> ใน Cloudflare Environment Secrets แล้ว
              </div>
            )}
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: 14 }}>
              <input type="checkbox" checked={geminiEnabled} onChange={(e) => setGeminiEnabled(e.target.checked)} />
              เปิดใช้งาน Gemini AI (ช่วยถอดเสียงและวิเคราะห์กรณีซับซ้อน)
            </label>
            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">โมเดล AI</label>
                <select className="select-field" value={geminiModel} onChange={(e) => setGeminiModel(e.target.value)}>
                  <option value="gemini-2.5-flash">gemini-2.5-flash (แนะนำ)</option>
                  <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite</option>
                  <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Gemini API Key (บันทึกฝั่ง Server)</label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="AIzaSy..."
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                />
              </div>
            </div>
            <button type="button" className="chip" style={{ marginBottom: 16 }} onClick={handleTestGemini}>
              ทดสอบการเชื่อมต่อ Gemini
            </button>

            <h3 className="card-title" style={{ fontSize: 15 }}>📣 Telegram Safety Alert</h3>
            {hasEnvTelegramToken && (
              <div className="alert-box alert-success" style={{ padding: '8px 12px' }}>
                ตรวจพบ <code>TELEGRAM_BOT_TOKEN</code> ใน Cloudflare Environment Secrets แล้ว
              </div>
            )}
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: 14 }}>
              <input type="checkbox" checked={alertEnabled} onChange={(e) => setAlertEnabled(e.target.checked)} />
              เปิดการแจ้งเตือน Telegram แบบเรียลไทม์
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 14 }}>
              <input type="checkbox" checked={alertHadOnly} onChange={(e) => setAlertHadOnly(e.target.checked)} />
              แจ้งเตือนเฉพาะยาความเสี่ยงสูง (HAD) เท่านั้น
            </label>
            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">Bot Token</label>
                <input
                  type="password"
                  className="input-field"
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label className="input-label">Chat ID</label>
                <input
                  className="input-field"
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                />
              </div>
            </div>
            <button type="button" className="chip" style={{ marginBottom: 16 }} onClick={handleTestTelegram}>
              ทดสอบส่ง Telegram
            </button>

            <div className="input-group">
              <label className="input-label">เปลี่ยนรหัส Admin PIN ใหม่ (4–8 หลัก, เว้นว่างหากไม่เปลี่ยน)</label>
              <input
                type="password"
                inputMode="numeric"
                className="input-field"
                value={newAdminPin}
                onChange={(e) => setNewAdminPin(e.target.value)}
                placeholder="เช่น 2468"
              />
            </div>

            <button type="button" className="btn btn-primary btn-block" disabled={saving} onClick={handleSave}>
              {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าระบบ'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
