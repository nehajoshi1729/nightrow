const TARGET_RATE = 16000;

export function rms(frame: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
  return Math.sqrt(sum / Math.max(1, frame.length));
}

export function concatFloat32(chunks: Float32Array[]): Float32Array {
  let n = 0;
  for (const c of chunks) n += c.length;
  const out = new Float32Array(n);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

export async function to16kMono(input: Float32Array, sampleRate: number): Promise<Float32Array> {
  if (sampleRate === TARGET_RATE) return input;
  const length = Math.max(1, Math.ceil(input.length * (TARGET_RATE / sampleRate)));
  const ctx = new OfflineAudioContext(1, length, TARGET_RATE);
  const buf = ctx.createBuffer(1, Math.max(1, input.length), sampleRate);
  buf.copyToChannel(new Float32Array(input), 0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  src.start();
  const rendered = await ctx.startRendering();
  return rendered.getChannelData(0);
}

/** Drop Whisper-tiny silence hallucinations so they never become a search. */
export function cleanTranscript(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length < 2) return "";
  if (
    /^(thank you\.?|thanks for watching\.?|thank you for watching\.?|thanks\.?|you\.?|the end\.?|bye\.?|subtitle[s]? by .*|\(.*\))$/i.test(
      t,
    )
  ) {
    return "";
  }
  return t;
}
