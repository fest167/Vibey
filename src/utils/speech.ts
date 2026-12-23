import type { Language } from '../types';
import {
  cleanTextForSpeech,
  splitScriptRunsForFallback,
  splitSpeechSegments,
  type SpeechLanguage,
  type SpeechSegment,
} from './speechSegments';

let sharedAudioCtx: AudioContext | null = null;
let sharedHtmlAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let htmlAudioUnlocked = false;

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function getSharedHtmlAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!sharedHtmlAudio) {
    sharedHtmlAudio = new Audio();
    sharedHtmlAudio.preload = 'auto';
  }
  return sharedHtmlAudio;
}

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

/** Unlocks both Web Audio and a reusable HTMLAudioElement on any user gesture so delayed async playback never triggers NotAllowedError. */
export function unlockAudioPlayback(): void {
  const ctx = getAudioContext();
  if (ctx) {
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      if (!audioUnlocked) {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        if (ctx.state === 'running') {
          audioUnlocked = true;
        }
      }
    } catch {
      // Ignore if browser blocks before first gesture
    }
  }

  const htmlAudio = getSharedHtmlAudio();
  if (htmlAudio && !htmlAudioUnlocked) {
    try {
      htmlAudio.src = SILENT_WAV_DATA_URI;
      const p = htmlAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          htmlAudioUnlocked = true;
          htmlAudio.pause();
        }).catch(() => {});
      }
    } catch {
      // Ignore if not yet inside a direct gesture
    }
  }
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

  // Prefer Indian-English / warm feminine English voices to match Malayalam & Arabic Vibey timbre
  const preferredNames = ['neerja', 'heera', 'raveena', 'google हिन्दी', 'samantha', 'google us english', 'aria', 'jenny', 'zira'];
  const enInVoices = voices.filter((v) => v.lang.toLowerCase() === 'en-in');
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  for (const name of preferredNames) {
    const match = enVoices.find((v) => v.name.toLowerCase().includes(name));
    if (match) return match;
  }
  return enInVoices[0] || enVoices[0] || voices[0] || null;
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
  unlockAudioPlayback();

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
  let activeSource: AudioBufferSourceNode | null = null;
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
    if (activeSource) {
      try {
        activeSource.onended = null;
        activeSource.stop();
        activeSource.disconnect();
      } catch {
        // ignore already-stopped source
      }
      activeSource = null;
    }
    if (activeAudio) {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      try {
        activeAudio.currentTime = 0;
      } catch {
        // ignore
      }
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

    const fallbackSegments: SpeechSegment[] = segments
      .slice(startIdx)
      .flatMap((seg) => splitScriptRunsForFallback(seg.text, seg.lang === 'ar' ? lang : seg.lang));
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
      utterance.pitch = 1.35;
      utterance.rate = seg.lang === 'ar' ? 0.94 : 1.02;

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

  type ChunkAudioData = {
    bytes: Uint8Array;
    mimeType: string;
    cutePitchRate?: number;
  };

  const clientAudioCache =
    (window as unknown as { __vibeyTtsCache?: Map<string, ChunkAudioData> }).__vibeyTtsCache ||
    (() => {
      const m = new Map<string, ChunkAudioData>();
      (window as unknown as { __vibeyTtsCache?: Map<string, ChunkAudioData> }).__vibeyTtsCache = m;
      return m;
    })();

  const fetchChunkAudioOnce = async (segment: SpeechSegment): Promise<ChunkAudioData> => {
    const cacheKey = `${segment.lang}|${segment.text}`;
    const cachedHit = clientAudioCache.get(cacheKey);
    if (cachedHit) {
      return {
        bytes: cachedHit.bytes.slice(),
        mimeType: cachedHit.mimeType,
        cutePitchRate: cachedHit.cutePitchRate,
      };
    }

    const controller = new AbortController();
    activeAborts.add(controller);
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('/api/tts?format=raw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: segment.text, language: segment.lang, format: 'raw' }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('TTS unavailable');
      if (cancelled) throw new Error('Cancelled');

      const contentType = res.headers.get('Content-Type') || 'audio/mpeg';
      const headerRate = Number(res.headers.get('X-Cute-Pitch-Rate'));
      const cutePitchRate =
        Number.isFinite(headerRate) && headerRate > 0 ? headerRate : 1.13;

      let bytes: Uint8Array;
      let mimeType = contentType;
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          cutePitchRate?: number;
        };
        if (!data.audioBase64) throw new Error('Empty audio');
        const binary = atob(data.audioBase64);
        bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        mimeType = data.mimeType || 'audio/mpeg';
      } else {
        const buf = await res.arrayBuffer();
        bytes = new Uint8Array(buf);
      }

      if (bytes.length === 0 || cancelled) throw new Error('Empty audio');

      if (clientAudioCache.size >= 40) {
        const oldest = clientAudioCache.keys().next().value;
        if (oldest !== undefined) clientAudioCache.delete(oldest);
      }
      clientAudioCache.set(cacheKey, { bytes: bytes.slice(), mimeType, cutePitchRate });

      return {
        bytes,
        mimeType,
        cutePitchRate,
      };
    } finally {
      window.clearTimeout(timeoutId);
      activeAborts.delete(controller);
    }
  };

  const fetchChunkAudio = async (segment: SpeechSegment): Promise<ChunkAudioData> => {
    try {
      return await fetchChunkAudioOnce(segment);
    } catch (err) {
      if (cancelled) throw err;
      await new Promise<void>((resolve) => window.setTimeout(resolve, 150));
      if (cancelled) throw err;
      try {
        return await fetchChunkAudioOnce(segment);
      } catch (err2) {
        if (cancelled) throw err2;
        await new Promise<void>((resolve) => window.setTimeout(resolve, 350));
        if (cancelled) throw err2;
        return await fetchChunkAudioOnce(segment);
      }
    }
  };

  const speakViaApiTts = () => {
    if (cancelled) return;
    if (segments.length === 0) {
      onEnd?.();
      return;
    }

    onStart?.();

    const chunkPromises = new Map<number, Promise<ChunkAudioData>>();
    const decodedPromises = new Map<number, Promise<AudioBuffer | null>>();

    const ensureChunk = (idx: number): Promise<ChunkAudioData> | null => {
      if (idx >= segments.length || cancelled) return null;
      let existing = chunkPromises.get(idx);
      if (!existing) {
        existing = fetchChunkAudio(segments[idx]);
        chunkPromises.set(idx, existing);
      }
      return existing;
    };

    const ensureDecoded = (idx: number, ctx: AudioContext | null): Promise<AudioBuffer | null> => {
      let cached = decodedPromises.get(idx);
      if (cached) return cached;
      cached = (async () => {
        if (!ctx) return null;
        try {
          const p = ensureChunk(idx);
          if (!p) return null;
          const chunk = await p;
          if (cancelled) return null;
          // decodeAudioData succeeds even before AudioContext is resumed
          return await ctx.decodeAudioData(chunk.bytes.slice().buffer);
        } catch {
          return null;
        }
      })();
      decodedPromises.set(idx, cached);
      return cached;
    };

    const playChunkAt = async (idx: number): Promise<void> => {
      if (cancelled) return;
      if (idx >= segments.length) {
        cleanupTimers();
        onEnd?.();
        return;
      }

      let chunkAudio: ChunkAudioData;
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

      if (cancelled) return;

      const ctx = getAudioContext();
      // Pre-fetch AND pre-decode next sentence in parallel while current sentence plays -> 0ms gap
      if (idx + 1 < segments.length) {
        void ensureDecoded(idx + 1, ctx).catch(() => {});
      }
      if (idx + 2 < segments.length) {
        void ensureChunk(idx + 2);
      }

      const { bytes, mimeType, cutePitchRate } = chunkAudio;

      if (cadenceTimer === null) {
        cadenceTimer = window.setInterval(() => {
          if (!cancelled) onBoundary?.();
        }, 190);
      }

      let advanced = false;
      const advance = () => {
        if (advanced) return;
        advanced = true;
        activeSource = null;
        revokeObjectUrl();
        if (cancelled) return;
        if (idx + 1 < segments.length) {
          void playChunkAt(idx + 1);
        } else {
          cleanupTimers();
          onEnd?.();
        }
      };

      // Prefer unlocked Web Audio API so iOS/mobile browsers play reliably after async fetch
      if (ctx) {
        try {
          const decoded = await ensureDecoded(idx, ctx);
          if (decoded && !cancelled) {
            if (ctx.state === 'suspended') {
              await Promise.race([
                ctx.resume().catch(() => {}),
                new Promise<void>((r) => window.setTimeout(r, 120)),
              ]);
            }
            if (ctx.state === 'running') {
              // Trim Edge TTS leading/trailing MP3 encoder silence when stitching multiple segments
              let playbackBuffer = decoded;
              const rawChan0 = decoded.getChannelData(0);
              if (segments.length > 1 && decoded.length > 1024) {
                const silenceThresh = 0.004;
                let firstActive = 0;
                while (firstActive < rawChan0.length && Math.abs(rawChan0[firstActive]) <= silenceThresh) {
                  firstActive++;
                }
                let lastActive = rawChan0.length - 1;
                while (lastActive > firstActive && Math.abs(rawChan0[lastActive]) <= silenceThresh) {
                  lastActive--;
                }
                const padSamples = Math.floor(decoded.sampleRate * 0.012);
                const startIdx = Math.max(0, firstActive - padSamples);
                const endIdx = Math.min(decoded.length, lastActive + padSamples + 1);
                const trimmedLen = endIdx - startIdx;
                if (trimmedLen > 512 && trimmedLen < decoded.length - 512) {
                  const trimmed = ctx.createBuffer(
                    decoded.numberOfChannels,
                    trimmedLen,
                    decoded.sampleRate
                  );
                  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
                    trimmed.copyToChannel(decoded.getChannelData(ch).subarray(startIdx, endIdx), ch);
                  }
                  playbackBuffer = trimmed;
                }
              }

              const source = ctx.createBufferSource();
              source.buffer = playbackBuffer;
              if (cutePitchRate && cutePitchRate > 1) {
                source.playbackRate.value = cutePitchRate;
              }
              // Normalize perceived volume across English, Malayalam & Arabic so every language sounds equally balanced
              const channelData = playbackBuffer.getChannelData(0);
              let sumSq = 0;
              let peak = 0;
              const step = Math.max(1, Math.floor(channelData.length / 8000));
              let count = 0;
              for (let i = 0; i < channelData.length; i += step) {
                const s = channelData[i];
                sumSq += s * s;
                const abs = Math.abs(s);
                if (abs > peak) peak = abs;
                count++;
              }
              const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
              const targetRms = 0.17;
              let normGain = rms > 0.01 ? targetRms / rms : 1;
              normGain = Math.min(2.6, Math.max(0.55, normGain));
              if (peak * normGain > 0.94 && peak > 0) {
                normGain = 0.94 / peak;
              }
              const gainNode = ctx.createGain();
              gainNode.gain.setValueAtTime(normGain, ctx.currentTime);
              source.connect(gainNode);
              gainNode.connect(ctx.destination);
              activeSource = source;
              source.onended = advance;
              source.start(0);
              return;
            }
          }
        } catch {
          // Fall back to pre-unlocked HTMLAudioElement below
        }
      }

      if (cancelled) return;

      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
      const objectUrl = URL.createObjectURL(blob);
      activeObjectUrl = objectUrl;
      const audio = getSharedHtmlAudio() || new Audio();
      audio.src = objectUrl;
      if (cutePitchRate && cutePitchRate > 1) {
        audio.preservesPitch = false;
        (audio as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = false;
        audio.playbackRate = cutePitchRate;
      } else {
        audio.playbackRate = 1.0;
      }
      activeAudio = audio;

      const handlePlaybackFailure = () => {
        revokeObjectUrl();
        // Do NOT replace genuine cute Vibey server audio with plain OS speechSynthesis on transient autoplay glitch;
        // advance smoothly instead (speakWithBrowserFallback only runs if /api/tts network request completely fails).
        advance();
      };

      audio.onended = advance;
      audio.onerror = handlePlaybackFailure;

      try {
        await audio.play();
      } catch {
        handlePlaybackFailure();
      }
    };

    for (let i = 0; i < Math.min(3, segments.length); i++) {
      void ensureChunk(i);
    }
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
    cleanupAudio();
    cleanupTimers();
    cancelSpeech();
  };
}
