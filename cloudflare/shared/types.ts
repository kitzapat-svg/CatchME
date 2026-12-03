export type WorkMode = 'OPD' | 'IPD';

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface ClarificationOption {
  label: string;
  value: string;
  process?: string;
  processStage?: string;
  legacyCode?: string;
  errorType?: string;
  detectedStage?: string;
}

export interface ClarificationPrompt {
  id: string;
  question: string;
  options: ClarificationOption[];
}

export interface HadDetails {
  isHad: boolean;
  hadDrug?: string | null;
  genericName?: string | null;
  hadCategory?: string | null;
  categoryName?: string | null;
  category?: number | string | null;
  alertMessage?: string | null;
}

export interface LasaDetails {
  isLasa: boolean;
  lasaType?: string | null;
  lasaPairKey?: string | null;
  prescribedDrug?: string | null;
  dispensedDrug?: string | null;
  riskLevel?: string | null;
  notes?: string | null;
}

export interface ParsedMedicationError {
  rawTranscript: string;
  normalizedTranscript: string;
  mode: WorkMode;
  parserVersion: string;
  catBEligible: boolean;
  patientReached: 'No' | 'Yes';
  safetyStopReason?: string;
  process: string;
  processStage: string;
  standardErrorCode?: string;
  errorType: string;
  legacyCode: string | null;
  legacyEvent?: string;
  detectedStage: string;
  confidence: ConfidenceLevel;
  requiresClarification?: boolean;
  neededClarification?: boolean;
  clarification?: ClarificationPrompt | null;
  clarificationId?: string;
  modeConflict?: {
    suggestedMode: WorkMode;
    reason: string;
  } | null;
  extractedEntities?: {
    drugs?: string[];
    strength?: string;
    actual?: string;
    expected?: string;
  };
  drugName?: string;
  strength?: string;
  actual?: string;
  expected?: string;
  isHad?: boolean;
  hadCategory?: string;
  hadDrug?: string;
  hadDetails?: HadDetails | null;
  isLasa?: boolean;
  lasaType?: string;
  lasaPairKey?: string;
  lasaPrescribed?: string;
  lasaDispensed?: string;
  lasaDetails?: LasaDetails | null;
  source?: 'rule' | 'gemini' | 'gemini-audio';
  notes?: string;
}

export interface QuickReportPayload {
  mode: WorkMode;
  reporterAlias: string;
  deviceSessionId: string;
  rawTranscript: string;
  normalizedTranscript?: string;
  parserVersion?: string;
  confidence?: ConfidenceLevel;
  neededClarification?: boolean;
  clarificationId?: string;
  process: string;
  processStage?: string;
  standardErrorCode?: string;
  errorType: string;
  legacyCode: string;
  legacyEvent?: string;
  detectedStage: string;
  drugName?: string;
  strength?: string;
  actual?: string;
  expected?: string;
  hn?: string;
  an?: string;
  wardClinic?: string;
  catBEligible: boolean;
  patientReached: 'No' | 'Yes';
  isLasa?: boolean;
  lasaType?: string;
  lasaPrescribed?: string;
  lasaDispensed?: string;
  lasaPairKey?: string;
  tradeName?: string;
  isHad?: boolean;
  hadCategory?: string;
  hadDrug?: string;
}

export interface ReportRecord {
  recordId: string;
  createdAt: string;
  mode: WorkMode;
  reporterAlias: string;
  deviceSessionId?: string;
  rawTranscript: string;
  normalizedTranscript?: string;
  parserVersion?: string;
  confidence?: string;
  legacyCode: string;
  errorType: string;
  process: string;
  processStage?: string;
  detectedStage?: string;
  drugName: string;
  strength: string;
  actual: string;
  expected: string;
  hn: string;
  an: string;
  wardClinic: string;
  status: string;
  isLasa: boolean;
  lasaType: string;
  lasaPairKey: string;
  lasaPrescribed?: string;
  lasaDispensed?: string;
  isHad: boolean;
  hadCategory: string;
  hadDrug: string;
  voidReason: string;
  updatedAt: string;
  reviewRequired: boolean;
  reviewedAt: string;
  reviewedBy: string;
  reviews?: MedicationReviewRecord[];
}

export interface MedicationReviewRecord {
  reviewId: string;
  recordId: string;
  reviewedAt: string;
  reviewedBy: string;
  lasa: boolean;
  lasaPair: string;
  had: boolean;
  hadDrug: string;
  contributingFactors: string;
  rootCauseNote: string;
  immediateAction: string;
  correctiveAction: string;
  followUpRequired: boolean;
  followUpDue: string;
  reviewStatus: string;
  reviewNote: string;
}

export interface HadMasterItem {
  hadId: string;
  genericName: string;
  tradeNames: string;
  dosageForm: string;
  strengths: string;
  categoryNo: number;
  categoryName: string;
  alertMessage: string;
  active: boolean;
}

export interface LasaMasterItem {
  pairId: string;
  drug1: string;
  drug2: string;
  lasaType: string;
  scope: string;
  riskLevel: string;
  tallman1: string;
  tallman2: string;
  notes: string;
  active: boolean;
}

export interface EmergingLasaPair {
  pairKey: string;
  drug1: string;
  drug2: string;
  count: number;
  scope: string;
  lasaType: string;
  lastSeen: string;
}

export interface SafetyAnalyticsSummary {
  totalNearMiss: number;
  hadCount: number;
  lasaCount: number;
  topStage: string;
  opdCount: number;
  ipdCount: number;
  stages: {
    Prescribing: number;
    Transcribing: number;
    'Pre-dispensing': number;
    Other: number;
  };
  topErrors: Array<{ name: string; count: number }>;
  hadBreakdown: {
    cat1: number;
    cat2: number;
    cat3: number;
    topDrugs: Array<{ name: string; count: number }>;
  };
  reviewedCount: number;
  voidCount: number;
}

export interface AdminSettings {
  alertEnabled: boolean;
  alertHadOnly: boolean;
  telegramBotToken: string;
  telegramChatId: string;
  geminiApiKey: string;
  geminiModel: string;
  geminiEnabled: boolean;
  hasEnvGeminiKey?: boolean;
  hasEnvTelegramToken?: boolean;
}
