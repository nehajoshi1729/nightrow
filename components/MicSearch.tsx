"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: { isFinal: boolean; 0: { transcript: string } }[] }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecognizer(): SpeechRec | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

const PHRASES = [
  "cozy", "funny", "thriller", "comedy", "nineties", "science fiction", "animation",
];

export function MicSearch({
  value,
  onTranscript,
}: {
  value: string;
  onTranscript: (q: string, isFinal: boolean) => void;
}) {
  const [listening, setListening] = useState(false);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    ctxRef.current?.close().catch(() => undefined);
    ctxRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setLevel(0);
    setListening(false);
  }

  useEffect(() => () => stopTracks(), []);

  async function toggle() {
    setError(null);
    if (listening) {
      recRef.current?.stop();
      stopTracks();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      });
      streamRef.current = stream;
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const n of data) {
          const v = (n - 128) / 128;
          sum += v * v;
        }
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      const rec = getRecognizer();
      if (!rec) {
        setError("Speech is not available here. Type instead.");
        setListening(true);
        return;
      }
      rec.lang = "en-US";
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (ev) => {
        const last = ev.results[ev.results.length - 1];
        const text = last?.[0]?.transcript ?? "";
        const isFinal = Boolean(last?.isFinal);
        if (text) onTranscript(text, isFinal);
        if (isFinal) {
          rec.stop();
          stopTracks();
        }
      };
      rec.onerror = (ev) => {
        if (ev.error !== "aborted") setError(ev.error === "not-allowed" ? "Mic blocked. Type instead." : ev.error);
        stopTracks();
      };
      rec.onend = () => stopTracks();
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setError("Mic blocked. Type instead.");
      stopTracks();
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => void toggle()}
        aria-pressed={listening}
        aria-label={listening ? "Stop listening" : "Search by voice"}
        className={`relative flex h-9 w-9 items-center justify-center rounded-full border ${
          listening ? "border-amber-200 bg-amber-200/20" : "border-white/20 hover:bg-white/10"
        }`}
      >
        <span
          className="absolute inset-1 rounded-full bg-amber-200/30"
          style={{ transform: `scale(${0.4 + level * 0.8})`, opacity: listening ? 1 : 0 }}
        />
        <span className="relative text-sm">{listening ? "■" : "●"}</span>
      </button>
      {error ? <span className="max-w-[12rem] truncate text-xs text-red-300">{error}</span> : null}
      <span className="sr-only">{value}</span>
      <span className="hidden">{PHRASES.join(" ")}</span>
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
