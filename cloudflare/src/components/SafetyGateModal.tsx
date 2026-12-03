interface SafetyGateModalProps {
  transcript: string;
  reason: string;
  onDismiss: () => void;
}

export function SafetyGateModal({ transcript, reason, onDismiss }: SafetyGateModalProps) {
  return (
    <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="safety-gate-title">
      <div className="modal-card" style={{ border: '2px solid var(--error)' }}>
        <div className="modal-header">
          <h2 id="safety-gate-title" className="modal-title" style={{ color: 'var(--error)' }}>
            🛑 หยุดการบันทึก — ไม่เข้าข่าย Category B
          </h2>
        </div>

        <div className="alert-box alert-had">
          <strong>ตรวจพบสัญญาณว่ายาอาจถึงตัวผู้ป่วยแล้ว (Patient Reached = Yes)</strong>
          <div style={{ marginTop: 6 }}>{reason}</div>
        </div>

        <div className="card" style={{ background: 'var(--bg-surface-subtle)', marginBottom: 14, padding: 12 }}>
          <div className="text-muted" style={{ fontSize: 12 }}>ข้อความที่รายงาน:</div>
          <div style={{ fontWeight: 600, marginTop: 4 }}>"{transcript}"</div>
        </div>

        <p className="text-sm" style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
          CatchME ใช้สำหรับบันทึกเหตุการณ์ <strong>Category B (Near Miss — ตรวจพบก่อนถึงผู้ป่วย)</strong> เท่านั้น
          หากยาถึงตัวผู้ป่วยแล้ว (Category C–I) กรุณารายงานผ่านระบบความเสี่ยงหลักของโรงพยาบาล (HRMS / Risk Report) และติดตามอาการผู้ป่วยทันที
        </p>

        <button type="button" className="btn btn-danger btn-block mt-12" onClick={onDismiss}>
          รับทราบ — กลับหน้าหลัก
        </button>
      </div>
    </div>
  );
}
