"use client";

type Pending = { resolve: (text: string) => void; reject: (err: Error) => void };

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, Pending>();
let progress: ((msg: string) => void) | null = null;

export function setWhisperProgress(cb: ((msg: string) => void) | null) {
  progress = cb;
}

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker("/whisper-worker.js", { type: "module" });
  worker.onmessage = (ev: MessageEvent) => {
    const d = ev.data as {
      type?: string;
      id?: number;
      text?: string;
      message?: string;
      status?: string;
      progress?: number;
    };
    if ((d.type === "progress" || d.status === "progress" || d.status === "progress_total") && typeof d.progress === "number") {
      progress?.(`Downloading voice model… ${Math.round(d.progress)}%`);
    }
    if (d.type === "result" && typeof d.id === "number") {
      pending.get(d.id)?.resolve(d.text ?? "");
      pending.delete(d.id);
    }
    if (d.type === "error" && typeof d.id === "number") {
      pending.get(d.id)?.reject(new Error(d.message || "Voice engine failed"));
      pending.delete(d.id);
    }
  };
  worker.onerror = (e) => {
    const err = new Error(e.message || "Voice worker failed");
    for (const p of pending.values()) p.reject(err);
    pending.clear();
  };
  return worker;
}

export function preloadWhisper() {
  getWorker().postMessage({ type: "load" });
}

export function transcribeMic(audio: Float32Array): Promise<string> {
  if (audio.length < 16000 * 0.2) return Promise.resolve("");
  const id = ++nextId;
  const copy = new Float32Array(audio);
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ type: "transcribe", id, audio: copy }, [copy.buffer]);
  });
}
