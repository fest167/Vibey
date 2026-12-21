import { MPEGDecoder } from 'mpg123-decoder';

export interface NormalizedPcmAudio {
  pcmBuffer: Buffer;
  sampleRate: number;
  channels: 1;
  bitsPerSample: 16;
}

let sharedMp3Decoder: MPEGDecoder | null = null;
let mp3DecoderReadyPromise: Promise<MPEGDecoder> | null = null;

async function getMp3Decoder(): Promise<MPEGDecoder> {
  if (sharedMp3Decoder) {
    return sharedMp3Decoder;
  }
  if (!mp3DecoderReadyPromise) {
    mp3DecoderReadyPromise = (async () => {
      const decoder = new MPEGDecoder();
      await decoder.ready;
      sharedMp3Decoder = decoder;
      return decoder;
    })();
  }
  return mp3DecoderReadyPromise;
}

/**
 * Wraps raw 16-bit PCM bytes in a standard 44-byte RIFF/WAVE header in memory
 * so existing STT providers (ElevenLabs, Gemini, OpenAI) receive a valid WAV buffer.
 */
export function wrapPcmAsWavBuffer(
  pcmBuffer: Buffer,
  sampleRate = 16000,
  channels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const header = Buffer.allocUnsafe(44);

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function downmixInt16ToMono(
  rawData: Buffer,
  channels: number,
  bitsPerSample: number
): Buffer {
  if (bitsPerSample !== 16) {
    throw new Error(`Unsupported WAV bit depth: ${bitsPerSample}. Expected 16-bit PCM.`);
  }
  if (channels <= 1) {
    return Buffer.from(rawData);
  }
  const frameSize = channels * 2;
  const frameCount = Math.floor(rawData.length / frameSize);
  const mono = Buffer.allocUnsafe(frameCount * 2);
  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    const base = i * frameSize;
    for (let ch = 0; ch < channels; ch++) {
      sum += rawData.readInt16LE(base + ch * 2);
    }
    const avg = Math.max(-32768, Math.min(32767, Math.round(sum / channels)));
    mono.writeInt16LE(avg, i * 2);
  }
  return mono;
}

function parseWavToMonoPcm(wavBuffer: Buffer): NormalizedPcmAudio {
  if (
    wavBuffer.length < 44 ||
    wavBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
    wavBuffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    throw new Error('Invalid WAV header from TTS provider.');
  }

  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let audioFormat = 1;
  let dataStart = -1;
  let dataLength = 0;

  let offset = 12;
  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
    const chunkSize = wavBuffer.readUInt32LE(offset + 4);
    const bodyStart = offset + 8;

    if (chunkId === 'fmt ' && bodyStart + 16 <= wavBuffer.length) {
      audioFormat = wavBuffer.readUInt16LE(bodyStart);
      channels = wavBuffer.readUInt16LE(bodyStart + 2);
      sampleRate = wavBuffer.readUInt32LE(bodyStart + 4);
      bitsPerSample = wavBuffer.readUInt16LE(bodyStart + 14);
    } else if (chunkId === 'data') {
      dataStart = bodyStart;
      dataLength = Math.min(chunkSize, wavBuffer.length - bodyStart);
      break;
    }

    offset = bodyStart + chunkSize + (chunkSize % 2);
  }

  if (audioFormat !== 1) {
    throw new Error(`Unsupported WAV audio format (${audioFormat}); expected uncompressed PCM.`);
  }
  if (dataStart < 0 || dataLength <= 0) {
    throw new Error('WAV response contains no PCM data chunk.');
  }

  const rawData = wavBuffer.subarray(dataStart, dataStart + dataLength);
  const pcmBuffer = downmixInt16ToMono(rawData, channels, bitsPerSample);

  return {
    pcmBuffer,
    sampleRate,
    channels: 1,
    bitsPerSample: 16,
  };
}

async function decodeMp3ToMonoPcm(mp3Buffer: Buffer): Promise<NormalizedPcmAudio> {
  const decoder = await getMp3Decoder();
  const decoded = decoder.decode(new Uint8Array(mp3Buffer));
  try {
    const { channelData, samplesDecoded, sampleRate } = decoded;
    if (!channelData || channelData.length === 0 || samplesDecoded <= 0) {
      throw new Error('MP3 decoder produced 0 audio samples.');
    }

    const numChannels = channelData.length;
    const pcmBuffer = Buffer.allocUnsafe(samplesDecoded * 2);

    for (let i = 0; i < samplesDecoded; i++) {
      let sum = 0;
      for (let ch = 0; ch < numChannels; ch++) {
        sum += channelData[ch][i];
      }
      const monoFloat = sum / numChannels;
      const clamped = Math.max(-1, Math.min(1, monoFloat));
      const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
      pcmBuffer.writeInt16LE(int16, i * 2);
    }

    return {
      pcmBuffer,
      sampleRate: sampleRate || 24000,
      channels: 1,
      bitsPerSample: 16,
    };
  } finally {
    await decoder.reset().catch(() => {});
  }
}

/**
 * Normalizes TTS output (MP3 or WAV) into 16-bit mono PCM with explicit sample-rate metadata
 * suitable for direct I2S playback on ESP32 + MAX98357A.
 */
export async function normalizeTtsAudioToPcm(
  audioBase64: string,
  mimeType: string
): Promise<NormalizedPcmAudio> {
  const rawBuffer = Buffer.from(audioBase64, 'base64');
  if (rawBuffer.length === 0) {
    throw new Error('TTS returned empty audio buffer.');
  }

  const lowerMime = (mimeType || '').toLowerCase();
  const looksLikeWav =
    lowerMime.includes('wav') ||
    (rawBuffer.length >= 12 &&
      rawBuffer.toString('ascii', 0, 4) === 'RIFF' &&
      rawBuffer.toString('ascii', 8, 12) === 'WAVE');

  if (looksLikeWav) {
    return parseWavToMonoPcm(rawBuffer);
  }

  return decodeMp3ToMonoPcm(rawBuffer);
}

/**
 * Resamples 16-bit mono PCM from `fromRate` to `toRate` using linear interpolation
 * so hardware devices locked to 44100 Hz I2S never need to re-initialize their clock.
 */
export function resampleMonoPcm(
  pcmBuffer: Buffer,
  fromRate: number,
  toRate: number
): Buffer {
  if (fromRate === toRate || fromRate <= 0 || toRate <= 0 || pcmBuffer.length < 4) {
    return pcmBuffer;
  }
  const srcSamples = Math.floor(pcmBuffer.length / 2);
  const dstSamples = Math.max(1, Math.round((srcSamples * toRate) / fromRate));
  const out = Buffer.allocUnsafe(dstSamples * 2);
  const ratio = (srcSamples - 1) / Math.max(1, dstSamples - 1);

  for (let i = 0; i < dstSamples; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = pcmBuffer.readInt16LE(idx * 2);
    const s1 = idx + 1 < srcSamples ? pcmBuffer.readInt16LE((idx + 1) * 2) : s0;
    const val = Math.max(-32768, Math.min(32767, Math.round(s0 + (s1 - s0) * frac)));
    out.writeInt16LE(val, i * 2);
  }
  return out;
}

/**
 * Removes DC offset, boosts quiet TTS speech to a loud, clear target RMS (~7200 / -13 dBFS),
 * and applies a smooth soft-limiter knee so MAX98357A plays at maximum volume without clipping.
 */
export function boostPcmLoudness(pcmBuffer: Buffer): Buffer {
  const sampleCount = Math.floor(pcmBuffer.length / 2);
  if (sampleCount < 16) return pcmBuffer;

  let mean = 0;
  for (let i = 0; i < sampleCount; i++) {
    mean += pcmBuffer.readInt16LE(i * 2);
  }
  mean /= sampleCount;

  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < sampleCount; i++) {
    const s = pcmBuffer.readInt16LE(i * 2) - mean;
    const abs = Math.abs(s);
    if (abs > peak) peak = abs;
    sumSq += s * s;
  }

  const rms = Math.sqrt(sumSq / sampleCount);
  // Leave near-silent buffers alone so noise isn't amplified
  if (rms < 80 || peak < 300) return pcmBuffer;

  const targetRms = 7600;
  const maxGain = 4.5;
  const gain = Math.min(maxGain, Math.max(1.0, targetRms / rms));

  const out = Buffer.allocUnsafe(sampleCount * 2);
  const fullScale = 32767;
  const knee = 0.72 * fullScale;
  const headroom = fullScale - knee;

  for (let i = 0; i < sampleCount; i++) {
    const x = (pcmBuffer.readInt16LE(i * 2) - mean) * gain;
    const absX = Math.abs(x);
    let y = x;
    if (absX > knee) {
      const sign = x < 0 ? -1 : 1;
      const excess = (absX - knee) / headroom;
      y = sign * (knee + headroom * Math.tanh(excess));
    }
    const clamped = Math.max(-32768, Math.min(32767, Math.round(y)));
    out.writeInt16LE(clamped, i * 2);
  }

  return out;
}

/**
 * Encodes 16-bit little-endian mono PCM into ITU-T G.711 u-law (8-bit, 1 byte/sample).
 * At 8000 Hz this is 8000 bytes/sec, fitting cleanly inside 115200 baud USB Serial
 * (11520 bytes/sec) with 44% headroom and zero byte-alignment glitches.
 */
export function encodePcm16ToUlaw(pcmBuffer: Buffer): Buffer {
  const sampleCount = Math.floor(pcmBuffer.length / 2);
  const out = Buffer.allocUnsafe(sampleCount);
  const BIAS = 0x84;
  const CLIP = 32635;

  for (let i = 0; i < sampleCount; i++) {
    const sample = pcmBuffer.readInt16LE(i * 2);
    const sign = (sample >> 8) & 0x80;
    let magnitude = sign ? -sample : sample;
    if (magnitude > CLIP) magnitude = CLIP;
    magnitude += BIAS;

    let exponent = 7;
    for (let expMask = 0x4000; (magnitude & expMask) === 0 && exponent > 0; exponent--) {
      expMask >>= 1;
    }
    const mantissa = (magnitude >> (exponent + 3)) & 0x0f;
    out[i] = ~(sign | (exponent << 4) | mantissa) & 0xff;
  }

  return out;
}
