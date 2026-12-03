import type { Env } from './http';
import { getAppSetting } from './db';
import { detectHadInfo, detectLasaInfo } from '../../../shared/parser';
import type { ParsedMedicationError, WorkMode } from '../../../shared/types';

const CLINICAL_SYSTEM_PROMPT = `You are CatchME AI, an expert hospital pharmacy clinical assistant for Medication Error Category B (Near Miss: detected and intercepted before reaching patient).
Hospital Cat B Taxonomies:
- Prescribing (PS01): A01 (Allergy), A05 (Wrong strength), A07 (Wrong dose), A08 (Interaction), A10 (Wrong qty), A11 (Duplicate), A15 (Incomplete/unclear), A16 (Omission), A17 (Wrong visit)
- Transcribing (PS02): E05 (Scan error), E06 (Wrong patient label), E08 (Communication/transcription), E11 (STAT omission)
- Pre-dispensing Entry (PS03): B03 (Wrong drug), B06 (Wrong instruction), B08 (Wrong qty), B09 (Wrong duration), B16 (Wrong strength), B18 (Omission), B21 (Wrong order cont/one-day), B22 (STAT omission), B23 (Not stopped)
- Pre-dispensing Picking (PS04): B25 (Wrong patient bag), B26 (Wrong drug picking), B28 (Wrong strength picking), B29 (Wrong quantity picking), B30 (Omission picking), B31 (Extra drug), B32 (Expired), B34 (Mixed patient item in bag), B35 (Packaging)
- Interception Stages: DS01 (Pharmacist order review), DS02 (Data entry/label check), DS03 (Picking/preparation), DS04 (Pharmacist final check), DS05 (Before sending to ward), DS06 (Ward check before patient)

Safety Gate Hard Stop:
If the medication has REACHED the patient (e.g. จ่ายยาไปแล้ว, คนไข้กินแล้ว, ได้รับยาแล้ว, พยาบาลให้แล้ว):
Set "patientReached": "Yes", "catBEligible": false, "safetyStopReason": "ยาถึงตัวผู้ป่วยแล้ว ไม่ใช่ Category B"

Output strictly valid JSON matching this schema:
{
  "transcript": "ข้อความรายงานภาษาไทย (สะกดชื่อยา Generic name ภาษาอังกฤษให้ถูกต้อง เช่น Amlodipine, Metoprolol)",
  "catBEligible": true,
  "patientReached": "No",
  "safetyStopReason": "",
  "process": "Prescribing" | "Transcribing" | "Pre-dispensing",
  "processStage": "PS01" | "PS02" | "PS03" | "PS04",
  "legacyCode": "B29",
  "errorType": "ผิดจำนวน/ปริมาณ",
  "detectedStage": "DS04",
  "confidence": "High" | "Medium" | "Low",
  "drugName": "Amlodipine",
  "actualValue": "30 เม็ด",
  "expectedValue": "60 เม็ด",
  "notes": "สรุปสั้นๆ"
}`;

interface GeminiRawResult {
  transcript?: string;
  catBEligible?: boolean;
  patientReached?: 'No' | 'Yes';
  safetyStopReason?: string;
  process?: string;
  processStage?: string;
  legacyCode?: string;
  errorType?: string;
  detectedStage?: string;
  confidence?: 'High' | 'Medium' | 'Low';
  drugName?: string;
  actualValue?: string;
  expectedValue?: string;
  notes?: string;
}

async function resolveGeminiConfig(env: Env): Promise<{ apiKey: string; model: string; enabled: boolean }> {
  const enabled = (await getAppSetting(env.DB, 'gemini_enabled', 'true')) === 'true';
  const model = (await getAppSetting(env.DB, 'gemini_model', 'gemini-2.5-flash')) || 'gemini-2.5-flash';
  const dbKey = await getAppSetting(env.DB, 'gemini_api_key', '');
  const apiKey = (env.GEMINI_API_KEY || dbKey || '').trim();
  return { apiKey, model, enabled };
}

async function callGemini(
  apiKey: string,
  model: string,
  parts: Array<Record<string, unknown>>,
): Promise<GeminiRawResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!rawText) {
    throw new Error('Gemini API ไม่ได้ส่งผลลัพธ์กลับมา');
  }
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned) as GeminiRawResult;
}

export async function parseWithGeminiServer(
  env: Env,
  input: { transcript?: string; audioBase64?: string; mimeType?: string; mode: WorkMode },
): Promise<{ success: boolean; parsed?: ParsedMedicationError; error?: string; needSetup?: boolean }> {
  const cfg = await resolveGeminiConfig(env);
  if (!cfg.enabled) {
    return { success: false, error: 'ระบบ Gemini AI ถูกปิดใช้งานในการตั้งค่า' };
  }
  if (!cfg.apiKey) {
    return {
      success: false,
      error: 'ยังไม่ได้ตั้งค่า Gemini API Key (ตั้งค่าได้ในหน้า Admin Settings หรือ Cloudflare Secrets)',
      needSetup: true,
    };
  }

  const parts: Array<Record<string, unknown>> = [
    { text: `${CLINICAL_SYSTEM_PROMPT}\n\nMode: ${input.mode}` },
  ];

  if (input.audioBase64 && input.mimeType) {
    parts.push({
      inline_data: {
        mime_type: input.mimeType,
        data: input.audioBase64,
      },
    });
    parts.push({ text: 'กรุณาถอดเสียงภาษาไทยและวิเคราะห์ความคลาดเคลื่อนทางยาตาม JSON schema ข้างต้น' });
  } else if (input.transcript?.trim()) {
    parts.push({ text: `Report Text: ${input.transcript.trim()}` });
  } else {
    return { success: false, error: 'ไม่พบข้อความหรือไฟล์เสียงสำหรับวิเคราะห์' };
  }

  try {
    const ai = await callGemini(cfg.apiKey, cfg.model, parts);
    const finalTranscript = (ai.transcript || input.transcript || '').trim();
    const isReached = ai.patientReached === 'Yes' || ai.catBEligible === false;

    if (isReached) {
      return {
        success: true,
        parsed: {
          rawTranscript: finalTranscript,
          normalizedTranscript: finalTranscript,
          mode: input.mode,
          parserVersion: `Gemini-${cfg.model}`,
          catBEligible: false,
          patientReached: 'Yes',
          safetyStopReason: ai.safetyStopReason || 'พบสัญญาณว่ายาอาจถึงตัวผู้ป่วยแล้ว ไม่ใช่ Category B',
          process: ai.process || 'Pre-dispensing',
          processStage: ai.processStage || 'PS04',
          errorType: ai.errorType || 'ยาถึงตัวผู้ป่วย',
          legacyCode: null,
          detectedStage: ai.detectedStage || 'DS04',
          confidence: 'High',
          source: input.audioBase64 ? 'gemini-audio' : 'gemini',
        },
      };
    }

    const drugName = (ai.drugName && ai.drugName !== '-' ? ai.drugName : '').trim();
    const combinedText = `${drugName} ${finalTranscript}`.trim();
    const hadInfo = detectHadInfo(combinedText) as {
      isHad?: boolean;
      hadDrug?: string;
      genericName?: string;
      hadCategory?: string;
      categoryName?: string;
      alertMessage?: string;
    };
    const lasaInfo = detectLasaInfo(combinedText) as {
      isLasa?: boolean;
      lasaType?: string;
      lasaPairKey?: string;
      prescribedDrug?: string;
      dispensedDrug?: string;
      riskLevel?: string;
    };

    const parsed: ParsedMedicationError = {
      rawTranscript: finalTranscript,
      normalizedTranscript: finalTranscript,
      mode: input.mode,
      parserVersion: `Gemini-${cfg.model}`,
      catBEligible: true,
      patientReached: 'No',
      process: ai.process || 'Pre-dispensing',
      processStage: ai.processStage || (ai.process === 'Prescribing' ? 'PS01' : ai.process === 'Transcribing' ? 'PS02' : 'PS04'),
      legacyCode: ai.legacyCode || 'B29',
      errorType: ai.errorType || 'Medication Error',
      detectedStage: ai.detectedStage || 'DS04',
      confidence: ai.confidence || 'High',
      requiresClarification: false,
      extractedEntities: {
        drugs: drugName ? [drugName] : [],
        actual: ai.actualValue && ai.actualValue !== '-' ? ai.actualValue : '',
        expected: ai.expectedValue && ai.expectedValue !== '-' ? ai.expectedValue : '',
      },
      drugName,
      actual: ai.actualValue && ai.actualValue !== '-' ? ai.actualValue : '',
      expected: ai.expectedValue && ai.expectedValue !== '-' ? ai.expectedValue : '',
      isHad: Boolean(hadInfo?.isHad),
      hadDrug: hadInfo?.hadDrug || hadInfo?.genericName || '',
      hadCategory: hadInfo?.hadCategory || hadInfo?.categoryName || '',
      hadDetails: hadInfo?.isHad ? { ...hadInfo, isHad: true } : null,
      isLasa: Boolean(lasaInfo?.isLasa),
      lasaType: lasaInfo?.lasaType || '',
      lasaPairKey: lasaInfo?.lasaPairKey || '',
      lasaPrescribed: lasaInfo?.prescribedDrug || '',
      lasaDispensed: lasaInfo?.dispensedDrug || '',
      lasaDetails: lasaInfo?.isLasa ? { ...lasaInfo, isLasa: true } : null,
      notes: ai.notes || '',
      source: input.audioBase64 ? 'gemini-audio' : 'gemini',
    };

    return { success: true, parsed };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function testGeminiConnectionServer(
  env: Env,
  apiKeyOverride?: string,
  modelOverride?: string,
): Promise<{ success: boolean; message?: string; error?: string }> {
  const cfg = await resolveGeminiConfig(env);
  const apiKey = (apiKeyOverride || '').trim() || cfg.apiKey;
  const model = (modelOverride || '').trim() || cfg.model;

  if (!apiKey) {
    return { success: false, error: 'กรุณาระบุ Gemini API Key ก่อนทดสอบ' };
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
        generationConfig: { maxOutputTokens: 10 },
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${txt.slice(0, 160)}` };
    }
    return { success: true, message: `เชื่อมต่อ Gemini (${model}) สำเร็จ!` };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}
