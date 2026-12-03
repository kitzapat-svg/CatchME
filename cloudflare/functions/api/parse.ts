import { errorResponse, jsonResponse, parseJsonBody, type Env } from './_lib/http';
import { parseWithGeminiServer } from './_lib/gemini';
import { parseMedicationError } from '../../shared/parser';
import type { WorkMode } from '../../shared/types';

interface ParseRequestBody {
  transcript?: string;
  audioBase64?: string;
  mimeType?: string;
  mode?: WorkMode;
  useAi?: boolean;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = await parseJsonBody<ParseRequestBody>(request);
    const mode: WorkMode = String(body.mode || 'OPD').toUpperCase() === 'IPD' ? 'IPD' : 'OPD';

    // 1. Audio upload -> Gemini AI transcription & clinical parsing (server-side)
    if (body.audioBase64 && body.mimeType) {
      const aiRes = await parseWithGeminiServer(env, {
        audioBase64: body.audioBase64,
        mimeType: body.mimeType,
        mode,
      });
      return jsonResponse(aiRes, aiRes.success ? 200 : 400);
    }

    const transcript = String(body.transcript || '').trim();
    if (!transcript) {
      return errorResponse('กรุณาระบุข้อความหรือพูดรายงานก่อนวิเคราะห์', 400);
    }

    // 2. Explicit AI parsing request
    if (body.useAi) {
      const aiRes = await parseWithGeminiServer(env, { transcript, mode });
      if (aiRes.success) {
        return jsonResponse(aiRes);
      }
      // Fallback to rule-based parser if AI fails or key not configured
      const fallback = parseMedicationError(transcript, mode);
      return jsonResponse({
        success: true,
        parsed: fallback,
        aiFallbackWarning: aiRes.error,
      });
    }

    // 3. Deterministic Rule-Based Parser (fast, offline-capable, 100% regression compliant)
    const parsed = parseMedicationError(transcript, mode);
    return jsonResponse({ success: true, parsed });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : String(err), 500);
  }
};
