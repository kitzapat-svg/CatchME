import { useState } from 'react';
import { DETECTED_STAGES_DICT, RISK_CODES_DICT } from '../../shared/taxonomy';
import type { ParsedMedicationError, QuickReportPayload, WorkMode } from '../../shared/types';

interface ConfirmationCardProps {
  parsed: ParsedMedicationError;
  mode: WorkMode;
  alias: string;
  deviceId: string;
  isSaving: boolean;
  onSave: (payload: QuickReportPayload) => void;
  onCancel: () => void;
  onSwitchMode: (mode: WorkMode) => void;
}

export function ConfirmationCard({
  parsed,
  mode,
  alias,
  deviceId,
  isSaving,
  onSave,
  onCancel,
  onSwitchMode,
}: ConfirmationCardProps) {
  const initialDrug =
    parsed.drugName || (parsed.extractedEntities?.drugs && parsed.extractedEntities.drugs.join(', ')) || '';

  const [legacyCode, setLegacyCode] = useState(parsed.legacyCode || 'B29');
  const [detectedStage, setDetectedStage] = useState(parsed.detectedStage || 'DS04');
  const [drugName, setDrugName] = useState(initialDrug);
  const [actual, setActual] = useState(parsed.actual || parsed.extractedEntities?.actual || '');
  const [expected, setExpected] = useState(parsed.expected || parsed.extractedEntities?.expected || '');
  const [hn, setHn] = useState('');
  const [an, setAn] = useState('');
  const [wardClinic, setWardClinic] = useState('');
  const [showOptional, setShowOptional] = useState(false);

  const selectedRisk = RISK_CODES_DICT[legacyCode];
  const process = selectedRisk?.process || parsed.process || 'Pre-dispensing';
  const errorType = selectedRisk?.nameTh || parsed.errorType || 'Medication Error';

  const isHad = Boolean(parsed.isHad || parsed.hadDetails?.isHad);
  const hadDrug = parsed.hadDrug || parsed.hadDetails?.hadDrug || parsed.hadDetails?.genericName || '';
  const hadCategory = parsed.hadCategory || parsed.hadDetails?.hadCategory || parsed.hadDetails?.categoryName || '';

  const isLasa = Boolean(parsed.isLasa || parsed.lasaDetails?.isLasa);
  const lasaType = parsed.lasaType || parsed.lasaDetails?.lasaType || '';
  const lasaPairKey = parsed.lasaPairKey || parsed.lasaDetails?.lasaPairKey || '';

  const handleSubmit = () => {
    onSave({
      mode,
      reporterAlias: alias || 'Anon',
      deviceSessionId: deviceId,
      rawTranscript: parsed.rawTranscript,
      normalizedTranscript: parsed.normalizedTranscript || parsed.rawTranscript,
      parserVersion: parsed.parserVersion || '1.0.0',
      confidence: parsed.confidence || 'High',
      neededClarification: Boolean(parsed.neededClarification),
      clarificationId: parsed.clarificationId || '',
      process,
      processStage: parsed.processStage || (process === 'Prescribing' ? 'PS01' : process === 'Transcribing' ? 'PS02' : 'PS04'),
      standardErrorCode: parsed.standardErrorCode || '',
      errorType,
      legacyCode,
      legacyEvent: selectedRisk?.desc || '',
      detectedStage,
      drugName,
      strength: parsed.strength || parsed.extractedEntities?.strength || '',
      actual,
      expected,
      hn,
      an,
      wardClinic,
      catBEligible: true,
      patientReached: 'No',
      isLasa,
      lasaType,
      lasaPrescribed: parsed.lasaPrescribed || parsed.lasaDetails?.prescribedDrug || '',
      lasaDispensed: parsed.lasaDispensed || parsed.lasaDetails?.dispensedDrug || '',
      lasaPairKey,
      isHad,
      hadCategory,
      hadDrug,
    });
  };

  return (
    <section className="card" style={{ border: '2px solid var(--primary-container)' }}>
      <div className="flex-between" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
        <div className="flex-wrap">
          <span className="badge badge-catb">✓ ตรวจสอบก่อนบันทึก (Cat B)</span>
          <span className="badge badge-ok">
            {parsed.source === 'gemini' || parsed.source === 'gemini-audio' ? '✨ Gemini AI' : `Rule (${parsed.confidence})`}
          </span>
        </div>
        <button type="button" className="chip" onClick={onCancel} disabled={isSaving}>
          ยกเลิก
        </button>
      </div>

      {parsed.modeConflict && (
        <div className="alert-box alert-info flex-between">
          <span>
            ข้อความดูเหมือนเหตุการณ์ของ <strong>{parsed.modeConflict.suggestedMode}</strong> ({parsed.modeConflict.reason})
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '6px 12px', fontSize: 12 }}
            onClick={() => onSwitchMode(parsed.modeConflict!.suggestedMode)}
          >
            สลับเป็น {parsed.modeConflict.suggestedMode}
          </button>
        </div>
      )}

      {isHad && (
        <div className="alert-box alert-had">
          <strong>🚨 ตรวจพบยาความเสี่ยงสูง (High Alert Drug): {hadDrug || drugName}</strong>
          {hadCategory && <div style={{ marginTop: 4 }}>{hadCategory}</div>}
          {parsed.hadDetails?.alertMessage && (
            <div style={{ marginTop: 4 }}>{parsed.hadDetails.alertMessage}</div>
          )}
        </div>
      )}

      {isLasa && (
        <div className="alert-box alert-lasa">
          <strong>⚠️ ตรวจพบคู่ยา LASA ({lasaType || 'Look/Sound-alike'})</strong>
          {lasaPairKey && <div style={{ marginTop: 4 }}>คู่ยา: {lasaPairKey}</div>}
        </div>
      )}

      <div
        style={{
          background: 'var(--bg-surface-subtle)',
          borderRadius: 'var(--radius-md)',
          padding: '10px 14px',
          marginBottom: 14,
          fontSize: 14,
        }}
      >
        <div className="text-muted" style={{ fontSize: 11 }}>ข้อความต้นฉบับ:</div>
        <div style={{ fontWeight: 600 }}>"{parsed.rawTranscript}"</div>
      </div>

      <div className="grid-2">
        <div className="input-group">
          <label className="input-label" htmlFor="confirm-code">รหัสความเสี่ยง (Legacy Code)</label>
          <select
            id="confirm-code"
            className="select-field"
            value={legacyCode}
            onChange={(e) => setLegacyCode(e.target.value)}
          >
            {Object.values(RISK_CODES_DICT).map((rc) => (
              <option key={rc.code} value={rc.code}>
                {rc.code} — {rc.nameTh}
              </option>
            ))}
          </select>
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="confirm-stage">ขั้นตอนที่ดักจับได้</label>
          <select
            id="confirm-stage"
            className="select-field"
            value={detectedStage}
            onChange={(e) => setDetectedStage(e.target.value)}
          >
            {Object.values(DETECTED_STAGES_DICT).map((st) => (
              <option key={st.code} value={st.code}>
                {st.code} — {st.nameTh}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="input-group">
        <label className="input-label" htmlFor="confirm-drug">ชื่อยา (Generic / Trade Name)</label>
        <input
          id="confirm-drug"
          type="text"
          className="input-field"
          value={drugName}
          onChange={(e) => setDrugName(e.target.value)}
          placeholder="เช่น Amlodipine 5 mg"
        />
      </div>

      <div className="grid-2">
        <div className="input-group">
          <label className="input-label" htmlFor="confirm-actual">ที่เกิดขึ้นจริง (Actual)</label>
          <input
            id="confirm-actual"
            type="text"
            className="input-field"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            placeholder="เช่น จัด 30 เม็ด"
          />
        </div>
        <div className="input-group">
          <label className="input-label" htmlFor="confirm-expected">ที่ถูกต้องควรเป็น (Expected)</label>
          <input
            id="confirm-expected"
            type="text"
            className="input-field"
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            placeholder="เช่น ต้อง 60 เม็ด"
          />
        </div>
      </div>

      <button
        type="button"
        className="chip"
        style={{ marginBottom: 12 }}
        onClick={() => setShowOptional((v) => !v)}
      >
        {showOptional ? 'ซ่อนข้อมูลเสริม (HN / AN / วอร์ด)' : '+ เพิ่มข้อมูลเสริม (HN / AN / วอร์ด — ไม่บังคับ)'}
      </button>

      {showOptional && (
        <div className="grid-2" style={{ marginBottom: 8 }}>
          <div className="input-group">
            <label className="input-label" htmlFor="confirm-hn">HN (ไม่บังคับ)</label>
            <input id="confirm-hn" className="input-field" value={hn} onChange={(e) => setHn(e.target.value)} />
          </div>
          <div className="input-group">
            <label className="input-label" htmlFor="confirm-an">AN / วอร์ด / คลินิก (ไม่บังคับ)</label>
            <input
              id="confirm-an"
              className="input-field"
              value={mode === 'IPD' ? an : wardClinic}
              onChange={(e) => (mode === 'IPD' ? setAn(e.target.value) : setWardClinic(e.target.value))}
              placeholder={mode === 'IPD' ? 'AN หรือชื่อหอผู้ป่วย' : 'คลินิก เช่น อายุรกรรม'}
            />
          </div>
        </div>
      )}

      <button
        type="button"
        id="btn-save-report"
        className="btn btn-primary btn-block mt-12"
        style={{ padding: '14px 20px', fontSize: 16 }}
        disabled={isSaving}
        onClick={handleSubmit}
      >
        <span className="material-symbols-outlined">save</span>
        {isSaving ? 'กำลังบันทึกลง D1...' : 'บันทึก Category B'}
      </button>
    </section>
  );
}
