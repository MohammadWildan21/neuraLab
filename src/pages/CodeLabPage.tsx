import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Play, RotateCcw, Square } from 'lucide-react';
import { CodeMirrorEditor } from '../components/CodeMirrorEditor';
import { getLessonBySlug } from '../data/curriculum';
import type { PyodideWorkerOut } from '../workers/pyodideWorker';

interface CodeLabPageProps {
  isDark: boolean;
  initialCode?: string;
  initialTitle?: string;
  onRunRecorded: () => void;
}

const LOGREG_LESSON = getLessonBySlug('logistic-regression')!;

const PRESETS: Array<{ id: string; label: string; code: string }> = [
  {
    id: 'logreg-moons',
    label: 'Logistic Regression (make_moons)',
    code: LOGREG_LESSON.code.numpy,
  },
  {
    id: 'sklearn-metrics',
    label: 'Metrik Evaluasi scikit-learn',
    code: getLessonBySlug('evaluasi')!.code.numpy,
  },
  {
    id: 'gd-1d',
    label: 'Gradient Descent 1D (NumPy)',
    code: getLessonBySlug('matematika')!.code.numpy,
  },
  {
    id: 'mlp-compare',
    label: 'Bandingkan Linear vs MLP',
    code: getLessonBySlug('neural-network')!.code.numpy,
  },
];

const SAMPLE_LOGREG_OUTPUT = `20 train 0.4488 val 0.4534
40 train 0.3693 val 0.3834
60 train 0.3338 val 0.3547
80 train 0.3144 val 0.3401
100 train 0.3027 val 0.3321
120 train 0.2951 val 0.3274
140 train 0.2900 val 0.3247
160 train 0.2865 val 0.3231
180 train 0.2840 val 0.3222
200 train 0.2822 val 0.3218
              precision    recall  f1-score   support
           0       0.84      0.85      0.84        60
           1       0.85      0.83      0.84        60
    accuracy                           0.84       120`;

export function CodeLabPage({ isDark, initialCode, initialTitle, onRunRecorded }: CodeLabPageProps) {
  const [code, setCode] = useState(initialCode ?? PRESETS[0].code);
  const [activePresetLabel, setActivePresetLabel] = useState(initialTitle ?? PRESETS[0].label);
  const [modeTab, setModeTab] = useState<'python' | 'pytorch'>('python');
  const [statusPhase, setStatusPhase] = useState<'idle' | 'loading' | 'ready' | 'running' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState(
    'Pyodide belum dimuat. Klik Jalankan untuk mengunduh NumPy & scikit-learn di Web Worker.'
  );
  const [stdout, setStdout] = useState<string[]>([]);
  const [stderr, setStderr] = useState<string[]>([]);
  const [errorBanner, setErrorBanner] = useState<{ message: string; traceback?: string } | null>(null);
  const [showSample, setShowSample] = useState(false);
  const [copied, setCopied] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      setActivePresetLabel(initialTitle ?? 'Kode dari pelajaran');
      setModeTab('python');
    }
  }, [initialCode, initialTitle]);

  const disposeWorker = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  };

  useEffect(() => {
    return () => disposeWorker();
  }, []);

  const ensureWorker = () => {
    if (workerRef.current) return workerRef.current;
    const worker = new Worker(new URL('../workers/pyodideWorker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<PyodideWorkerOut>) => {
      const msg = event.data;
      if (msg.type === 'status') {
        setStatusPhase(msg.phase);
        setStatusMessage(msg.message);
      } else if (msg.type === 'stdout') {
        setStdout((prev) => [...prev, msg.text]);
      } else if (msg.type === 'stderr') {
        setStderr((prev) => [...prev, msg.text]);
      } else if (msg.type === 'error') {
        setErrorBanner({ message: msg.message, traceback: msg.traceback });
      }
    };
    worker.onerror = (err) => {
      setStatusPhase('error');
      setStatusMessage('Web Worker gagal berjalan. Anda dapat mencoba ulang atau melihat output contoh.');
      setErrorBanner({ message: err.message || 'Kesalahan internal Web Worker.' });
    };
    workerRef.current = worker;
    return worker;
  };

  const handleRun = () => {
    setStdout([]);
    setStderr([]);
    setErrorBanner(null);
    setShowSample(false);
    const nextRunId = ++runIdRef.current;
    onRunRecorded();

    const worker = ensureWorker();
    setStatusPhase((prev) => (prev === 'ready' ? 'running' : 'loading'));
    setStatusMessage(
      statusPhase === 'ready'
        ? 'Menjalankan skrip Python...'
        : 'Memuat Pyodide (NumPy & scikit-learn) di Web Worker...'
    );
    worker.postMessage({ type: 'run', code, runId: nextRunId });
  };

  const handleStop = () => {
    disposeWorker();
    setStatusPhase('idle');
    setStatusMessage('Eksekusi dihentikan. Web Worker di-reset agar memori bersih.');
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const isBusy = statusPhase === 'loading' || statusPhase === 'running';

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-lab-border dark:border-lab-border-dark pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark">
            Pyodide di Web Worker · Dimuat hanya saat dijalankan
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-lab-text dark:text-white">
            Code Lab Python
          </h1>
          <p className="text-sm text-lab-muted dark:text-lab-muted-dark max-w-[65ch]">
            Edit dan jalankan kode NumPy serta scikit-learn langsung di browser. Jika skrip macet atau terlalu lama, tekan Hentikan.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark p-1 border border-lab-border dark:border-lab-border-dark">
          <button
            type="button"
            onClick={() => setModeTab('python')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              modeTab === 'python'
                ? 'bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-white shadow-sm'
                : 'text-lab-muted dark:text-lab-muted-dark'
            }`}
          >
            Python (Browser)
          </button>
          <button
            type="button"
            onClick={() => setModeTab('pytorch')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              modeTab === 'pytorch'
                ? 'bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-white shadow-sm'
                : 'text-lab-muted dark:text-lab-muted-dark'
            }`}
          >
            PyTorch (Salin ke Colab)
          </button>
        </div>
      </header>

      {modeTab === 'pytorch' ? (
        <section className="rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-lab-text dark:text-white">
                Referensi PyTorch (Google Colab)
              </h2>
              <p className="text-xs text-lab-muted dark:text-lab-muted-dark">
                PyTorch tidak dijalankan di browser pada MVP. Salin cuplikan ini untuk dijalankan di Google Colab.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(LOGREG_LESSON.code.pytorchRef)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-lab-gradient px-3.5 py-2 text-xs font-semibold text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{copied ? 'Kode disalin' : 'Salin kode'}</span>
            </button>
          </div>
          <pre className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-bg dark:bg-[#121325] p-4 text-xs sm:text-[13px] font-mono leading-relaxed overflow-x-auto text-lab-text dark:text-lab-text-dark">
            <code>{LOGREG_LESSON.code.pytorchRef}</code>
          </pre>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Editor column */}
          <div className="lg:col-span-7 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark flex items-center gap-2">
                <span>Contoh kode:</span>
                <select
                  aria-label="Pilih contoh skrip Python"
                  value={PRESETS.some((p) => p.label === activePresetLabel) ? activePresetLabel : 'custom'}
                  onChange={(e) => {
                    const found = PRESETS.find((p) => p.label === e.target.value);
                    if (found) {
                      setCode(found.code);
                      setActivePresetLabel(found.label);
                      setStdout([]);
                      setStderr([]);
                      setErrorBanner(null);
                    }
                  }}
                  className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-1.5 text-xs font-medium text-lab-text dark:text-lab-text-dark"
                >
                  {PRESETS.map((p) => (
                    <option key={p.id} value={p.label}>
                      {p.label}
                    </option>
                  ))}
                  {!PRESETS.some((p) => p.label === activePresetLabel) && (
                    <option value="custom">{activePresetLabel}</option>
                  )}
                </select>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(code)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-1.5 text-xs font-medium text-lab-text dark:text-lab-text-dark"
                >
                  {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{copied ? 'Disalin' : 'Salin'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCode(PRESETS[0].code);
                    setActivePresetLabel(PRESETS[0].label);
                    setStdout([]);
                    setStderr([]);
                    setErrorBanner(null);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-1.5 text-xs font-medium text-lab-text dark:text-lab-text-dark"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRun}
                disabled={isBusy}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-lab-gradient px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{isBusy ? 'Memproses...' : 'Jalankan'}</span>
              </button>
              <button
                type="button"
                onClick={handleStop}
                disabled={!isBusy && statusPhase !== 'ready'}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-4 py-2 text-sm font-medium text-lab-text dark:text-lab-text-dark hover:bg-lab-surface-subtle dark:hover:bg-lab-surface-subtle-dark disabled:opacity-45"
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                <span>Hentikan</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSample((s) => !s)}
                className="text-xs font-medium text-lab-blue dark:text-[#70A7FF] hover:underline ml-auto"
              >
                {showSample ? 'Sembunyikan output contoh' : 'Lihat output contoh'}
              </button>
            </div>

            <CodeMirrorEditor
              value={code}
              onChange={setCode}
              isDark={isDark}
              ariaLabel="Editor kode Python Code Lab"
              minHeight="320px"
            />
          </div>

          {/* Output column */}
          <div className="lg:col-span-5 space-y-3 min-w-0">
            <div className="rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 space-y-3">
              <div className="border-b border-lab-border dark:border-lab-border-dark pb-2.5">
                <h2 className="text-sm font-semibold text-lab-text dark:text-white">Output &amp; Status Eksekusi</h2>
                <p
                  aria-live="polite"
                  className="mt-1 text-xs text-lab-muted dark:text-lab-muted-dark"
                  data-testid="pyodide-status"
                >
                  {statusMessage}
                </p>
              </div>

              {errorBanner && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#FECDCA] dark:border-[#6B272B] bg-[#FEF3F2] dark:bg-[#3A1719] p-3 space-y-1.5 text-xs text-[#912018] dark:text-[#FECACA]"
                >
                  <p className="font-semibold">{errorBanner.message}</p>
                  {errorBanner.traceback && (
                    <pre className="font-mono text-[11px] whitespace-pre-wrap overflow-x-auto opacity-90">
                      {errorBanner.traceback}
                    </pre>
                  )}
                </div>
              )}

              <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-bg dark:bg-[#121325] p-3 min-h-[260px] max-h-[420px] overflow-auto">
                {stdout.length > 0 || stderr.length > 0 ? (
                  <pre className="font-mono text-xs leading-relaxed text-lab-text dark:text-lab-text-dark whitespace-pre-wrap">
                    {stdout.join('\n')}
                    {stderr.length > 0 ? `\n[stderr]\n${stderr.join('\n')}` : ''}
                  </pre>
                ) : showSample ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-lab-muted dark:text-lab-muted-dark">
                      Output contoh (estimasi untuk Logistic Regression make_moons):
                    </p>
                    <pre className="font-mono text-xs leading-relaxed text-lab-text dark:text-lab-text-dark whitespace-pre-wrap">
                      {SAMPLE_LOGREG_OUTPUT}
                    </pre>
                  </div>
                ) : (
                  <p className="text-xs text-lab-muted dark:text-lab-muted-dark">
                    Belum ada output. Tekan tombol <strong>Jalankan</strong> untuk mengeksekusi Python di Web Worker. Saat koneksi lambat (terutama di ponsel), Anda juga dapat melihat output contoh.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
