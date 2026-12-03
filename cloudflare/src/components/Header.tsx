import type { WorkMode } from '../../shared/types';

interface HeaderProps {
  mode: WorkMode;
  alias: string;
  onModeChange: (mode: WorkMode) => void;
  onOpenMasters: () => void;
  onOpenAnalytics: () => void;
  onOpenSettings: () => void;
  onEditAlias: () => void;
  activeView: 'home' | 'analytics';
  onBackHome: () => void;
}

export function Header({
  mode,
  alias,
  onModeChange,
  onOpenMasters,
  onOpenAnalytics,
  onOpenSettings,
  onEditAlias,
  activeView,
  onBackHome,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="brand-group" style={{ cursor: 'pointer' }} onClick={onBackHome}>
        <img src="/icon.svg" alt="CatchME" className="brand-icon" />
        <div>
          <h1 className="brand-title">CatchME</h1>
          <div className="brand-sub">Cat B Quick Reporter</div>
        </div>
      </div>

      <div className="header-controls">
        <div className="mode-switch" role="group" aria-label="เลือกโหมด OPD หรือ IPD">
          <button
            type="button"
            className={`mode-btn ${mode === 'OPD' ? 'active' : ''}`}
            onClick={() => onModeChange('OPD')}
          >
            OPD
          </button>
          <button
            type="button"
            className={`mode-btn ipd ${mode === 'IPD' ? 'active' : ''}`}
            onClick={() => onModeChange('IPD')}
          >
            IPD
          </button>
        </div>

        <button
          type="button"
          className="chip"
          onClick={onEditAlias}
          title="แก้ไขชื่อย่อผู้รายงาน"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 15, marginRight: 4 }}>
            badge
          </span>
          {alias || 'ไม่ระบุชื่อ'}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenMasters}
          title="บัญชียา HAD & LASA"
          aria-label="บัญชียา HAD และ LASA"
        >
          <span className="material-symbols-outlined">medication</span>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={activeView === 'analytics' ? onBackHome : onOpenAnalytics}
          title="Safety Analytics & Export CSV"
          aria-label="Safety Analytics"
          style={activeView === 'analytics' ? { background: 'var(--primary)', color: '#fff' } : undefined}
        >
          <span className="material-symbols-outlined">bar_chart</span>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="ตั้งค่าระบบ (Admin)"
          aria-label="ตั้งค่าระบบ"
        >
          <span className="material-symbols-outlined">settings</span>
        </button>
      </div>
    </header>
  );
}
