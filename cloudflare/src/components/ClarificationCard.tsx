import type { ClarificationOption, ClarificationPrompt } from '../../shared/types';

interface ClarificationCardProps {
  clarification: ClarificationPrompt;
  transcript: string;
  onSelect: (option: ClarificationOption) => void;
  onSkip: () => void;
}

export function ClarificationCard({ clarification, transcript, onSelect, onSkip }: ClarificationCardProps) {
  return (
    <section className="card" style={{ border: '2px solid var(--secondary-container)' }}>
      <div className="flex-between" style={{ marginBottom: 10 }}>
        <span className="badge badge-ipd">ขอข้อมูลเพิ่มเติม 1 ข้อ</span>
        <button type="button" className="chip" onClick={onSkip}>
          ข้ามไปหน้ายืนยัน
        </button>
      </div>

      <h3 className="card-title">{clarification.question}</h3>
      <div className="text-muted" style={{ marginBottom: 14 }}>
        จากข้อความ: "{transcript}"
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {clarification.options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className="btn btn-secondary btn-block"
            style={{ justifyContent: 'space-between', textAlign: 'left', padding: '14px 16px' }}
            onClick={() => onSelect(opt)}
          >
            <span>{opt.label}</span>
            {opt.legacyCode && <span className="badge badge-catb">{opt.legacyCode}</span>}
          </button>
        ))}
      </div>
    </section>
  );
}
