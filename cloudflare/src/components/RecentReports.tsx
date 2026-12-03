import type { ReportRecord } from '../../shared/types';

interface RecentReportsProps {
  reports: ReportRecord[];
  isLoading: boolean;
  onSelect: (report: ReportRecord) => void;
  onRefresh: () => void;
}

function formatThaiTime(iso: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('th-TH', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function RecentReports({ reports, isLoading, onSelect, onRefresh }: RecentReportsProps) {
  return (
    <section className="card">
      <div className="flex-between" style={{ marginBottom: 8 }}>
        <h2 className="card-title" style={{ margin: 0 }}>
          <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>
            history
          </span>
          ประวัติการรายงานจากเครื่องนี้ ({reports.length})
        </h2>
        <button type="button" className="chip" onClick={onRefresh} disabled={isLoading}>
          {isLoading ? 'กำลังโหลด...' : 'รีเฟรช'}
        </button>
      </div>

      <p className="text-muted" style={{ marginTop: 0, marginBottom: 12, fontSize: 12 }}>
        เพื่อความเป็นส่วนตัว ระบบจะแสดงเฉพาะรายงานที่บันทึกจากอุปกรณ์นี้เท่านั้น (แตะเพื่อดู/แก้ไข/ทบทวน/VOID)
      </p>

      {reports.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-light)', fontSize: 14 }}>
          ยังไม่มีรายการรายงานจากเครื่องนี้
        </div>
      ) : (
        <div>
          {reports.map((r) => {
            const isVoid = r.status === 'VOID' || Boolean(r.voidReason);
            return (
              <div
                key={r.recordId}
                className="report-item"
                role="button"
                tabIndex={0}
                onClick={() => onSelect(r)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelect(r);
                }}
              >
                <div className="flex-between">
                  <div className="flex-wrap">
                    <span className={`badge ${r.mode === 'IPD' ? 'badge-ipd' : 'badge-opd'}`}>{r.mode}</span>
                    <span className={`badge ${isVoid ? 'badge-void' : 'badge-catb'}`}>
                      {r.legacyCode || 'Cat B'}
                    </span>
                    {r.isHad && <span className="badge badge-had">🚨 HAD</span>}
                    {r.isLasa && <span className="badge badge-lasa">⚠️ LASA</span>}
                    {r.reviewedAt && <span className="badge badge-ok">✓ ทบทวนแล้ว</span>}
                    {isVoid && <span className="badge badge-void">VOID</span>}
                  </div>
                  <span className="text-muted" style={{ fontSize: 12 }}>
                    {formatThaiTime(r.createdAt)}
                  </span>
                </div>

                <div style={{ fontWeight: 600, fontSize: 14, color: isVoid ? 'var(--text-light)' : 'var(--text-main)' }}>
                  {r.errorType || 'Medication Error'}
                  {r.drugName ? ` • ${r.drugName}` : ''}
                </div>

                <div className="text-muted" style={{ fontSize: 13 }}>
                  "{r.rawTranscript}"
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
