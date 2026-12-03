import { useRef, useState } from 'react';
import { QUICK_PRESETS } from '../../shared/taxonomy';
import type { WorkMode } from '../../shared/types';
import {
  isMediaRecorderSupported,
  isWebSpeechSupported,
  startAudioRecording,
  startWebSpeechRecognition,
  type SpeechSession,
} from '../services/speech';

interface QuickReporterProps {
  mode: WorkMode;
  transcript: string;
  onTranscriptChange: (text: string) => void;
  onAnalyzeText: (text: string, useAi: boolean) => void;
  onAnalyzeAudio: (base64: string, mimeType: string) => void;
  isAnalyzing: boolean;
}

export function QuickReporter({
  mode,
  transcript,
  onTranscriptChange,
  onAnalyzeText,
  onAnalyzeAudio,
  isAnalyzing,
}: QuickReporterProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordMode, setRecordMode] = useState<'webspeech' | 'audio'>(() =>
    isWebSpeechSupported() ? 'webspeech' : 'audio',
  );
  const [statusMsg, setStatusMsg] = useState('กดไมค์แล้วพูดเหตุการณ์ที่พบ หรือพิมพ์ด้านล่าง');
  const [errorMsg, setErrorMsg] = useState('');
  const [useAi, setUseAi] = useState(false);
  const sessionRef = useRef<SpeechSession | null>(null);

  const webSpeechAvailable = isWebSpeechSupported();
  const mediaRecorderAvailable = isMediaRecorderSupported();

  const handleToggleMic = async () => {
    setErrorMsg('');

    if (isRecording) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      setIsRecording(false);
      setStatusMsg('หยุดบันทึกเสียงแล้ว');
      return;
    }

    if (recordMode === 'webspeech' && webSpeechAvailable) {
      setIsRecording(true);
      setStatusMsg('กำลังฟัง... พูดได้เลย (กดอีกครั้งเพื่อหยุด)');
      const session = startWebSpeechRecognition({
        onInterim: (text) => onTranscriptChange(text),
        onFinal: (text) => {
          onTranscriptChange(text);
          onAnalyzeText(text, useAi);
        },
        onError: (msg) => {
          setErrorMsg(msg);
          setIsRecording(false);
          setStatusMsg('ลองกดไมค์อีกครั้ง หรือเปลี่ยนเป็นโหมดอัดเสียง AI / พิมพ์ข้อความ');
        },
        onEnd: () => {
          setIsRecording(false);
          sessionRef.current = null;
          setStatusMsg('กดไมค์แล้วพูดเหตุการณ์ที่พบ หรือพิมพ์ด้านล่าง');
        },
      });
      sessionRef.current = session;
      return;
    }

    if (mediaRecorderAvailable) {
      setStatusMsg('กำลังอัดเสียงส่งให้ Gemini AI... (กดอีกครั้งเพื่อหยุดและวิเคราะห์)');
      const session = await startAudioRecording({
        onRecorded: (base64, mimeType) => {
          setStatusMsg('กำลังถอดเสียงและวิเคราะห์ด้วย Gemini AI...');
          onAnalyzeAudio(base64, mimeType);
        },
        onError: (msg) => {
          setErrorMsg(msg);
          setIsRecording(false);
          setStatusMsg('กรุณาตรวจสอบสิทธิ์ไมโครโฟนหรือพิมพ์ข้อความแทน');
        },
      });
      if (session) {
        sessionRef.current = session;
        setIsRecording(true);
      }
      return;
    }

    setErrorMsg('เบราว์เซอร์นี้ไม่รองรับไมโครโฟน กรุณาพิมพ์รายงานในช่องข้อความด้านล่าง');
  };

  const presets = QUICK_PRESETS[mode];

  return (
    <section className="card mic-hero">
      <div className="flex-between" style={{ marginBottom: 8 }}>
        <span className="badge badge-catb">Category B • Near Miss Only</span>
        <span className={`badge ${mode === 'IPD' ? 'badge-ipd' : 'badge-opd'}`}>
          โหมด {mode}
        </span>
      </div>

      <div className="mic-stage">
        <button
          type="button"
          id="btn-mic-record"
          className={`mic-button ${isRecording ? 'recording' : ''}`}
          onClick={handleToggleMic}
          disabled={isAnalyzing}
          aria-label={isRecording ? 'หยุดบันทึกเสียง' : 'กดเพื่อพูดรายงาน'}
        >
          <span className="material-symbols-outlined">{isRecording ? 'stop' : 'mic'}</span>
          <span style={{ fontSize: 12, fontWeight: 700 }}>{isRecording ? 'หยุด' : 'กดพูด'}</span>
        </button>

        <div className={`mic-status-text ${isRecording ? 'recording' : ''}`}>
          {isAnalyzing ? 'กำลังวิเคราะห์เหตุการณ์...' : statusMsg}
        </div>

        {webSpeechAvailable && mediaRecorderAvailable && (
          <div className="flex-wrap" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="chip"
              onClick={() => setRecordMode('webspeech')}
              style={
                recordMode === 'webspeech'
                  ? { background: 'var(--primary-soft)', borderColor: 'var(--primary)', color: 'var(--primary)' }
                  : undefined
              }
            >
              🎙️ Web Speech (เร็ว/ฟรี)
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => setRecordMode('audio')}
              style={
                recordMode === 'audio'
                  ? { background: 'var(--secondary-soft)', borderColor: 'var(--secondary)', color: 'var(--secondary)' }
                  : undefined
              }
            >
              ✨ อัดเสียงส่ง Gemini AI
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="alert-box alert-had" style={{ textAlign: 'left' }}>
          {errorMsg}
        </div>
      )}

      <div className="input-group">
        <label className="input-label" htmlFor="transcript-input">
          ข้อความรายงาน (พูดหรือพิมพ์ 1 ประโยคสั้น ๆ)
        </label>
        <textarea
          id="transcript-input"
          className="textarea-field"
          placeholder={
            mode === 'OPD'
              ? 'เช่น คนจัด Amlodipine มา 30 เม็ด แต่ต้อง 60 เม็ด เภสัชเช็คเจอ'
              : 'เช่น ตกหล่นคำสั่ง STAT Meropenem เภสัชตรวจเจอก่อนส่งวอร์ด'
          }
          value={transcript}
          onChange={(e) => onTranscriptChange(e.target.value)}
        />
      </div>

      <div className="flex-between" style={{ flexWrap: 'wrap', gap: 10 }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={useAi}
            onChange={(e) => setUseAi(e.target.checked)}
          />
          ใช้ Gemini AI ช่วยวิเคราะห์ (Server-side)
        </label>

        <div className="flex-wrap">
          {transcript && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onTranscriptChange('')}
              disabled={isAnalyzing}
            >
              ล้าง
            </button>
          )}
          <button
            type="button"
            id="btn-analyze"
            className="btn btn-primary"
            disabled={!transcript.trim() || isAnalyzing}
            onClick={() => onAnalyzeText(transcript, useAi)}
          >
            <span className="material-symbols-outlined">auto_awesome</span>
            {isAnalyzing ? 'กำลังวิเคราะห์...' : 'วิเคราะห์'}
          </button>
        </div>
      </div>

      <div style={{ textAlign: 'left', marginTop: 16 }}>
        <div className="text-muted" style={{ fontSize: 12, fontWeight: 600 }}>
          ตัวอย่างด่วน ({mode}):
        </div>
        <div className="chip-row">
          {presets.map((p) => (
            <button
              key={p.code}
              type="button"
              className="chip"
              onClick={() => {
                onTranscriptChange(p.text);
                onAnalyzeText(p.text, false);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
