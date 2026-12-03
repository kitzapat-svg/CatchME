import { useState } from 'react';
import type { WorkMode } from '../../shared/types';

interface FirstUseModalProps {
  initialMode: WorkMode;
  initialAlias: string;
  onComplete: (mode: WorkMode, alias: string) => void;
  onClose?: () => void;
}

export function FirstUseModal({ initialMode, initialAlias, onComplete, onClose }: FirstUseModalProps) {
  const [selectedMode, setSelectedMode] = useState<WorkMode>(initialMode);
  const [alias, setAlias] = useState(initialAlias);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="first-use-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="first-use-title" className="modal-title">
            ยินดีต้อนรับสู่ CatchME
          </h2>
          {onClose && (
            <button type="button" className="icon-btn" onClick={onClose} aria-label="ปิด">
              <span className="material-symbols-outlined">close</span>
            </button>
          )}
        </div>

        <p className="text-muted" style={{ marginTop: 0 }}>
          ระบบรายงานความคลาดเคลื่อนทางยา <strong>Category B (Near Miss)</strong> แบบไม่ต้องล็อกอิน
          เลือกหน่วยปฏิบัติงานเริ่มต้นของคุณ (เปลี่ยนได้ตลอดเวลา)
        </p>

        <div className="grid-2 mt-16">
          <button
            type="button"
            className={`card ${selectedMode === 'OPD' ? '' : ''}`}
            onClick={() => setSelectedMode('OPD')}
            style={{
              cursor: 'pointer',
              textAlign: 'left',
              marginBottom: 0,
              border: selectedMode === 'OPD' ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
              background: selectedMode === 'OPD' ? 'var(--primary-soft)' : 'var(--bg-surface)',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--primary)' }}>🏥 ห้องยาผู้ป่วยนอก (OPD)</div>
            <div className="text-muted" style={{ marginTop: 4 }}>
              ใบสั่งยาผู้ป่วยนอก, คีย์ฉลาก, จัดยา, เช็คก่อนจ่าย
            </div>
          </button>

          <button
            type="button"
            className="card"
            onClick={() => setSelectedMode('IPD')}
            style={{
              cursor: 'pointer',
              textAlign: 'left',
              marginBottom: 0,
              border: selectedMode === 'IPD' ? '2px solid var(--secondary)' : '1px solid var(--border-subtle)',
              background: selectedMode === 'IPD' ? 'var(--secondary-soft)' : 'var(--bg-surface)',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--secondary)' }}>🛏️ ห้องยาผู้ป่วยใน (IPD)</div>
            <div className="text-muted" style={{ marginTop: 4 }}>
              คำสั่ง STAT, One-day/Continue, จัดยาขึ้นวอร์ด
            </div>
          </button>
        </div>

        <div className="input-group mt-16">
          <label className="input-label" htmlFor="onboarding-alias">
            ชื่อย่อ / นามแฝงผู้รายงาน (ไม่บังคับ)
          </label>
          <input
            id="onboarding-alias"
            type="text"
            className="input-field"
            placeholder="เช่น ภก.เมย์, OPD-2, IPD-เวรบ่าย"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            maxLength={32}
          />
        </div>

        <button
          type="button"
          className="btn btn-primary btn-block mt-12"
          onClick={() => onComplete(selectedMode, alias)}
        >
          <span className="material-symbols-outlined">check_circle</span>
          เริ่มใช้งาน CatchME ({selectedMode})
        </button>
      </div>
    </div>
  );
}
