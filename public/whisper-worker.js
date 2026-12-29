// Transformers.js 4.4.0 from jsdelivr so Next.js never bundles onnxruntime.
import { env, pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js";

env.allowLocalModels = false;
env.useBrowserCache = true;
if (env.backends?.onnx?.wasm) env.backends.onnx.wasm.numThreads = 1;

const MODEL = "onnx-community/whisper-tiny.en";

/** @type {null | ((audio: Float32Array, opts?: object) => Promise<{ text?: string }>)} */
let asr = null;

async function pickDevice() {
  if (!navigator.gpu) return "wasm";
  try {
    return (await navigator.gpu.requestAdapter()) ? "webgpu" : "wasm";
  } catch {
    return "wasm";
  }
}

async function load() {
  if (asr) return asr;
  const device = await pickDevice();
  const opts = {
    device,
    dtype: "q8",
    progress_callback: (p) => self.postMessage({ type: "progress", ...p }),
  };
  try {
    asr = await pipeline("automatic-speech-recognition", MODEL, opts);
  } catch (err) {
    if (device === "wasm") throw err;
    asr = await pipeline("automatic-speech-recognition", MODEL, { ...opts, device: "wasm" });
  }
  self.postMessage({ type: "ready" });
  return asr;
}

self.onmessage = async (ev) => {
  const { type, id, audio } = ev.data ?? {};
  try {
    if (type === "load") {
      await load();
      return;
    }
    if (type === "transcribe") {
      const model = await load();
      const out = await model(audio, { chunk_length_s: 30, stride_length_s: 5 });
      self.postMessage({ type: "result", id, text: (out?.text ?? "").trim() });
    }
  } catch (err) {
    self.postMessage({
      type: "error",
      id,
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
