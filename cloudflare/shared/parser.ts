import {
  PARSER_VERSION,
  normalizeTranscript,
  checkCatBSafetyGate,
  parseMedicationError as rawParseMedicationError,
  detectLasaInfo,
  HOSPITAL_LASA_PAIRS,
  detectHadInfo,
  HOSPITAL_HAD_LIST,
  DETECTED_STAGES,
} from './parser-engine.js';
import type { ParsedMedicationError, WorkMode } from './types';

export {
  PARSER_VERSION,
  normalizeTranscript,
  checkCatBSafetyGate,
  detectLasaInfo,
  HOSPITAL_LASA_PAIRS,
  detectHadInfo,
  HOSPITAL_HAD_LIST,
  DETECTED_STAGES,
};

export function parseMedicationError(transcript: string, mode: WorkMode = 'OPD'): ParsedMedicationError {
  const result = rawParseMedicationError(transcript, mode) as ParsedMedicationError;
  return {
    ...result,
    source: 'rule',
  };
}
