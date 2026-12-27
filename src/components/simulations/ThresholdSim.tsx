import { useMemo, useState } from 'react';
import {
  fitStandardScaler,
  makeMoons,
  stratifiedSplit,
  transformWithScaler,
} from '../../lib/ml/datasets';
import {
  expandFeatures,
  initLogRegModel,
  predictProba,
  trainEpochs,
} from '../../lib/ml/logisticRegression';
import {
  computeRocAuc,
  computeRocCurve,
  evaluateAtThreshold,
} from '../../lib/ml/metrics';

interface ThresholdSimProps {
  externalYTrue?: number[];
  externalYProb?: number[];
  threshold?: number;
  onThresholdChange?: (value: number) => void;
}

export function ThresholdSim({
  externalYTrue,
  externalYProb,
  threshold: controlledThreshold,
  onThresholdChange,
}: ThresholdSimProps) {
  const [internalThreshold, setInternalThreshold] = useState(0.5);
  const threshold = controlledThreshold ?? internalThreshold;

  const setThreshold = (v: number) => {
    setInternalThreshold(v);
    onThresholdChange?.(v);
  };

  // Fallback deterministic validation scores trained from make_moons (seed 42)
  const fallback = useMemo(() => {
    const ds = makeMoons(300, 0.28, 42);
    const split = stratifiedSplit(ds, 0.6, 0.2, 42);
    const scaler = fitStandardScaler(split.XTrain);
    const XTr = transformWithScaler(split.XTrain, scaler);
    const XVal = transformWithScaler(split.XVal, scaler);
    const model = trainEpochs(initLogRegModel(1, 0.15, 0), 140, XTr, split.yTrain, XVal, split.yVal);
    const probs = predictProba(expandFeatures(XVal, 1), model.weights, model.bias);
    return { yTrue: split.yVal, yProb: probs };
  }, []);

  const yTrue = externalYTrue ?? fallback.yTrue;
  const yProb = externalYProb ?? fallback.yProb;

  const metrics = useMemo(() => evaluateAtThreshold(yTrue, yProb, threshold), [yTrue, yProb, threshold]);
  const rocPoints = useMemo(() => computeRocCurve(yTrue, yProb), [yTrue, yProb]);
  const auc = useMemo(() => computeRocAuc(yTrue, yProb), [yTrue, yProb]);

  const size = 240;
  const pad = 34;
  const toX = (fpr: number) => pad + fpr * (size - pad * 1.4);
  const toY = (tpr: number) => size - pad - tpr * (size - pad * 1.4);

  const rocPath = rocPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.fpr).toFixed(1)} ${toY(p.tpr).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <label htmlFor="threshold-slider" className="font-medium text-lab-text dark:text-lab-text-dark">
            Nilai ambang (threshold)
          </label>
          <span className="font-mono text-sm font-semibold tabular-nums text-lab-purple dark:text-[#A58DFF]" data-testid="threshold-value">
            {threshold.toFixed(2)}
          </span>
        </div>
        <input
          id="threshold-slider"
          type="range"
          min="0.05"
          max="0.95"
          step="0.01"
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="w-full accent-[#6D4AFF] h-2 cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-lab-muted dark:text-lab-muted-dark mt-0.5 font-mono">
          <span>0.05 (Recall tinggi)</span>
          <span>0.95 (Precision tinggi)</span>
        </div>
      </div>

      {/* Confusion matrix */}
      <div>
        <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark mb-1.5">
          Confusion matrix (baris = aktual, kolom = prediksi)
        </p>
        <div className="grid grid-cols-2 gap-2 text-center text-xs" data-testid="confusion-matrix">
          <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-[#2F7BFF]/10 dark:bg-[#2F7BFF]/20 p-2.5">
            <div className="text-lab-muted dark:text-lab-muted-dark">TN (Benar 0)</div>
            <div className="font-mono text-lg font-bold tabular-nums text-lab-text dark:text-white">{metrics.matrix.tn}</div>
          </div>
          <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-[#F59E42]/12 dark:bg-[#F59E42]/20 p-2.5">
            <div className="text-lab-muted dark:text-lab-muted-dark">FP (Alarm palsu)</div>
            <div className="font-mono text-lg font-bold tabular-nums text-lab-text dark:text-white">{metrics.matrix.fp}</div>
          </div>
          <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-[#F59E42]/12 dark:bg-[#F59E42]/20 p-2.5">
            <div className="text-lab-muted dark:text-lab-muted-dark">FN (Terlewat)</div>
            <div className="font-mono text-lg font-bold tabular-nums text-lab-text dark:text-white">{metrics.matrix.fn}</div>
          </div>
          <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-[#6D4AFF]/12 dark:bg-[#6D4AFF]/25 p-2.5">
            <div className="text-lab-muted dark:text-lab-muted-dark">TP (Benar 1)</div>
            <div className="font-mono text-lg font-bold tabular-nums text-lab-text dark:text-white">{metrics.matrix.tp}</div>
          </div>
        </div>
      </div>

      {/* Metrics summary */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs border-y border-lab-border dark:border-lab-border-dark py-2.5">
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Precision</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white" data-testid="metric-precision">
            {(metrics.precision * 100).toFixed(1)}%
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Recall</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white" data-testid="metric-recall">
            {(metrics.recall * 100).toFixed(1)}%
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">F1-Score</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white" data-testid="metric-f1">
            {(metrics.f1 * 100).toFixed(1)}%
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">ROC-AUC</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-purple dark:text-[#A58DFF]" data-testid="metric-auc">
            {auc.toFixed(3)}
          </dd>
        </div>
      </dl>

      {/* ROC Curve */}
      <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-2">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`Kurva ROC dengan AUC ${auc.toFixed(3)}, posisi ambang aktif FPR ${metrics.fpr.toFixed(2)}, TPR ${metrics.tpr.toFixed(2)}`}
          className="mx-auto w-full max-w-[260px] h-auto block"
        >
          <line x1={toX(0)} y1={toY(0)} x2={toX(1)} y2={toY(1)} stroke="#8A90B2" strokeDasharray="4 4" strokeWidth="1.2" />
          <text
            x={toX(0.55)}
            y={toY(0.42)}
            textAnchor="middle"
            className="fill-lab-muted dark:fill-lab-muted-dark text-[9px] font-mono"
          >
            Acak (0.5)
          </text>
          <path d={rocPath} fill="none" stroke="#2F7BFF" strokeWidth="2.5" />
          <line x1={pad} y1={size - pad} x2={toX(1)} y2={size - pad} className="stroke-lab-border dark:stroke-lab-border-dark" />
          <line x1={pad} y1={toY(1)} x2={pad} y2={size - pad} className="stroke-lab-border dark:stroke-lab-border-dark" />
          <circle
            cx={toX(metrics.fpr)}
            cy={toY(metrics.tpr)}
            r="6"
            fill="#F59E42"
            className="stroke-white dark:stroke-[#0F1020]"
            strokeWidth="2"
          />
          <text x={(pad + toX(1)) / 2} y={size - 10} textAnchor="middle" className="fill-lab-muted dark:fill-lab-muted-dark text-[11px] font-mono">
            FPR
          </text>
          <text
            x={12}
            y={(toY(1) + size - pad) / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${(toY(1) + size - pad) / 2})`}
            className="fill-lab-muted dark:fill-lab-muted-dark text-[11px] font-mono"
          >
            TPR
          </text>
        </svg>
      </div>
    </div>
  );
}
