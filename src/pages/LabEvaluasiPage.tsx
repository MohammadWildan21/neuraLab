import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Lock, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import {
  fitStandardScaler,
  generateDataset,
  stratifiedSplit,
  transformWithScaler,
  type DatasetKind,
} from '../lib/ml/datasets';
import {
  expandFeatures,
  initLogRegModel,
  predictProba,
  predictSingle,
  type FeatureDegree,
  type LogRegModel,
} from '../lib/ml/logisticRegression';
import {
  buildClassificationReport,
  computeRocAuc,
  evaluateAtThreshold,
} from '../lib/ml/metrics';
import { ThresholdSim } from '../components/simulations/ThresholdSim';
import type { EvalWorkerOut } from '../workers/evalWorker';

interface ExperimentRow {
  id: number;
  label: string;
  degree: FeatureDegree;
  lr: number;
  lambdaL2: number;
  epochs: number;
  trainLoss: number;
  valLoss: number;
  valF1: number;
  valAuc: number;
}

interface LabEvaluasiPageProps {
  onRunRecorded: () => void;
}

export function LabEvaluasiPage({ onRunRecorded }: LabEvaluasiPageProps) {
  const [datasetKind, setDatasetKind] = useState<DatasetKind>('moons');
  const [trainPct, setTrainPct] = useState(60);
  const [valPct, setValPct] = useState(20);
  const testPct = Math.max(10, 100 - trainPct - valPct);
  const [seed] = useState(42);

  // Hyperparameters
  const [degree, setDegree] = useState<FeatureDegree>(1);
  const [lr, setLr] = useState(0.15);
  const [lambdaL2, setLambdaL2] = useState(0);

  // Training state via Web Worker
  const [model, setModel] = useState<LogRegModel>(() => initLogRegModel(1, 0.15, 0));
  const [isTraining, setIsTraining] = useState(false);

  // Experiment table & Test leakage guard
  const [experiments, setExperiments] = useState<ExperimentRow[]>([]);
  const [lockedModel, setLockedModel] = useState<{ model: LogRegModel; label: string } | null>(null);
  const [testRunCount, setTestRunCount] = useState(0);
  const [tunedAfterTest, setTunedAfterTest] = useState(false);
  const [testEvaluated, setTestEvaluated] = useState(false);
  const [threshold, setThreshold] = useState(0.5);

  const workerRef = useRef<Worker | null>(null);
  const scatterRef = useRef<HTMLCanvasElement | null>(null);
  const runIdRef = useRef(0);

  const splitData = useMemo(() => {
    const raw = generateDataset(datasetKind, 420, 0.24, seed);
    const split = stratifiedSplit(raw, trainPct / 100, valPct / 100, seed);
    // Strict anti-leakage rule: StandardScaler ONLY fit on train
    const scaler = fitStandardScaler(split.XTrain);
    return {
      scaler,
      raw,
      XTrain: transformWithScaler(split.XTrain, scaler),
      yTrain: split.yTrain,
      XVal: transformWithScaler(split.XVal, scaler),
      yVal: split.yVal,
      XTest: transformWithScaler(split.XTest, scaler),
      yTest: split.yTest,
    };
  }, [datasetKind, trainPct, valPct, seed]);

  // Worker lifecycle
  useEffect(() => {
    const worker = new Worker(new URL('../workers/evalWorker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<EvalWorkerOut>) => {
      const msg = event.data;
      if (msg.runId !== runIdRef.current) return;
      setModel(msg.model);
      if (msg.done) setIsTraining(false);
    };
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const stopTraining = () => {
    runIdRef.current += 1;
    setIsTraining(false);
  };

  const resetModel = (nextDeg = degree, nextLr = lr, nextL2 = lambdaL2) => {
    stopTraining();
    setModel(initLogRegModel(nextDeg, nextLr, nextL2));
  };

  // Mark if user tunes after already running test
  const markTuning = () => {
    if (testRunCount > 0) {
      setTunedAfterTest(true);
    }
  };

  // Reset when split or dataset changes
  useEffect(() => {
    resetModel(degree, lr, lambdaL2);
    setLockedModel(null);
    setTestEvaluated(false);
  }, [datasetKind, trainPct, valPct]);

  const runWorkerEpochs = (epochsToRun: number, delayMs: number) => {
    if (!workerRef.current) return;
    const id = ++runIdRef.current;
    setIsTraining(true);
    onRunRecorded();
    workerRef.current.postMessage({
      type: 'train',
      runId: id,
      model: { ...model, learningRate: lr, lambdaL2 },
      XTrain: splitData.XTrain,
      yTrain: splitData.yTrain,
      XVal: splitData.XVal,
      yVal: splitData.yVal,
      epochsToRun,
      stepDelayMs: delayMs,
    });
  };

  // Paint split scatter + active decision boundary
  useEffect(() => {
    const canvas = scatterRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 360;
    const h = 280;
    const minX = -2.6;
    const maxX = 2.6;
    const minY = -2.4;
    const maxY = 2.4;

    ctx.clearRect(0, 0, w, h);

    if (model.epoch > 0) {
      const grid = 40;
      const cw = w / grid;
      const ch = h / grid;
      for (let gy = 0; gy < grid; gy++) {
        for (let gx = 0; gx < grid; gx++) {
          const x1 = minX + ((gx + 0.5) / grid) * (maxX - minX);
          const x2 = maxY - ((gy + 0.5) / grid) * (maxY - minY);
          const p = predictSingle([x1, x2], model.weights, model.bias, model.degree);
          ctx.fillStyle = p >= 0.5 ? 'rgba(245, 158, 66, 0.16)' : 'rgba(109, 74, 255, 0.14)';
          ctx.fillRect(gx * cw, gy * ch, cw + 0.5, ch + 0.5);
          if (Math.abs(p - 0.5) < 0.05) {
            ctx.fillStyle = 'rgba(27, 28, 50, 0.5)';
            ctx.fillRect(gx * cw, gy * ch, cw, ch);
          }
        }
      }
    }

    const drawPts = (pts: number[][], color: string, shape: 'circle' | 'square' | 'triangle') => {
      ctx.fillStyle = color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.8;
      for (const pt of pts) {
        const px = ((pt[0] - minX) / (maxX - minX)) * w;
        const py = ((maxY - pt[1]) / (maxY - minY)) * h;
        ctx.beginPath();
        if (shape === 'circle') {
          ctx.arc(px, py, 3.1, 0, Math.PI * 2);
        } else if (shape === 'square') {
          ctx.rect(px - 2.8, py - 2.8, 5.6, 5.6);
        } else {
          ctx.moveTo(px, py - 3.6);
          ctx.lineTo(px + 3.4, py + 3);
          ctx.lineTo(px - 3.4, py + 3);
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();
      }
    };

    drawPts(splitData.XTrain, '#2F7BFF', 'circle');
    drawPts(splitData.XVal, '#6D4AFF', 'square');
    drawPts(splitData.XTest, '#F59E42', 'triangle');
  }, [splitData, model]);

  const valProbs = useMemo(
    () => predictProba(expandFeatures(splitData.XVal, model.degree), model.weights, model.bias),
    [splitData.XVal, model]
  );
  const valMetrics = useMemo(
    () => evaluateAtThreshold(splitData.yVal, valProbs, 0.5),
    [splitData.yVal, valProbs]
  );
  const valAuc = useMemo(() => computeRocAuc(splitData.yVal, valProbs), [splitData.yVal, valProbs]);

  const activeTestModel = lockedModel?.model ?? model;
  const testProbs = useMemo(
    () =>
      predictProba(
        expandFeatures(splitData.XTest, activeTestModel.degree),
        activeTestModel.weights,
        activeTestModel.bias
      ),
    [splitData.XTest, activeTestModel]
  );
  const testReport = useMemo(
    () => buildClassificationReport(splitData.yTest, testProbs, threshold),
    [splitData.yTest, testProbs, threshold]
  );

  // Overfitting check: val loss > train loss + 0.04 after >= 25 epochs
  const lastTrainLoss = model.trainLossHistory[model.trainLossHistory.length - 1];
  const lastValLoss = model.valLossHistory[model.valLossHistory.length - 1];
  const isOverfitting =
    model.epoch >= 25 &&
    lastTrainLoss !== undefined &&
    lastValLoss !== undefined &&
    lastValLoss - lastTrainLoss > 0.05;

  const handleLockConfig = () => {
    const label = `Poli d=${degree} · α=${lr} · λ=${lambdaL2}`;
    const snap: LogRegModel = { ...model, weights: model.weights.slice() };
    setLockedModel({ model: snap, label });
    setExperiments((prev) => [
      {
        id: Date.now(),
        label,
        degree,
        lr,
        lambdaL2,
        epochs: model.epoch,
        trainLoss: lastTrainLoss ?? valMetrics.logLoss,
        valLoss: lastValLoss ?? valMetrics.logLoss,
        valF1: valMetrics.f1,
        valAuc,
      },
      ...prev,
    ]);
  };

  const handleRunTest = () => {
    if (!lockedModel) return;
    setTestEvaluated(true);
    setTestRunCount((c) => c + 1);
    onRunRecorded();
  };

  // Loss curve SVG geometry
  const lcW = 360;
  const lcH = 190;
  const lcPad = 30;
  const maxEp = Math.max(10, model.trainLossHistory.length);
  const maxLoss = Math.max(
    0.8,
    ...model.trainLossHistory,
    ...model.valLossHistory
  );
  const toLcX = (i: number) => lcPad + (i / Math.max(1, maxEp - 1)) * (lcW - lcPad * 1.5);
  const toLcY = (l: number) => lcH - lcPad - (Math.min(maxLoss, l) / maxLoss) * (lcH - lcPad * 1.4);

  const trainPath = model.trainLossHistory
    .map((l, i) => `${i === 0 ? 'M' : 'L'} ${toLcX(i).toFixed(1)} ${toLcY(l).toFixed(1)}`)
    .join(' ');
  const valPath = model.valLossHistory
    .map((l, i) => `${i === 0 ? 'M' : 'L'} ${toLcX(i).toFixed(1)} ${toLcY(l).toFixed(1)}`)
    .join(' ');

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <header className="space-y-2 border-b border-lab-border dark:border-lab-border-dark pb-5">
        <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark">
          Fitur unggulan · Perhitungan di Web Worker · Metrik sesuai scikit-learn
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-lab-text dark:text-white">
          Lab Train, Validation, Test, dan Evaluasi
        </h1>
        <p className="text-sm text-lab-muted dark:text-lab-muted-dark max-w-[70ch]">
          Aturan wajib: <strong>StandardScaler hanya di-fit pada data train</strong>, data validation dipakai untuk memilih konfigurasi, dan data test hanya dipakai sekali untuk melaporkan skor akhir.
        </p>
      </header>

      {/* Section 9 exact Data Flow Diagram */}
      <section aria-label="Alur data pipeline" className="rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface-subtle dark:bg-[#121325] p-4 overflow-x-auto">
        <p className="text-xs font-semibold text-lab-muted dark:text-lab-muted-dark mb-2">
          Alur data anti-leakage (Bagian 9 PRD)
        </p>
        <pre className="font-mono text-xs leading-relaxed text-lab-text dark:text-lab-text-dark whitespace-pre">{`Dataset → Cleaning → Split (train ${trainPct}% | val ${valPct}% | test ${testPct}%)
                        │
Train   → fit scaler (${splitData.scaler.fittedOnCount} sampel) → fit model ◄─┐
Val     → transform → skor validation ─────────────┘ (tuning)
Test    → transform → prediksi akhir → metrik evaluasi`}</pre>
      </section>

      {/* Steps 1 & 2: Split + Train visualization */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 space-y-4">
          <h2 className="text-base font-bold text-lab-text dark:text-white">
            1. Split Data &amp; Hyperparameter
          </h2>

          <label className="block text-xs font-medium text-lab-text dark:text-lab-text-dark">
            Dataset
            <select
              value={datasetKind}
              onChange={(e) => {
                markTuning();
                setDatasetKind(e.target.value as DatasetKind);
              }}
              className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-bg dark:bg-lab-bg-dark px-3 py-2 text-xs text-lab-text dark:text-lab-text-dark"
            >
              <option value="moons">Bulan sabit (make_moons, 420 sampel)</option>
              <option value="circles">Lingkaran (make_circles, 420 sampel)</option>
              <option value="linear">Linear terpisah (420 sampel)</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <label htmlFor="split-train" className="font-medium text-lab-text dark:text-lab-text-dark">Train</label>
                <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{trainPct}%</span>
              </div>
              <input
                id="split-train"
                type="range"
                min="40"
                max="70"
                step="5"
                value={trainPct}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTrainPct(v);
                  if (v + valPct > 90) setValPct(90 - v);
                }}
                className="w-full accent-[#2F7BFF]"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <label htmlFor="split-val" className="font-medium text-lab-text dark:text-lab-text-dark">Validation</label>
                <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{valPct}%</span>
              </div>
              <input
                id="split-val"
                type="range"
                min="15"
                max={Math.min(35, 90 - trainPct)}
                step="5"
                value={valPct}
                onChange={(e) => setValPct(Number(e.target.value))}
                className="w-full accent-[#6D4AFF]"
              />
            </div>
          </div>

          <p className="text-xs font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">
            Jumlah sampel: Train {splitData.XTrain.length} · Val {splitData.XVal.length} · Test {splitData.XTest.length}
          </p>

          <div className="border-t border-lab-border dark:border-lab-border-dark pt-3 space-y-3 text-xs">
            <h3 className="font-semibold text-lab-text dark:text-white">2. Tuning di Data Validation</h3>

            <label className="block font-medium text-lab-text dark:text-lab-text-dark">
              Kompleksitas fitur (polinomial)
              <select
                value={degree}
                onChange={(e) => {
                  const next = Number(e.target.value) as FeatureDegree;
                  markTuning();
                  setDegree(next);
                  resetModel(next, lr, lambdaL2);
                }}
                className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-bg dark:bg-lab-bg-dark px-3 py-2 text-xs text-lab-text dark:text-lab-text-dark"
              >
                <option value={1}>Degree 1 (Garis lurus / linear)</option>
                <option value={2}>Degree 2 (Kurva kuadratik)</option>
                <option value={3}>Degree 3 (Kurva kubik — cocok untuk moons)</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="ev-lr" className="font-medium text-lab-text dark:text-lab-text-dark">Learning rate</label>
                  <span className="font-mono tabular-nums">{lr.toFixed(2)}</span>
                </div>
                <input
                  id="ev-lr"
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.05"
                  value={lr}
                  onChange={(e) => {
                    markTuning();
                    setLr(Number(e.target.value));
                  }}
                  className="w-full accent-[#6D4AFF]"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="ev-l2" className="font-medium text-lab-text dark:text-lab-text-dark">Reg. L2 (λ)</label>
                  <span className="font-mono tabular-nums">{lambdaL2.toFixed(1)}</span>
                </div>
                <input
                  id="ev-l2"
                  type="range"
                  min="0"
                  max="8"
                  step="0.5"
                  value={lambdaL2}
                  onChange={(e) => {
                    markTuning();
                    setLambdaL2(Number(e.target.value));
                  }}
                  className="w-full accent-[#6D4AFF]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => (isTraining ? stopTraining() : runWorkerEpochs(80, 12))}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-lab-gradient px-4 py-2 text-xs font-semibold text-white"
              >
                {isTraining ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{isTraining ? 'Hentikan' : 'Play (80 epoch)'}</span>
              </button>
              <button
                type="button"
                disabled={isTraining}
                onClick={() => runWorkerEpochs(10, 0)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-3.5 py-2 text-xs font-medium text-lab-text dark:text-lab-text-dark disabled:opacity-50"
              >
                <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Step +10</span>
              </button>
              <button
                type="button"
                onClick={() => resetModel()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-3.5 py-2 text-xs font-medium text-lab-text dark:text-lab-text-dark"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* Visual split + Train vs Val curves */}
        <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 space-y-2">
            <h3 className="text-sm font-semibold text-lab-text dark:text-white">
              Sebaran Data Split &amp; Batas Keputusan
            </h3>
            <canvas
              ref={scatterRef}
              width={360}
              height={280}
              aria-label="Scatter plot split train validation test"
              className="w-full h-auto rounded border border-lab-border dark:border-lab-border-dark bg-lab-bg dark:bg-[#121325]"
            />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-lab-muted dark:text-lab-muted-dark">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2F7BFF]" aria-hidden="true" />
                Train (lingkaran)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 bg-[#6D4AFF]" aria-hidden="true" />
                Val (kotak)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0 w-0 border-l-[5px] border-r-[5px] border-b-[9px] border-l-transparent border-r-transparent border-b-[#F59E42]" aria-hidden="true" />
                Test (segitiga)
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 space-y-2 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-lab-text dark:text-white">
                Kurva Loss: Train vs Validation
              </h3>
              <p className="text-xs text-lab-muted dark:text-lab-muted-dark font-mono tabular-nums">
                Epoch: {model.epoch} · Val F1: {(valMetrics.f1 * 100).toFixed(1)}% · Val AUC: {valAuc.toFixed(3)}
              </p>
            </div>

            <svg viewBox={`0 0 ${lcW} ${lcH}`} role="img" aria-label="Kurva loss train vs validation" className="w-full h-auto">
              <line x1={lcPad} y1={lcH - lcPad} x2={lcW - 14} y2={lcH - lcPad} className="stroke-lab-border dark:stroke-lab-border-dark" />
              <line x1={lcPad} y1={14} x2={lcPad} y2={lcH - lcPad} className="stroke-lab-border dark:stroke-lab-border-dark" />
              {model.epoch === 0 && (
                <text
                  x={(lcPad + lcW - 14) / 2}
                  y={lcH / 2}
                  textAnchor="middle"
                  className="fill-lab-muted dark:fill-lab-muted-dark text-xs"
                >
                  Klik Play atau Step +10 untuk memulai
                </text>
              )}
              {trainPath && <path d={trainPath} fill="none" stroke="#2F7BFF" strokeWidth="2.2" />}
              {valPath && <path d={valPath} fill="none" stroke="#F59E42" strokeWidth="2.2" strokeDasharray="5 3" />}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-lab-muted dark:text-lab-muted-dark">
                  <span className="h-0.5 w-4 bg-[#2F7BFF]" aria-hidden="true" />
                  Train {lastTrainLoss !== undefined ? lastTrainLoss.toFixed(3) : '—'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-lab-muted dark:text-lab-muted-dark">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-[#F59E42]" aria-hidden="true" />
                  Val {lastValLoss !== undefined ? lastValLoss.toFixed(3) : '—'}
                </span>
              </div>
            </div>

            {isOverfitting && (
              <p className="text-xs font-medium rounded-md border border-[#FECDCA] dark:border-[#6B272B] bg-[#FEF3F2] dark:bg-[#3A1719] text-[#912018] dark:text-[#FECACA] px-2.5 py-1.5">
                Tanda overfitting: Val loss lebih tinggi &gt;0,05 dari train loss. Coba naikkan regularisasi L2 (λ).
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Step 3 & 4: Lock config + Experiment comparison table */}
      <section className="rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-lab-text dark:text-white">
              3. Pilih Model &amp; Perbandingan Percobaan
            </h2>
            <p className="text-xs text-lab-muted dark:text-lab-muted-dark">
              Simpan konfigurasi hasil tuning validation ke tabel lalu kunci satu model terbaik sebelum membuka data test.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={model.epoch === 0}
              onClick={handleLockConfig}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-lab-gradient px-4 py-2 text-xs font-semibold text-white disabled:opacity-45"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kunci konfigurasi terbaik</span>
            </button>
            <button
              type="button"
              disabled={!lockedModel}
              onClick={handleRunTest}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-lab-purple bg-lab-surface dark:bg-lab-surface-dark px-4 py-2 text-xs font-semibold text-lab-purple dark:text-[#C4B5FD] disabled:opacity-45"
            >
              <span>Jalankan Evaluasi Test</span>
            </button>
          </div>
        </div>

        {tunedAfterTest && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#FECDCA] dark:border-[#6B272B] bg-[#FEF3F2] dark:bg-[#3A1719] p-3 text-xs text-[#912018] dark:text-[#FECACA]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Peringatan kebocoran evaluasi (Test Overfitting):</strong> Anda kembali mengubah hyperparameter setelah melihat skor data test ({testRunCount}× diuji). Gunakan data validation untuk tuning agar laporan test tetap objektif.
            </p>
          </div>
        )}

        {experiments.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-lab-border dark:border-lab-border-dark text-lab-muted dark:text-lab-muted-dark font-semibold">
                  <th className="py-2 pr-3">Konfigurasi</th>
                  <th className="py-2 pr-3">Epoch</th>
                  <th className="py-2 pr-3">Train Loss</th>
                  <th className="py-2 pr-3">Val Loss</th>
                  <th className="py-2 pr-3">Val F1</th>
                  <th className="py-2">Val AUC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lab-border dark:divide-lab-border-dark font-mono tabular-nums">
                {experiments.map((row, idx) => (
                  <tr key={row.id} className={idx === 0 ? 'bg-[#6D4AFF]/6 dark:bg-[#6D4AFF]/15' : ''}>
                    <td className="py-2 pr-3 font-sans font-medium text-lab-text dark:text-white">
                      {row.label} {idx === 0 ? '(dikunci)' : ''}
                    </td>
                    <td className="py-2 pr-3">{row.epochs}</td>
                    <td className="py-2 pr-3">{row.trainLoss.toFixed(4)}</td>
                    <td className="py-2 pr-3">{row.valLoss.toFixed(4)}</td>
                    <td className="py-2 pr-3">{(row.valF1 * 100).toFixed(1)}%</td>
                    <td className="py-2">{row.valAuc.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Step 5 & 6: Final Test Evaluation + Threshold & ROC */}
      <section className="rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 sm:p-5 space-y-5">
        <div className="border-b border-lab-border dark:border-lab-border-dark pb-3">
          <h2 className="text-base font-bold text-lab-text dark:text-white">
            4. Evaluasi Akhir pada Data Test &amp; Geser Threshold
          </h2>
          <p className="text-xs text-lab-muted dark:text-lab-muted-dark">
            {testEvaluated
              ? `Menampilkan skor data test (${splitData.yTest.length} sampel) untuk model: ${lockedModel?.label}.`
              : 'Latih model lalu klik "Kunci konfigurasi terbaik" dan "Jalankan Evaluasi Test" untuk membuka skor akhir. Sementara itu, grafik menampilkan pratinjau data validation.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <ThresholdSim
            externalYTrue={testEvaluated ? splitData.yTest : splitData.yVal}
            externalYProb={testEvaluated ? testProbs : valProbs}
            threshold={threshold}
            onThresholdChange={setThreshold}
          />

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-lab-text dark:text-white">
              Classification Report ({testEvaluated ? 'Data Test' : 'Pratinjau Validation'})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[320px] text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-lab-border dark:border-lab-border-dark text-lab-muted dark:text-lab-muted-dark font-semibold">
                    <th className="py-2 pr-2">Kelas</th>
                    <th className="py-2 pr-2 text-right">Precision</th>
                    <th className="py-2 pr-2 text-right">Recall</th>
                    <th className="py-2 pr-2 text-right">F1</th>
                    <th className="py-2 text-right">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lab-border dark:divide-lab-border-dark font-mono tabular-nums">
                  {(testEvaluated ? testReport : buildClassificationReport(splitData.yVal, valProbs, threshold)).map(
                    (row) => (
                      <tr key={row.label}>
                        <td className="py-2 pr-2 font-sans font-medium text-lab-text dark:text-white">{row.label}</td>
                        <td className="py-2 pr-2 text-right">{row.precision.toFixed(2)}</td>
                        <td className="py-2 pr-2 text-right">{row.recall.toFixed(2)}</td>
                        <td className="py-2 pr-2 text-right">{row.f1.toFixed(2)}</td>
                        <td className="py-2 text-right">{row.support}</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-xs leading-relaxed text-lab-muted dark:text-lab-muted-dark">
              Seluruh angka dihitung menggunakan definisi eksak <code>sklearn.metrics</code> (confusion matrix, precision, recall, F1, ROC-AUC trapesium, dan log loss clip 1e-9) yang sudah diverifikasi lewat unit test otomatis.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
