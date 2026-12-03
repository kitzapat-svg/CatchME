// Native Web Speech API + MediaRecorder (Server-side Gemini Audio Fallback)
// Works reliably on Cloudflare Pages HTTPS without GAS iframe restrictions.

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function isWebSpeechSupported(): boolean {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function isMediaRecorderSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof MediaRecorder !== 'undefined';
}

export interface SpeechSession {
  stop: () => void;
}

export function startWebSpeechRecognition(callbacks: {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): SpeechSession | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = 'th-TH';
  recognition.continuous = false;
  recognition.interimResults = true;

  let finalTranscript = '';

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) {
        finalTranscript += text;
      } else {
        interim += text;
      }
    }
    const combined = (finalTranscript + interim).trim();
    if (combined) callbacks.onInterim(combined);
  };

  recognition.onerror = (event) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      callbacks.onError('เบราว์เซอร์ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน กรุณากดอนุญาตสิทธิ์ไมค์ที่แถบ URL');
    } else if (event.error === 'no-speech') {
      callbacks.onError('ไม่ได้ยินเสียงพูด กรุณาลองกดไมค์แล้วพูดอีกครั้ง');
    } else if (event.error !== 'aborted') {
      callbacks.onError(`เกิดข้อผิดพลาดจากระบบรับเสียง (${event.error})`);
    }
  };

  recognition.onend = () => {
    if (finalTranscript.trim()) {
      callbacks.onFinal(finalTranscript.trim());
    }
    callbacks.onEnd();
  };

  recognition.start();
  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
  };
}

export async function startAudioRecording(callbacks: {
  onRecorded: (base64: string, mimeType: string) => void;
  onError: (message: string) => void;
}): Promise<SpeechSession | null> {
  if (!isMediaRecorderSupported()) {
    callbacks.onError('อุปกรณ์นี้ไม่รองรับการอัดเสียง กรุณาพิมพ์ข้อความรายงานแทน');
    return null;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : 'audio/webm';

    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: mimeType });
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        if (base64) callbacks.onRecorded(base64, mimeType.split(';')[0]);
      };
      reader.readAsDataURL(blob);
    };

    recorder.start();
    return {
      stop: () => {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      },
    };
  } catch {
    callbacks.onError('ไม่สามารถเข้าถึงไมโครโฟนได้ กรุณาตรวจสอบสิทธิ์ไมโครโฟนในเบราว์เซอร์');
    return null;
  }
}
