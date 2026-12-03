import type {
  AdminSettings,
  EmergingLasaPair,
  HadMasterItem,
  LasaMasterItem,
  ParsedMedicationError,
  QuickReportPayload,
  ReportRecord,
  SafetyAnalyticsSummary,
  WorkMode,
} from '../../shared/types';

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok && !(data as { success?: boolean }).success) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  health: () => apiFetch<{ version: string; status: string; dbConnected: boolean }>('/api/health'),

  parseText: (transcript: string, mode: WorkMode, useAi = false) =>
    apiFetch<{ success: boolean; parsed?: ParsedMedicationError; error?: string; aiFallbackWarning?: string }>(
      '/api/parse',
      {
        method: 'POST',
        body: JSON.stringify({ transcript, mode, useAi }),
      },
    ),

  parseAudio: (audioBase64: string, mimeType: string, mode: WorkMode) =>
    apiFetch<{ success: boolean; parsed?: ParsedMedicationError; error?: string; needSetup?: boolean }>(
      '/api/parse',
      {
        method: 'POST',
        body: JSON.stringify({ audioBase64, mimeType, mode }),
      },
    ),

  saveQuickReport: (payload: QuickReportPayload) =>
    apiFetch<{ success: boolean; recordId?: string; createdAt?: string; error?: string }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRecentReports: (deviceSessionId: string, limit = 15) =>
    apiFetch<{ success: boolean; reports: ReportRecord[] }>(
      `/api/reports?deviceSessionId=${encodeURIComponent(deviceSessionId)}&limit=${limit}`,
    ),

  getReportDetail: (recordId: string) =>
    apiFetch<{ success: boolean; report: ReportRecord }>(`/api/reports/${encodeURIComponent(recordId)}`),

  updateReport: (
    recordId: string,
    updateData: Partial<ReportRecord>,
    deviceSessionId: string,
    reporterAlias: string,
  ) =>
    apiFetch<{ success: boolean; updatedAt?: string; error?: string }>(
      `/api/reports/${encodeURIComponent(recordId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ action: 'update', updateData, deviceSessionId, reporterAlias }),
      },
    ),

  voidReport: (recordId: string, reason: string, deviceSessionId: string, reporterAlias: string) =>
    apiFetch<{ success: boolean; status?: string; error?: string }>(
      `/api/reports/${encodeURIComponent(recordId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ action: 'void', reason, deviceSessionId, reporterAlias }),
      },
    ),

  saveMedicationReview: (reviewData: Record<string, unknown>) =>
    apiFetch<{ success: boolean; reviewId?: string; error?: string }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(reviewData),
    }),

  getHadMaster: () => apiFetch<{ success: boolean; items: HadMasterItem[] }>('/api/masters/had'),

  getLasaMaster: () => apiFetch<{ success: boolean; items: LasaMasterItem[] }>('/api/masters/lasa'),

  getEmergingLasa: (mode: 'ALL' | WorkMode = 'ALL', threshold = 2) =>
    apiFetch<{ success: boolean; items: EmergingLasaPair[] }>(
      `/api/masters/lasa?emerging=1&mode=${mode}&threshold=${threshold}`,
    ),

  promoteEmergingLasa: (pair: {
    drug1: string;
    drug2: string;
    lasaType?: string;
    scope?: string;
    reporterAlias?: string;
  }) =>
    apiFetch<{ success: boolean; pairId?: string; message?: string; error?: string }>('/api/masters/lasa', {
      method: 'POST',
      body: JSON.stringify(pair),
    }),

  verifyAdminPin: (pin: string) =>
    apiFetch<{ success: boolean; error?: string }>('/api/admin/verify-pin', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),

  getSafetyAnalytics: (pin: string, timeRange: '7d' | '30d' | 'month' | 'all', filterMode: 'ALL' | WorkMode) =>
    apiFetch<{ success: boolean; summary?: SafetyAnalyticsSummary; error?: string }>('/api/analytics', {
      method: 'POST',
      body: JSON.stringify({ pin, timeRange, filterMode }),
    }),

  exportCsv: (pin: string, timeRange: '7d' | '30d' | 'month' | 'all', filterMode: 'ALL' | WorkMode) =>
    apiFetch<{ success: boolean; filename?: string; csvContent?: string; rowCount?: number; error?: string }>(
      '/api/analytics',
      {
        method: 'POST',
        body: JSON.stringify({ pin, timeRange, filterMode, exportCsv: true }),
      },
    ),

  getAdminSettings: (pin: string) =>
    apiFetch<{ success: boolean; settings?: AdminSettings; error?: string }>('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ action: 'get', pin }),
    }),

  updateAdminSettings: (pin: string, settings: Record<string, unknown>) =>
    apiFetch<{ success: boolean; message?: string; error?: string }>('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ action: 'update', pin, settings }),
    }),

  testTelegram: (pin: string, token?: string, chatId?: string) =>
    apiFetch<{ success: boolean; message?: string; error?: string }>('/api/admin/test-telegram', {
      method: 'POST',
      body: JSON.stringify({ pin, token, chatId }),
    }),

  testGemini: (pin: string, apiKey?: string, model?: string) =>
    apiFetch<{ success: boolean; message?: string; error?: string }>('/api/admin/test-gemini', {
      method: 'POST',
      body: JSON.stringify({ pin, apiKey, model }),
    }),
};
