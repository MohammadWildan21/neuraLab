/// <reference lib="webworker" />

export type PyodideWorkerIn =
  | { type: 'load' }
  | { type: 'run'; code: string; runId: number };

export type PyodideWorkerOut =
  | { type: 'status'; phase: 'loading' | 'ready' | 'running' | 'error'; message: string }
  | { type: 'stdout'; text: string; runId: number }
  | { type: 'stderr'; text: string; runId: number }
  | { type: 'done'; runId: number; durationMs: number }
  | { type: 'error'; runId: number; message: string; traceback?: string };

interface PyodideInstance {
  loadPackage: (packages: string | string[]) => Promise<void>;
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (opts: { batched: (line: string) => void }) => void;
  setStderr: (opts: { batched: (line: string) => void }) => void;
}

declare function importScripts(...urls: string[]): void;

const PYODIDE_INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/';

let pyodide: PyodideInstance | null = null;
let loadingPromise: Promise<PyodideInstance> | null = null;

function formatErrorIndonesia(raw: string): string {
  if (raw.includes('SyntaxError')) {
    return 'Kesalahan sintaks Python (SyntaxError). Periksa tanda kurung, titik dua, atau indentasi.';
  }
  if (raw.includes('IndentationError')) {
    return 'Kesalahan indentasi (IndentationError). Pastikan spasi di dalam blok kode konsisten.';
  }
  if (raw.includes('NameError')) {
    return 'Variabel atau fungsi belum dikenali (NameError). Pastikan sudah didefinisikan sebelum dipakai.';
  }
  if (raw.includes('ModuleNotFoundError')) {
    return 'Library tidak tersedia di browser. Gunakan NumPy, scikit-learn, atau modul standar Python.';
  }
  if (raw.includes('ValueError')) {
    return 'Nilai atau bentuk (shape) data tidak sesuai (ValueError). Periksa dimensi matriks atau argumen.';
  }
  if (raw.includes('ZeroDivisionError')) {
    return 'Terjadi pembagian dengan nol (ZeroDivisionError).';
  }
  if (raw.includes('TypeError')) {
    return 'Tipe data tidak cocok untuk operasi tersebut (TypeError).';
  }
  return 'Terjadi kesalahan saat menjalankan kode Python.';
}

async function ensurePyodide(): Promise<PyodideInstance> {
  if (pyodide) return pyodide;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    postMessage({
      type: 'status',
      phase: 'loading',
      message: 'Mengunduh Pyodide di Web Worker...',
    } satisfies PyodideWorkerOut);

    const mod = await import(/* @vite-ignore */ `${PYODIDE_INDEX}pyodide.mjs`);
    const instance: PyodideInstance = await mod.loadPyodide({ indexURL: PYODIDE_INDEX });

    postMessage({
      type: 'status',
      phase: 'loading',
      message: 'Memuat paket NumPy dan scikit-learn...',
    } satisfies PyodideWorkerOut);

    await instance.loadPackage(['numpy', 'scikit-learn']);
    pyodide = instance;

    postMessage({
      type: 'status',
      phase: 'ready',
      message: 'Python siap (NumPy & scikit-learn aktif).',
    } satisfies PyodideWorkerOut);

    return instance;
  })();

  try {
    return await loadingPromise;
  } catch (err) {
    loadingPromise = null;
    const msg = err instanceof Error ? err.message : String(err);
    postMessage({
      type: 'status',
      phase: 'error',
      message: `Gagal memuat Pyodide (${msg}). Periksa koneksi internet atau gunakan output contoh.`,
    } satisfies PyodideWorkerOut);
    throw err;
  }
}

self.onmessage = async (event: MessageEvent<PyodideWorkerIn>) => {
  const data = event.data;
  if (data.type === 'load') {
    try {
      await ensurePyodide();
    } catch {
      // Status message already posted
    }
    return;
  }

  if (data.type === 'run') {
    const start = performance.now();
    try {
      const instance = await ensurePyodide();
      postMessage({
        type: 'status',
        phase: 'running',
        message: 'Menjalankan skrip Python...',
      } satisfies PyodideWorkerOut);

      instance.setStdout({
        batched: (line: string) => {
          postMessage({ type: 'stdout', text: line, runId: data.runId } satisfies PyodideWorkerOut);
        },
      });
      instance.setStderr({
        batched: (line: string) => {
          postMessage({ type: 'stderr', text: line, runId: data.runId } satisfies PyodideWorkerOut);
        },
      });

      await instance.runPythonAsync(data.code);

      const durationMs = Math.round(performance.now() - start);
      postMessage({ type: 'done', runId: data.runId, durationMs } satisfies PyodideWorkerOut);
      postMessage({
        type: 'status',
        phase: 'ready',
        message: `Selesai dalam ${(durationMs / 1000).toFixed(2)} detik.`,
      } satisfies PyodideWorkerOut);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      postMessage({
        type: 'error',
        runId: data.runId,
        message: formatErrorIndonesia(raw),
        traceback: raw,
      } satisfies PyodideWorkerOut);
      postMessage({
        type: 'status',
        phase: 'ready',
        message: 'Berhenti karena error. Perbaiki kode lalu jalankan ulang.',
      } satisfies PyodideWorkerOut);
    }
  }
};
