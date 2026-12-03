import { useCallback, useEffect, useState } from 'react';
import { parseMedicationError } from '../shared/parser';
import type {
  ClarificationOption,
  ParsedMedicationError,
  QuickReportPayload,
  ReportRecord,
  WorkMode,
} from '../shared/types';
import { api } from './services/api';
import { useDevicePrefs } from './hooks/useDevicePrefs';
import { Header } from './components/Header';
import { FirstUseModal } from './components/FirstUseModal';
import { QuickReporter } from './components/QuickReporter';
import { SafetyGateModal } from './components/SafetyGateModal';
import { ClarificationCard } from './components/ClarificationCard';
import { ConfirmationCard } from './components/ConfirmationCard';
import { RecentReports } from './components/RecentReports';
import { ReportDetailModal } from './components/ReportDetailModal';
import { MastersModal } from './components/MastersModal';
import { AnalyticsView } from './components/AnalyticsView';
import { AdminSettingsModal } from './components/AdminSettingsModal';

export function App() {
  const { mode, setMode, alias, deviceId, onboarded, completeOnboarding } = useDevicePrefs();

  const [activeView, setActiveView] = useState<'home' | 'analytics'>('home');
  const [showOnboarding, setShowOnboarding] = useState(!onboarded);
  const [showMasters, setShowMasters] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [adminPin, setAdminPin] = useState('');

  const [transcript, setTranscript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [parsed, setParsed] = useState<ParsedMedicationError | null>(null);
  const [safetyStop, setSafetyStop] = useState<{ transcript: string; reason: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [recentReports, setRecentReports] = useState<ReportRecord[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ReportRecord | null>(null);

  const loadRecentReports = useCallback(async () => {
    if (!deviceId) return;
    setLoadingRecent(true);
    try {
      const res = await api.getRecentReports(deviceId, 15);
      if (res.success) {
        setRecentReports(res.reports || []);
      }
    } catch {
      // Offline or local dev without D1
    } finally {
      setLoadingRecent(false);
    }
  }, [deviceId]);

  useEffect(() => {
    void loadRecentReports();
  }, [loadRecentReports]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4500);
  };

  const handleParsedOutcome = (result: ParsedMedicationError) => {
    if (result.catBEligible === false || result.patientReached === 'Yes') {
      setParsed(null);
      setSafetyStop({
        transcript: result.rawTranscript || transcript,
        reason: result.safetyStopReason || 'พบข้อความบ่งชี้ว่ายาถึงตัวผู้ป่วยแล้ว',
      });
      return;
    }
    setSafetyStop(null);
    setParsed(result);
  };

  const handleAnalyzeText = async (text: string, useAi: boolean) => {
    const clean = text.trim();
    if (!clean) return;
    setIsAnalyzing(true);
    setToast(null);
    try {
      if (useAi) {
        const res = await api.parseText(clean, mode, true);
        if (res.aiFallbackWarning) {
          showToast('error', `AI ไม่พร้อมใช้งาน (${res.aiFallbackWarning}) — ใช้ Rule Parser แทน`);
        }
        if (res.parsed) {
          handleParsedOutcome(res.parsed);
          return;
        }
      }
      // Instant local deterministic rule-based parser (0ms latency, 100% offline-capable)
      const localResult = parseMedicationError(clean, mode);
      handleParsedOutcome(localResult);
    } catch (err) {
      const localResult = parseMedicationError(clean, mode);
      handleParsedOutcome(localResult);
      showToast('error', err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ AI ได้ ใช้ Rule Parser แทน');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeAudio = async (base64: string, mimeType: string) => {
    setIsAnalyzing(true);
    setToast(null);
    try {
      const res = await api.parseAudio(base64, mimeType, mode);
      if (res.success && res.parsed) {
        setTranscript(res.parsed.rawTranscript || '');
        handleParsedOutcome(res.parsed);
      } else {
        showToast('error', res.error || 'ไม่สามารถวิเคราะห์เสียงด้วย Gemini AI ได้');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'การส่งไฟล์เสียงล้มเหลว');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClarificationSelect = (option: ClarificationOption) => {
    if (!parsed) return;
    setParsed({
      ...parsed,
      process: option.process || parsed.process,
      processStage: option.processStage || parsed.processStage,
      legacyCode: option.legacyCode || parsed.legacyCode,
      errorType: option.errorType || parsed.errorType,
      detectedStage: option.detectedStage || parsed.detectedStage,
      confidence: 'High',
      requiresClarification: false,
      neededClarification: true,
      clarificationId: parsed.clarification?.id || '',
      clarification: null,
    });
  };

  const handleSaveReport = async (payload: QuickReportPayload) => {
    setIsSaving(true);
    try {
      const res = await api.saveQuickReport(payload);
      if (res.success) {
        setParsed(null);
        setTranscript('');
        showToast('success', `✅ บันทึก Category B เรียบร้อยแล้ว (${payload.legacyCode})`);
        await loadRecentReports();
      } else {
        showToast('error', res.error || 'ไม่สามารถบันทึกข้อมูลได้');
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'เกิดข้อผิดพลาดขณะบันทึก');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSwitchMode = (nextMode: WorkMode) => {
    setMode(nextMode);
    if (transcript.trim() && parsed) {
      const reparsed = parseMedicationError(transcript.trim(), nextMode);
      handleParsedOutcome(reparsed);
    }
  };

  return (
    <div className="app-shell">
      <Header
        mode={mode}
        alias={alias}
        onModeChange={handleSwitchMode}
        onOpenMasters={() => setShowMasters(true)}
        onOpenAnalytics={() => setActiveView('analytics')}
        onOpenSettings={() => setShowSettings(true)}
        onEditAlias={() => setShowOnboarding(true)}
        activeView={activeView}
        onBackHome={() => setActiveView('home')}
      />

      {toast && (
        <div
          className={`alert-box ${toast.type === 'success' ? 'alert-success' : 'alert-had'}`}
          role="status"
        >
          {toast.text}
        </div>
      )}

      {activeView === 'analytics' ? (
        <AnalyticsView
          adminPin={adminPin}
          onPinVerified={setAdminPin}
          onBack={() => setActiveView('home')}
        />
      ) : (
        <main>
          <QuickReporter
            mode={mode}
            transcript={transcript}
            onTranscriptChange={setTranscript}
            onAnalyzeText={handleAnalyzeText}
            onAnalyzeAudio={handleAnalyzeAudio}
            isAnalyzing={isAnalyzing}
          />

          {parsed && parsed.requiresClarification && parsed.clarification && (
            <ClarificationCard
              clarification={parsed.clarification}
              transcript={parsed.rawTranscript}
              onSelect={handleClarificationSelect}
              onSkip={() => setParsed({ ...parsed, requiresClarification: false })}
            />
          )}

          {parsed && (!parsed.requiresClarification || !parsed.clarification) && (
            <ConfirmationCard
              parsed={parsed}
              mode={mode}
              alias={alias}
              deviceId={deviceId}
              isSaving={isSaving}
              onSave={handleSaveReport}
              onCancel={() => setParsed(null)}
              onSwitchMode={handleSwitchMode}
            />
          )}

          <RecentReports
            reports={recentReports}
            isLoading={loadingRecent}
            onSelect={(r) => setSelectedReport(r)}
            onRefresh={() => void loadRecentReports()}
          />
        </main>
      )}

      {showOnboarding && (
        <FirstUseModal
          initialMode={mode}
          initialAlias={alias}
          onComplete={(m, a) => {
            completeOnboarding(m, a);
            setShowOnboarding(false);
          }}
          onClose={onboarded ? () => setShowOnboarding(false) : undefined}
        />
      )}

      {safetyStop && (
        <SafetyGateModal
          transcript={safetyStop.transcript}
          reason={safetyStop.reason}
          onDismiss={() => {
            setSafetyStop(null);
            setTranscript('');
          }}
        />
      )}

      {selectedReport && (
        <ReportDetailModal
          report={selectedReport}
          deviceId={deviceId}
          alias={alias}
          onClose={() => setSelectedReport(null)}
          onUpdated={() => {
            void loadRecentReports();
            setSelectedReport(null);
          }}
        />
      )}

      {showMasters && <MastersModal alias={alias} onClose={() => setShowMasters(false)} />}

      {showSettings && (
        <AdminSettingsModal
          adminPin={adminPin}
          onPinVerified={setAdminPin}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;
