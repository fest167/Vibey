import type { Language } from '../types';
import {
  cleanTextForSpeech,
  splitSpeechSegments,
  type SpeechLanguage,
  type SpeechSegment,
} from './speechSegments';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playSoftChime(type: 'giggle' | 'wake' | 'listen' | 'pop', isMuted: boolean) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const sequences: Record<typeof type, Array<{ freq: number; delay: number; dur: number }>> = {
    giggle: [
      { freq: 587.33, delay: 0, dur: 0.08 },
      { freq: 783.99, delay: 0.075, dur: 0.08 },
      { freq: 987.77, delay: 0.15, dur: 0.11 },
      { freq: 880, delay: 0.24, dur: 0.1 },
    ],
    wake: [
      { freq: 440, delay: 0, dur: 0.1 },
      { freq: 554.37, delay: 0.09, dur: 0.1 },
      { freq: 659.25, delay: 0.18, dur: 0.18 },
    ],
    listen: [
      { freq: 523.25, delay: 0, dur: 0.07 },
      { freq: 659.25, delay: 0.06, dur: 0.09 },
    ],
    pop: [{ freq: 640, delay: 0, dur: 0.07 }],
  };

  for (const note of sequences[type]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note.freq, now + note.delay);
    gain.gain.setValueAtTime(0.001, now + note.delay);
    gain.gain.exponentialRampToValueAtTime(0.08, now + note.delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + note.delay + note.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + note.delay);
    osc.stop(now + note.delay + note.dur + 0.02);
  }
}

export function playAmbientNasheedOrBirds(isMuted: boolean): () => void {
  if (isMuted) return () => {};
  const ctx = getAudioContext();
  if (!ctx) return () => {};

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
  masterGain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 1.2);
  masterGain.connect(ctx.destination);

  // Gentle pentatonic Nasheed pad frequencies (C4, G4, A4, C5, D5)
  const padFreqs = [261.63, 392.00, 440.00, 523.25, 587.33];
  const oscillators: OscillatorNode[] = [];

  for (const freq of padFreqs) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.015, ctx.currentTime);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
    oscillators.push(osc);
  }

  // Periodic serene bird chirps
  let chirpTimer: number | null = null;
  const scheduleChirp = () => {
    const delayMs = 1200 + Math.random() * 2400;
    chirpTimer = window.setTimeout(() => {
      if (ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const chirpOsc = ctx.createOscillator();
      const chirpGain = ctx.createGain();
      chirpOsc.type = 'triangle';
      chirpOsc.frequency.setValueAtTime(2200 + Math.random() * 800, now);
      chirpOsc.frequency.exponentialRampToValueAtTime(3200 + Math.random() * 1000, now + 0.08);
      chirpGain.gain.setValueAtTime(0.001, now);
      chirpGain.gain.linearRampToValueAtTime(0.012, now + 0.02);
      chirpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      chirpOsc.connect(chirpGain);
      chirpGain.connect(masterGain);
      chirpOsc.start(now);
      chirpOsc.stop(now + 0.18);
      scheduleChirp();
    }, delayMs);
  };
  scheduleChirp();

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    if (chirpTimer !== null) {
      window.clearTimeout(chirpTimer);
    }
    try {
      masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
      setTimeout(() => {
        for (const osc of oscillators) {
          try {
            osc.stop();
          } catch {
            // ignore
          }
        }
      }, 900);
    } catch {
      // ignore
    }
  };
}

export function isAudioRecordingSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof MediaRecorder !== 'undefined';
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
  );
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function findVoiceForLanguage(lang: SpeechLanguage): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  if (lang === 'ar') {
    return (
      voices.find((v) => v.lang.toLowerCase() === 'ar-sa') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('ar')) ||
      null
    );
  }

  if (lang === 'ml') {
    return (
      voices.find((v) => v.lang.toLowerCase() === 'ml-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('ml')) ||
      null
    );
  }

  // Prefer warm friendly English voices
  const preferredNames = ['google us english', 'samantha', 'karen', 'victoria', 'zira', 'aria', 'jenny'];
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  for (const name of preferredNames) {
    const match = enVoices.find((v) => v.name.toLowerCase().includes(name));
    if (match) return match;
  }
  return enVoices[0] || voices[0] || null;
}

export function cancelSpeech() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeakOptions {
  text: string;
  lang: Language;
  isMuted: boolean;
  audioUrl?: string;
  onStart?: () => void;
  onBoundary?: () => void;
  onEnd?: () => void;
  onMissingMlVoice?: () => void;
}

export function speakVibeyText({
  text,
  lang,
  isMuted,
  audioUrl,
  onStart,
  onBoundary,
  onEnd,
  onMissingMlVoice,
}: SpeakOptions): () => void {
  cancelSpeech();

  if (isMuted || !text.trim()) {
    onEnd?.();
    return () => {};
  }

  const cleanText = cleanTextForSpeech(text);
  const segments = splitSpeechSegments(text, lang);
  if (!cleanText || segments.length === 0) {
    onEnd?.();
    return () => {};
  }

  let cancelled = false;
  let activeAudio: HTMLAudioElement | null = null;
  let activeObjectUrl: string | null = null;
  let cadenceTimer: number | null = null;
  let safetyTimer: number | null = null;

  const revokeObjectUrl = () => {
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = null;
    }
  };

  const cleanupTimers = () => {
    if (cadenceTimer !== null) {
      window.clearInterval(cadenceTimer);
      cadenceTimer = null;
    }
    if (safetyTimer !== null) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  };

  const cleanupAudio = () => {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
    revokeObjectUrl();
  };

  const speakWithBrowserFallback = (startIdx = 0) => {
    if (cancelled) return;
    if (!isSpeechSynthesisSupported()) {
      if (!cancelled) onEnd?.();
      return;
    }

    const fallbackSegments: SpeechSegment[] = segments.slice(startIdx);
    if (fallbackSegments.length === 0) {
      if (!cancelled) onEnd?.();
      return;
    }

    const firstVoice = findVoiceForLanguage(fallbackSegments[0].lang);
    if (fallbackSegments[0].lang === 'ml' && !firstVoice && fallbackSegments.length === 1) {
      if (!cancelled) onMissingMlVoice?.();
      playSoftChime('pop', isMuted);
      if (!cancelled) onStart?.();
      safetyTimer = window.setTimeout(() => {
        if (!cancelled) onEnd?.();
      }, Math.min(3400, Math.max(1500, cleanText.length * 36)));
      return;
    }

    const speakNextSegment = (segPos: number) => {
      if (cancelled) return;
      if (segPos >= fallbackSegments.length) {
        cleanupTimers();
        onEnd?.();
        return;
      }

      const seg = fallbackSegments[segPos];
      const segVoice = findVoiceForLanguage(seg.lang);
      if (seg.lang === 'ml' && !segVoice) {
        onMissingMlVoice?.();
        speakNextSegment(segPos + 1);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(seg.text);
      utterance.lang = seg.lang === 'ar' ? 'ar-SA' : seg.lang === 'ml' ? 'ml-IN' : 'en-US';
      if (segVoice) {
        utterance.voice = segVoice;
      }
      utterance.pitch = seg.lang === 'ar' ? 1.15 : seg.lang === 'ml' ? 1.4 : 1.5;
      utterance.rate = seg.lang === 'ar' ? 0.94 : seg.lang === 'ml' ? 1.02 : 1.06;

      let advanced = false;
      const doneOne = () => {
        if (advanced) return;
        advanced = true;
        cleanupTimers();
        speakNextSegment(segPos + 1);
      };

      utterance.onstart = () => {
        if (cancelled) return;
        if (segPos === 0 && startIdx === 0) onStart?.();
        cadenceTimer = window.setInterval(() => {
          if (!cancelled) onBoundary?.();
        }, 240);
      };

      utterance.onboundary = () => {
        if (!cancelled) onBoundary?.();
      };

      utterance.onend = doneOne;
      utterance.onerror = doneOne;

      const maxDurationMs = Math.max(4000, seg.text.length * 130 + 3000);
      safetyTimer = window.setTimeout(doneOne, maxDurationMs);
      window.speechSynthesis.speak(utterance);
    };

    speakNextSegment(0);
  };

  const activeAborts = new Set<AbortController>();
  const pendingObjectUrls = new Set<string>();

  const fetchChunkAudio = async (
    segment: SpeechSegment
  ): Promise<{ url: string; cutePitchRate?: number }> => {
    const controller = new AbortController();
    activeAborts.add(controller);
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: segment.text, language: segment.lang }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('TTS unavailable');
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        cutePitchRate?: number;
      };
      if (!data.audioBase64 || cancelled) throw new Error('Empty audio');

      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/mpeg' });
      const url = URL.createObjectURL(blob);
      if (cancelled) {
        URL.revokeObjectURL(url);
        throw new Error('Cancelled');
      }
      pendingObjectUrls.add(url);
      return { url, cutePitchRate: data.cutePitchRate };
    } finally {
      window.clearTimeout(timeoutId);
      activeAborts.delete(controller);
    }
  };

  const speakViaApiTts = () => {
    if (cancelled) return;
    if (segments.length === 0) {
      onEnd?.();
      return;
    }

    onStart?.();

    const chunkPromises = new Map<number, Promise<{ url: string; cutePitchRate?: number }>>();
    const ensureChunk = (
      idx: number
    ): Promise<{ url: string; cutePitchRate?: number }> | null => {
      if (idx >= segments.length || cancelled) return null;
      let existing = chunkPromises.get(idx);
      if (!existing) {
        existing = fetchChunkAudio(segments[idx]);
        chunkPromises.set(idx, existing);
      }
      return existing;
    };

    const playChunkAt = async (idx: number): Promise<void> => {
      if (cancelled) return;
      if (idx >= segments.length) {
        cleanupTimers();
        onEnd?.();
        return;
      }

      let chunkAudio: { url: string; cutePitchRate?: number };
      try {
        const promise = ensureChunk(idx);
        if (!promise) return;
        chunkAudio = await promise;
      } catch {
        if (cancelled) return;
        if (idx === 0) {
          cleanupTimers();
          revokeObjectUrl();
          speakWithBrowserFallback(0);
        } else {
          void playChunkAt(idx + 1);
        }
        return;
      }

      const { url: objectUrl, cutePitchRate } = chunkAudio;

      if (cancelled) {
        URL.revokeObjectURL(objectUrl);
        pendingObjectUrls.delete(objectUrl);
        return;
      }

      // Pre-fetch next segment in parallel while current segment plays
      if (idx + 1 < segments.length) {
        void ensureChunk(idx + 1)?.catch(() => {});
      }

      pendingObjectUrls.delete(objectUrl);
      activeObjectUrl = objectUrl;
      const audio = new Audio(objectUrl);
      if (cutePitchRate && cutePitchRate > 1) {
        audio.preservesPitch = false;
        (audio as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = false;
        audio.playbackRate = cutePitchRate;
      }
      activeAudio = audio;

      if (cadenceTimer === null) {
        cadenceTimer = window.setInterval(() => {
          if (!cancelled) onBoundary?.();
        }, 190);
      }

      let advanced = false;
      const advance = () => {
        if (advanced) return;
        advanced = true;
        revokeObjectUrl();
        if (cancelled) return;
        if (idx + 1 < segments.length) {
          void playChunkAt(idx + 1);
        } else {
          cleanupTimers();
          onEnd?.();
        }
      };

      audio.onended = advance;
      audio.onerror = () => {
        revokeObjectUrl();
        if (idx === 0 && !cancelled) {
          cleanupTimers();
          speakWithBrowserFallback(0);
        } else {
          advance();
        }
      };

      try {
        await audio.play();
      } catch {
        if (idx === 0 && !cancelled) {
          cleanupTimers();
          revokeObjectUrl();
          speakWithBrowserFallback(0);
        } else {
          advance();
        }
      }
    };

    void playChunkAt(0);
  };

  // If a direct audio recording exists, play it first and fall back to /api/tts if missing/unplayable
  if (audioUrl) {
    onStart?.();
    const audio = new Audio(audioUrl);
    activeAudio = audio;
    cadenceTimer = window.setInterval(() => {
      if (!cancelled) onBoundary?.();
    }, 180);

    let fallbackTriggered = false;
    const triggerFallback = () => {
      if (fallbackTriggered || cancelled) return;
      fallbackTriggered = true;
      cleanupTimers();
      cleanupAudio();
      speakViaApiTts();
    };

    audio.onended = () => {
      cleanupTimers();
      if (!cancelled) onEnd?.();
    };
    audio.onerror = triggerFallback;
    audio.play().catch(triggerFallback);
  } else {
    speakViaApiTts();
  }

  return () => {
    cancelled = true;
    for (const ctrl of activeAborts) {
      ctrl.abort();
    }
    activeAborts.clear();
    for (const url of pendingObjectUrls) {
      URL.revokeObjectURL(url);
    }
    pendingObjectUrls.clear();
    cleanupAudio();
    cleanupTimers();
    cancelSpeech();
  };
}
