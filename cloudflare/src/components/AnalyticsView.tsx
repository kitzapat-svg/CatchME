import { useEffect, useState } from 'react';
import type { SafetyAnalyticsSummary, WorkMode } from '../../shared/types';
import { api } from '../services/api';

interface AnalyticsViewProps {
  adminPin: string;
  onPinVerified: (pin: string) => void;
  onBack: () => void;
}

export function AnalyticsView({ adminPin, onPinVerified, onBack }: AnalyticsViewProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'month' | 'all'>('30d');
  const [filterMode, setFilterMode] = useState<'ALL' | WorkMode>('ALL');
  const [summary, setSummary] = useState<SafetyAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadAnalytics = async (pin: string, range: '7d' | '30d' | 'month' | 'all', mode: 'ALL' | WorkMode) => {
    setLoading(true);
    setPinError('');
    try {
      const res = await api.getSafetyAnalytics(pin, range, mode);
      if (res.success && res.summary) {
        setSummary(res.summary);
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminPin) {
      void loadAnalytics(adminPin, timeRange, filterMode);
    }
  }, [adminPin, timeRange, filterMode]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    try {
      const res = await api.verifyAdminPin(pinInput);
      if (res.success) {
        onPinVerified(pinInput);
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'รหัส PIN ไม่ถูกต้อง');
    }
  };

  const handleExportCsv = async () => {
    if (!adminPin) return;
    setExporting(true);
    try {
      const res = await api.exportCsv(adminPin, timeRange, filterMode);
      if (res.success && res.csvContent) {
        const blob = new Blob([res.csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = res.filename || 'CatchME_Export.csv';
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  };

  if (!adminPin) {
    return (
      <section className="card" style={{ maxWidth: 420, margin: '24px auto', textAlign: 'center' }}>
        <h2 className="card-title" style={{ justifyContent: 'center' }}>
          🔒 Safety Analytics (Admin PIN)
        </h2>
        <p className="text-muted">กรุณาระบุรหัส PIN ผู้ดูแลระบบเพื่อดูภาพรวมความเสี่ยงและส่งออก CSV</p>
        <form onSubmit={handleUnlock}>
          <div className="input-group">
            <input
              type="password"
              inputMode="numeric"
              className="input-field"
              style={{ textAlign: 'center', fontSize: 20, letterSpacing: '0.25em' }}
              placeholder="••••"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              autoFocus
            />
          </div>
          {pinError && <div className="alert-box alert-had">{pinError}</div>}
          <div className="flex-wrap" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-ghost" onClick={onBack}>
              กลับหน้าหลัก
            </button>
            <button type="submit" className="btn btn-primary" disabled={!pinInput.trim()}>
              ปลดล็อก
            </button>
          </div>
        </form>
      </section>
    );
  }

  const maxErrCount = Math.max(1, ...(summary?.topErrors.map((e) => e.count) || [1]));

  return (
    <div>
      <section className="card">
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 className="card-title" style={{ margin: 0 }}>
              📊 Safety Analytics Dashboard
            </h2>
            <div className="text-muted" style={{ fontSize: 12 }}>
              สถิติ Category B Near Miss จากฐานข้อมูล Cloudflare D1
            </div>
          </div>
          <div className="flex-wrap">
            <button type="button" className="btn btn-secondary" onClick={handleExportCsv} disabled={exporting}>
              <span className="material-symbols-outlined">download</span>
              {exporting ? 'กำลังสร้าง CSV...' : 'Export CSV'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onBack}>
              กลับหน้าหลัก
            </button>
          </div>
        </div>

        <div className="flex-between mt-16" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="flex-wrap">
            {(['7d', '30d', 'month', 'all'] as const).map((r) => (
              <button
                key={r}
                type="button"
                className={`chip ${timeRange === r ? '' : ''}`}
                style={
                  timeRange === r
                    ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' }
                    : undefined
                }
                onClick={() => setTimeRange(r)}
              >
                {r === '7d' ? '7 วัน' : r === '30d' ? '30 วัน' : r === 'month' ? 'เดือนนี้' : 'ทั้งหมด'}
              </button>
            ))}
          </div>
          <div className="flex-wrap">
            {(['ALL', 'OPD', 'IPD'] as const).map((m) => (
              <button
                key={m}
                type="button"
                className="chip"
                style={
                  filterMode === m
                    ? { background: 'var(--secondary)', color: '#fff', borderColor: 'var(--secondary)' }
                    : undefined
                }
                onClick={() => setFilterMode(m)}
              >
                {m === 'ALL' ? 'ทั้งหมด' : m}
              </button>
            ))}
          </div>
        </div>
      </section>

      {loading && <div className="card text-muted">กำลังประมวลผลสถิติ...</div>}

      {!loading && summary && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-value">{summary.totalNearMiss}</div>
              <div className="kpi-label">Cat B ทั้งหมด</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-value" style={{ color: 'var(--error)' }}>{summary.hadCount}</div>
              <div className="kpi-label">🚨 HAD</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-value" style={{ color: 'var(--warning-text)' }}>{summary.lasaCount}</div>
              <div className="kpi-label">⚠️ LASA</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-value" style={{ color: 'var(--tertiary)' }}>{summary.reviewedCount}</div>
              <div className="kpi-label">✓ ทบทวนแล้ว</div>
            </div>
          </div>

          <div className="grid-2">
            <section className="card">
              <h3 className="card-title">แยกตามกระบวนการ (Process)</h3>
              {(['Pre-dispensing', 'Prescribing', 'Transcribing', 'Other'] as const).map((stage) => {
                const count = summary.stages[stage] || 0;
                const pct = summary.totalNearMiss ? Math.round((count / summary.totalNearMiss) * 100) : 0;
                return (
                  <div key={stage} style={{ marginBottom: 12 }}>
                    <div className="flex-between text-sm">
                      <strong>{stage}</strong>
                      <span>{count} ({pct}%)</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              <div className="text-muted mt-12">
                OPD: <strong>{summary.opdCount}</strong> • IPD: <strong>{summary.ipdCount}</strong> • VOID: {summary.voidCount}
              </div>
            </section>

            <section className="card">
              <h3 className="card-title">5 อันดับความคลาดเคลื่อนสูงสุด</h3>
              {summary.topErrors.length === 0 ? (
                <div className="text-muted">ยังไม่มีข้อมูลในช่วงเวลานี้</div>
              ) : (
                summary.topErrors.map((err) => (
                  <div key={err.name} style={{ marginBottom: 12 }}>
                    <div className="flex-between text-sm">
                      <span>{err.name}</span>
                      <strong>{err.count}</strong>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.round((err.count / maxErrCount) * 100)}%` }} />
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
