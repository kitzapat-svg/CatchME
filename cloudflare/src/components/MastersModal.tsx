import { useEffect, useState } from 'react';
import type { EmergingLasaPair, HadMasterItem, LasaMasterItem } from '../../shared/types';
import { api } from '../services/api';

interface MastersModalProps {
  alias: string;
  onClose: () => void;
}

export function MastersModal({ alias, onClose }: MastersModalProps) {
  const [tab, setTab] = useState<'had' | 'lasa' | 'emerging'>('had');
  const [hadList, setHadList] = useState<HadMasterItem[]>([]);
  const [lasaList, setLasaList] = useState<LasaMasterItem[]>([]);
  const [emergingList, setEmergingList] = useState<EmergingLasaPair[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [h, l, e] = await Promise.all([api.getHadMaster(), api.getLasaMaster(), api.getEmergingLasa('ALL', 2)]);
      setHadList(h.items || []);
      setLasaList(l.items || []);
      setEmergingList(e.items || []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const q = query.trim().toLowerCase();
  const filteredHad = hadList.filter(
    (item) =>
      !q ||
      item.genericName.toLowerCase().includes(q) ||
      item.tradeNames.toLowerCase().includes(q) ||
      item.alertMessage.toLowerCase().includes(q),
  );
  const filteredLasa = lasaList.filter(
    (item) =>
      !q ||
      item.drug1.toLowerCase().includes(q) ||
      item.drug2.toLowerCase().includes(q) ||
      item.notes.toLowerCase().includes(q),
  );

  const handlePromote = async (pair: EmergingLasaPair) => {
    try {
      const res = await api.promoteEmergingLasa({
        drug1: pair.drug1,
        drug2: pair.drug2,
        lasaType: pair.lasaType,
        scope: pair.scope,
        reporterAlias: alias || 'Pharmacist',
      });
      setMsg(res.message || 'เพิ่มคู่ยา LASA สำเร็จ');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="masters-title">
      <div className="modal-card" style={{ maxWidth: 680 }}>
        <div className="modal-header">
          <h2 id="masters-title" className="modal-title">
            💊 บัญชียาเฝ้าระวัง HAD & LASA
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="ปิด">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex-wrap" style={{ marginBottom: 14 }}>
          <button type="button" className={`btn ${tab === 'had' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('had')}>
            🚨 HAD ({hadList.length})
          </button>
          <button type="button" className={`btn ${tab === 'lasa' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('lasa')}>
            ⚠️ LASA ({lasaList.length})
          </button>
          <button
            type="button"
            className={`btn ${tab === 'emerging' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setTab('emerging')}
          >
            🔍 Emerging LASA ({emergingList.length})
          </button>
        </div>

        {tab !== 'emerging' && (
          <div className="input-group">
            <input
              type="search"
              className="input-field"
              placeholder="ค้นหาชื่อยา..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}

        {msg && <div className="alert-box alert-info">{msg}</div>}
        {loading && <div className="text-muted">กำลังโหลดข้อมูล...</div>}

        {!loading && tab === 'had' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredHad.map((item) => (
              <div key={item.hadId} className="card" style={{ marginBottom: 0, padding: 14 }}>
                <div className="flex-between">
                  <strong style={{ fontSize: 15, textTransform: 'capitalize' }}>
                    {item.genericName} {item.tradeNames ? `(${item.tradeNames})` : ''}
                  </strong>
                  <span className="badge badge-had">หมวด {item.categoryNo}</span>
                </div>
                <div className="text-muted" style={{ marginTop: 4 }}>
                  {item.dosageForm} • {item.strengths}
                </div>
                <div style={{ marginTop: 6, fontSize: 13, color: 'var(--error-text)' }}>
                  {item.alertMessage}
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && tab === 'lasa' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredLasa.map((item) => (
              <div key={item.pairId} className="card" style={{ marginBottom: 0, padding: 14 }}>
                <div className="flex-between">
                  <strong>
                    {item.tallman1} ↔ {item.tallman2}
                  </strong>
                  <div className="flex-wrap">
                    <span className={`badge ${item.scope === 'IPD' ? 'badge-ipd' : 'badge-opd'}`}>{item.scope}</span>
                    <span className="badge badge-lasa">{item.lasaType}</span>
                  </div>
                </div>
                <div className="text-muted" style={{ marginTop: 4 }}>{item.notes}</div>
              </div>
            ))}
          </div>
        )}

        {!loading && tab === 'emerging' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {emergingList.length === 0 ? (
              <div className="text-muted" style={{ textAlign: 'center', padding: 20 }}>
                ยังไม่พบคู่ยา LASA ใหม่ที่เกิดซ้ำตั้งแต่ 2 ครั้งขึ้นไป
              </div>
            ) : (
              emergingList.map((pair) => (
                <div key={pair.pairKey} className="card flex-between" style={{ marginBottom: 0, padding: 14 }}>
                  <div>
                    <strong>
                      {pair.drug1} ↔ {pair.drug2}
                    </strong>
                    <div className="text-muted">
                      พบซ้ำ {pair.count} ครั้ง • {pair.scope} • {pair.lasaType}
                    </div>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={() => handlePromote(pair)}>
                    + เพิ่มเข้า LASA หลัก
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
