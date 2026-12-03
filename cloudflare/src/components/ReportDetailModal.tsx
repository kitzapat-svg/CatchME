import { useState } from 'react';
import { DETECTED_STAGES_DICT, RISK_CODES_DICT } from '../../shared/taxonomy';
import type { ReportRecord } from '../../shared/types';
import { api } from '../services/api';

interface ReportDetailModalProps {
  report: ReportRecord;
  deviceId: string;
  alias: string;
  onClose: () => void;
  onUpdated: () => void;
}

export function ReportDetailModal({ report, deviceId, alias, onClose, onUpdated }: ReportDetailModalProps) {
  const [tab, setTab] = useState<'edit' | 'review' | 'void'>('edit');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // Edit fields
  const [legacyCode, setLegacyCode] = useState(report.legacyCode || 'B29');
  const [detectedStage, setDetectedStage] = useState(report.detectedStage || 'DS04');
  const [drugName, setDrugName] = useState(report.drugName || '');
  const [actual, setActual] = useState(report.actual || '');
  const [expected, setExpected] = useState(report.expected || '');
  const [hn, setHn] = useState(report.hn || '');
  const [wardClinic, setWardClinic] = useState(report.wardClinic || '');

  // Review fields
  const [reviewedBy, setReviewedBy] = useState(alias || '');
  const [rootCause, setRootCause] = useState('');
  const [immediateAction, setImmediateAction] = useState('');
  const [correctiveAction, setCorrectiveAction] = useState('');

  // Void fields
  const [voidReason, setVoidReason] = useState('');

  const handleSaveEdit = async () => {
    setBusy(true);
    setMsg('');
    try {
      const risk = RISK_CODES_DICT[legacyCode];
      await api.updateReport(
        report.recordId,
        {
          legacyCode,
          errorType: risk?.nameTh || report.errorType,
          process: risk?.process || report.process,
          detectedStage,
          drugName,
          actual,
          expected,
          hn,
          wardClinic,
        },
        deviceId,
        alias || 'Anon',
      );
      setMsg('✅ บันทึกการแก้ไขเรียบร้อยแล้ว');
      onUpdated();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveReview = async () => {
    setBusy(true);
    setMsg('');
    try {
      await api.saveMedicationReview({
        recordId: report.recordId,
        reviewedBy: reviewedBy || alias || 'Pharmacist',
        deviceSessionId: deviceId,
        lasa: report.isLasa,
        lasaPair: report.lasaPairKey,
        had: report.isHad,
        hadDrug: report.hadDrug,
        rootCauseNote: rootCause,
        immediateAction,
        correctiveAction,
        reviewStatus: 'Completed',
      });
      setMsg('✅ บันทึกผลการทบทวนความปลอดภัยทางยา (ME Review) เรียบร้อยแล้ว');
      onUpdated();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleVoid = async () => {
    if (!voidReason.trim()) {
      setMsg('กรุณาระบุเหตุผลในการยกเลิกรายงาน (VOID)');
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      await api.voidReport(report.recordId, voidReason.trim(), deviceId, alias || 'Anon');
      setMsg('✅ ยกเลิกรายงาน (VOID) เรียบร้อยแล้ว');
      onUpdated();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="detail-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="detail-modal-title" className="modal-title">
              รายละเอียดรายงาน ({report.legacyCode || 'Cat B'})
            </h2>
            <div className="text-muted" style={{ fontSize: 12 }}>
              ID: {report.recordId.slice(0, 8)} • โหมด {report.mode}
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="ปิด">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="alert-box alert-info" style={{ marginBottom: 14 }}>
          "{report.rawTranscript}"
        </div>

        <div className="flex-wrap" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`btn ${tab === 'edit' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('edit')}
          >
            แก้ไขข้อมูล
          </button>
          <button
            type="button"
            className={`btn ${tab === 'review' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('review')}
          >
            ME Review
          </button>
          <button
            type="button"
            className={`btn ${tab === 'void' ? 'btn-danger' : 'btn-ghost'}`}
            onClick={() => setTab('void')}
          >
            ยกเลิก (VOID)
          </button>
        </div>

        {msg && <div className="alert-box alert-success">{msg}</div>}

        {tab === 'edit' && (
          <div>
            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">รหัสความเสี่ยง</label>
                <select className="select-field" value={legacyCode} onChange={(e) => setLegacyCode(e.target.value)}>
                  {Object.values(RISK_CODES_DICT).map((rc) => (
                    <option key={rc.code} value={rc.code}>
                      {rc.code} — {rc.nameTh}
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">ขั้นตอนที่พบ</label>
                <select className="select-field" value={detectedStage} onChange={(e) => setDetectedStage(e.target.value)}>
                  {Object.values(DETECTED_STAGES_DICT).map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.code} — {st.nameTh}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">ชื่อยา</label>
              <input className="input-field" value={drugName} onChange={(e) => setDrugName(e.target.value)} />
            </div>

            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">Actual</label>
                <input className="input-field" value={actual} onChange={(e) => setActual(e.target.value)} />
              </div>
              <div className="input-group">
                <label className="input-label">Expected</label>
                <input className="input-field" value={expected} onChange={(e) => setExpected(e.target.value)} />
              </div>
            </div>

            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">HN</label>
                <input className="input-field" value={hn} onChange={(e) => setHn(e.target.value)} />
              </div>
              <div className="input-group">
                <label className="input-label">วอร์ด / คลินิก</label>
                <input className="input-field" value={wardClinic} onChange={(e) => setWardClinic(e.target.value)} />
              </div>
            </div>

            <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={handleSaveEdit}>
              {busy ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
            </button>
          </div>
        )}

        {tab === 'review' && (
          <div>
            <div className="input-group">
              <label className="input-label">ผู้ทบทวน (เภสัชกร)</label>
              <input className="input-field" value={reviewedBy} onChange={(e) => setReviewedBy(e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">สาเหตุรากเหง้า (Root Cause)</label>
              <textarea className="textarea-field" value={rootCause} onChange={(e) => setRootCause(e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">การแก้ไขเบื้องต้น (Immediate Action)</label>
              <input className="input-field" value={immediateAction} onChange={(e) => setImmediateAction(e.target.value)} />
            </div>
            <div className="input-group">
              <label className="input-label">มาตรการป้องกันซ้ำ (Corrective Action)</label>
              <input className="input-field" value={correctiveAction} onChange={(e) => setCorrectiveAction(e.target.value)} />
            </div>
            <button type="button" className="btn btn-success btn-block" disabled={busy} onClick={handleSaveReview}>
              {busy ? 'กำลังบันทึก...' : 'บันทึก ME Review'}
            </button>
          </div>
        )}

        {tab === 'void' && (
          <div>
            <div className="alert-box alert-had">
              การยกเลิกรายงาน (VOID) จะไม่ลบข้อมูลออกจากระบบ แต่จะไม่ถูกนับรวมในสถิติ Safety Analytics
            </div>
            <div className="input-group">
              <label className="input-label">เหตุผลในการยกเลิก *</label>
              <input
                className="input-field"
                placeholder="เช่น บันทึกซ้ำ, ทดสอบระบบ"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
              />
            </div>
            <button type="button" className="btn btn-danger btn-block" disabled={busy} onClick={handleVoid}>
              {busy ? 'กำลังดำเนินการ...' : 'ยืนยันยกเลิกรายงาน (VOID)'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
