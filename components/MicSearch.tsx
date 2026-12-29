"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cleanTranscript, concatFloat32, rms, to16kMono } from "@/lib/mic-audio";

const SPEECH = 0.015;
const HANG = 0.008;
const SILENCE_MS = 1200;
const MAX_MS = 12000;
const MIN_MS = 400;

type Phase = "idle" | "listening" | "working";

type Capture = { stop: () => void; abort: () => void };

export function MicSearch({
  value,
  onTranscript,
}: {
  value: string;
  onTranscript: (q: string, isFinal: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const capture = useRef<Capture | null>(null);
  const submitted = useRef(false);

  function release() {
    capture.current?.abort();
    capture.current = null;
  }

  useEffect(() => () => release(), []);

  function warmModel() {
    void import("@/lib/whisper").then((m) => m.preloadWhisper());
  }

  async function transcribe(pcm: Float32Array, sampleRate: number, heard: boolean) {
    if (submitted.current) return;
    submitted.current = true;
    capture.current = null;
    if (!heard || pcm.length < sampleRate * 0.2) {
      setPhase("idle");
      setStatus(null);
      setError("Didn't catch that. Click ● and speak after Listening…");
      return;
    }

    setPhase("working");
    setStatus("Turning speech into text…");
    try {
      const { transcribeMic, setWhisperProgress } = await import("@/lib/whisper");
      setWhisperProgress((msg) => setStatus(msg));
      const audio = await to16kMono(pcm, sampleRate);
      await new Promise((r) => setTimeout(r, 30));
      const text = cleanTranscript(await transcribeMic(audio));
      setWhisperProgress(null);
      setPhase("idle");
      setStatus(null);
      if (!text) {
        setError("Didn't catch that. Click ● and speak a bit louder.");
        return;
      }
      onTranscript(text, true);
    } catch (e) {
      setPhase("idle");
      setStatus(null);
      const msg = e instanceof Error ? e.message : "";
      if (/not allowed|permission|NotAllowed/i.test(msg)) {
        setError("Mic blocked. Allow it in the address-bar icon, then click ● again.");
      } else {
        setError("Voice engine failed. Check the network (first use downloads a small model), then click ● again.");
      }
    }
  }

  async function toggle() {
    setError(null);
    if (phase === "working") return;
    if (phase === "listening") {
      capture.current?.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Voice needs Chrome, Edge, Firefox, or Safari. Type instead.");
      return;
    }

    submitted.current = false;
    setPhase("listening");
    setStatus("Listening… speak now");
    warmModel();

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      });
    } catch (e) {
      setPhase("idle");
      setStatus(null);
      const name = e instanceof DOMException ? e.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setError("Mic blocked. Allow it in the address-bar icon, then click ● again.");
      } else if (name === "NotFoundError") {
        setError("No microphone found. Type instead.");
      } else {
        setError("Can't reach the mic. Quit Zoom/Meet, then try again.");
      }
      return;
    }

    const ctx = new AudioContext();
    await ctx.resume();
    const sampleRate = ctx.sampleRate;
    const source = ctx.createMediaStreamSource(stream);
    const processor = ctx.createScriptProcessor(4096, 1, 1);
    const mute = ctx.createGain();
    mute.gain.value = 0;
    const chunks: Float32Array[] = [];
    let heard = false;
    let lastSpeech = 0;
    const started = performance.now();
    let stopped = false;

    function shutdown(): Float32Array {
      if (stopped) return concatFloat32(chunks);
      stopped = true;
      try {
        processor.disconnect();
        source.disconnect();
        mute.disconnect();
      } catch {
        /* already disconnected */
      }
      void ctx.close();
      for (const t of stream.getTracks()) t.stop();
      return concatFloat32(chunks);
    }

    processor.onaudioprocess = (ev) => {
      if (stopped) return;
      const data = ev.inputBuffer.getChannelData(0);
      chunks.push(new Float32Array(data));
      const level = rms(data);
      const now = performance.now();
      if (level >= SPEECH) {
        heard = true;
        lastSpeech = now;
      } else if (heard && level >= HANG) {
        lastSpeech = now;
      }
      const elapsed = now - started;
      if ((heard && now - lastSpeech >= SILENCE_MS && elapsed >= MIN_MS) || elapsed >= MAX_MS) {
        void transcribe(shutdown(), sampleRate, heard);
      }
    };

    source.connect(processor);
    processor.connect(mute);
    mute.connect(ctx.destination);

    capture.current = {
      abort: () => {
        shutdown();
      },
      stop: () => {
        void transcribe(shutdown(), sampleRate, heard);
      },
    };
  }

  const listening = phase === "listening";
  const working = phase === "working";

  return (
    <div className="flex min-w-0 items-center gap-2">
      <button
        type="button"
        onClick={() => void toggle()}
        onMouseEnter={warmModel}
        disabled={working}
        aria-pressed={listening}
        aria-label={listening ? "Stop listening" : working ? "Transcribing" : "Search by voice"}
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
          listening || working ? "border-amber-200 bg-amber-200/20" : "border-white/20 hover:bg-white/10"
        } disabled:opacity-60`}
      >
        <span
          className={`absolute inset-1 rounded-full bg-amber-200/30 ${listening || working ? "animate-pulse" : "opacity-0"}`}
        />
        <span className="relative text-sm">{listening ? "■" : "●"}</span>
      </button>
      {listening ? <span className="shrink-0 text-xs text-amber-200">Listening… speak, then pause</span> : null}
      {working ? <span className="max-w-[18rem] shrink-0 text-xs text-amber-200">{status}</span> : null}
      {error ? <span className="max-w-[18rem] text-xs text-red-300">{error}</span> : null}
      <span className="sr-only">{value}</span>
    </div>
  );
}

export function SearchBar({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);

  function go(next = q) {
    const trimmed = next.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <form
      className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3 py-1"
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Title, or what it feels like…"
        className="min-w-0 flex-1 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
        name="q"
        autoComplete="off"
      />
      <MicSearch
        value={q}
        onTranscript={(text, isFinal) => {
          setQ(text);
          if (isFinal) go(text);
        }}
      />
    </form>
  );
}
