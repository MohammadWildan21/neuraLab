import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import {
  fitStandardScaler,
  generateDataset,
  stratifiedSplit,
  transformWithScaler,
  type DatasetKind,
} from '../../lib/ml/datasets';
import {
  initLogRegModel,
  predictProba,
  predictSingle,
  trainOneEpoch,
  expandFeatures,
  type FeatureDegree,
  type LogRegModel,
} from '../../lib/ml/logisticRegression';
import { predictKnnProba } from '../../lib/ml/simulations';

type AlgoKind = 'logreg-linear' | 'logreg-poly2' | 'logreg-poly3' | 'knn';

interface DecisionBoundarySimProps {
  compact?: boolean;
  onActiveLineChange?: (line: number) => void;
  onRun?: () => void;
}

export function DecisionBoundarySim({
  compact = false,
  onActiveLineChange,
  onRun,
}: DecisionBoundarySimProps) {
  const [datasetKind, setDatasetKind] = useState<DatasetKind>('moons');
  const [algo, setAlgo] = useState<AlgoKind>('logreg-linear');
  const [noise, setNoise] = useState(0.22);
  const [lr, setLr] = useState(0.25);
  const [knnK, setKnnK] = useState(5);
  const [seed] = useState(42);
  const [playing, setPlaying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const data = useMemo(() => {
    const raw = generateDataset(datasetKind, 220, noise, seed);
    const split = stratifiedSplit(raw, 0.7, 0.15, seed);
    const scaler = fitStandardScaler(split.XTrain);
    return {
      XTrain: transformWithScaler(split.XTrain, scaler),
      yTrain: split.yTrain,
      XVal: transformWithScaler(split.XVal, scaler),
      yVal: split.yVal,
    };
  }, [datasetKind, noise, seed]);

  const degree: FeatureDegree = algo === 'logreg-poly2' ? 2 : algo === 'logreg-poly3' ? 3 : 1;

  const [model, setModel] = useState<LogRegModel>(() => initLogRegModel(1, 0.25, 0));

  useEffect(() => {
    setPlaying(false);
    setModel(initLogRegModel(degree, lr, 0));
    onActiveLineChange?.(0);
  }, [datasetKind, noise, degree, seed]);

  useEffect(() => {
    setModel((prev) => ({ ...prev, learningRate: lr }));
  }, [lr]);

  useEffect(() => {
    if (!playing || algo === 'knn') return;
    if (model.epoch >= 220) {
      setPlaying(false);
      return;
    }
    const id = window.setInterval(() => {
      setModel((prev) => {
        if (prev.epoch >= 220) {
          setPlaying(false);
          return prev;
        }
        return trainOneEpoch(prev, data.XTrain, data.yTrain, data.XVal, data.yVal);
      });
      onActiveLineChange?.(5);
    }, 55);
    return () => window.clearInterval(id);
  }, [playing, algo, data, model.epoch, onActiveLineChange]);

  const metrics = useMemo(() => {
    if (algo === 'knn') {
      let ok = 0;
      for (let i = 0; i < data.XVal.length; i++) {
        const p = predictKnnProba([data.XVal[i][0], data.XVal[i][1]], data.XTrain, data.yTrain, knnK);
        if ((p >= 0.5 ? 1 : 0) === data.yVal[i]) ok++;
      }
      return { trainLoss: '—', valLoss: '—', valAcc: `${((ok / Math.max(1, data.yVal.length)) * 100).toFixed(1)}%` };
    }
    const tl = model.trainLossHistory[model.trainLossHistory.length - 1];
    const vl = model.valLossHistory[model.valLossHistory.length - 1];
    const va = model.valAccHistory[model.valAccHistory.length - 1];
    if (tl === undefined) {
      const p0 = predictProba(expandFeatures(data.XVal, model.degree), model.weights, model.bias);
      const ok0 = p0.filter((p, i) => (p >= 0.5 ? 1 : 0) === data.yVal[i]).length;
      return { trainLoss: '0.6931', valLoss: '0.6931', valAcc: `${((ok0 / data.yVal.length) * 100).toFixed(1)}%` };
    }
    return {
      trainLoss: tl.toFixed(4),
      valLoss: vl.toFixed(4),
      valAcc: `${(va * 100).toFixed(1)}%`,
    };
  }, [algo, data, knnK, model]);

  // Paint decision boundary & points on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 280;
    const grid = 48;
    const cell = size / grid;
    const min = -2.6;
    const max = 2.6;

    ctx.clearRect(0, 0, size, size);

    const hasSignal =
      algo === 'knn' || model.epoch > 0 || model.bias !== 0 || model.weights.some((w) => w !== 0);

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x1 = min + ((gx + 0.5) / grid) * (max - min);
        const x2 = max - ((gy + 0.5) / grid) * (max - min);
        const prob =
          algo === 'knn'
            ? predictKnnProba([x1, x2], data.XTrain, data.yTrain, knnK)
            : predictSingle([x1, x2], model.weights, model.bias, model.degree);

        if (hasSignal) {
          // Soft blend between #6D4AFF (class 0) and #F59E42 (class 1)
          const r = Math.round(109 + (245 - 109) * prob);
          const g = Math.round(74 + (158 - 74) * prob);
          const b = Math.round(255 + (66 - 255) * prob);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.28)`;
          ctx.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);

          if (Math.abs(prob - 0.5) < 0.045) {
            ctx.fillStyle = 'rgba(27, 28, 50, 0.55)';
            ctx.fillRect(gx * cell, gy * cell, cell, cell);
          }
        }
      }
    }

    // Subtle coordinate crosshair at epoch 0 so canvas feels like a crisp lab graph
    if (!hasSignal) {
      ctx.strokeStyle = 'rgba(138, 144, 178, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(size / 2, 0);
      ctx.lineTo(size / 2, size);
      ctx.moveTo(0, size / 2);
      ctx.lineTo(size, size / 2);
      ctx.stroke();
    }

    // Plot training points
    const toPx = (x1: number, x2: number) => ({
      px: ((x1 - min) / (max - min)) * size,
      py: ((max - x2) / (max - min)) * size,
    });

    data.XTrain.forEach((pt, i) => {
      const { px, py } = toPx(pt[0], pt[1]);
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = data.yTrain[i] === 0 ? '#6D4AFF' : '#F59E42';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }, [algo, data, knnK, model]);

  const handleStep = () => {
    setPlaying(false);
    onRun?.();
    onActiveLineChange?.(3);
    setModel((prev) => trainOneEpoch(prev, data.XTrain, data.yTrain, data.XVal, data.yVal));
  };

  return (
    <div className="space-y-3">
      <div className={`grid gap-2 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        <label className="block text-xs font-medium text-lab-text dark:text-lab-text-dark">
          Dataset
          <select
            value={datasetKind}
            onChange={(e) => setDatasetKind(e.target.value as DatasetKind)}
            className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-2 text-xs text-lab-text dark:text-lab-text-dark"
          >
            <option value="moons">Bulan sabit (make_moons)</option>
            <option value="circles">Lingkaran (make_circles)</option>
            <option value="linear">Linear terpisah</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-lab-text dark:text-lab-text-dark">
          Algoritma
          <select
            value={algo}
            onChange={(e) => setAlgo(e.target.value as AlgoKind)}
            className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-2 text-xs text-lab-text dark:text-lab-text-dark"
          >
            <option value="logreg-linear">Logistic Regression (linear)</option>
            <option value="logreg-poly2">Logistic + Polinomial d=2</option>
            <option value="logreg-poly3">Logistic + Polinomial d=3</option>
            <option value="knn">KNN (non-parametrik)</option>
          </select>
        </label>
      </div>

      <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-2">
        <canvas
          ref={canvasRef}
          width={280}
          height={280}
          data-testid="boundary-canvas"
          aria-label={`Visualisasi decision boundary pada dataset ${datasetKind}`}
          className={`mx-auto w-full rounded ${compact ? 'max-w-[260px]' : 'max-w-[340px]'} aspect-square block`}
        />
        <div className="mt-2 flex items-center justify-center gap-4 text-xs text-lab-muted dark:text-lab-muted-dark">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#6D4AFF]" aria-hidden="true" />
            Kelas 0
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E42]" aria-hidden="true" />
            Kelas 1
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-xs border-y border-lab-border dark:border-lab-border-dark py-2.5">
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Epoch</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">
            {algo === 'knn' ? '—' : model.epoch}
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Val Loss</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">
            {metrics.valLoss}
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Akurasi Val</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">
            {metrics.valAcc}
          </dd>
        </div>
      </dl>

      <div className="space-y-2.5">
        {algo === 'knn' ? (
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="db-k" className="font-medium text-lab-text dark:text-lab-text-dark">
                Jumlah tetangga (K)
              </label>
              <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{knnK}</span>
            </div>
            <input
              id="db-k"
              type="range"
              min="1"
              max="19"
              step="2"
              value={knnK}
              onChange={(e) => setKnnK(Number(e.target.value))}
              className="w-full accent-[#6D4AFF] h-2"
            />
          </div>
        ) : (
          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="db-lr" className="font-medium text-lab-text dark:text-lab-text-dark">
                Learning rate (α)
              </label>
              <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{lr.toFixed(2)}</span>
            </div>
            <input
              id="db-lr"
              type="range"
              min="0.05"
              max="1.2"
              step="0.05"
              value={lr}
              onChange={(e) => setLr(Number(e.target.value))}
              className="w-full accent-[#6D4AFF] h-2"
            />
          </div>
        )}

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="db-noise" className="font-medium text-lab-text dark:text-lab-text-dark">
              Noise data
            </label>
            <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{noise.toFixed(2)}</span>
          </div>
          <input
            id="db-noise"
            type="range"
            min="0.05"
            max="0.40"
            step="0.05"
            value={noise}
            onChange={(e) => setNoise(Number(e.target.value))}
            className="w-full accent-[#6D4AFF] h-2"
          />
        </div>
      </div>

      {algo !== 'knn' && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onRun?.();
              setPlaying((p) => !p);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-lab-gradient px-3.5 py-2 text-xs font-semibold text-white"
          >
            {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{playing ? 'Jeda' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-3.5 py-2 text-xs font-medium text-lab-text dark:text-lab-text-dark"
          >
            <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setModel(initLogRegModel(degree, lr, 0));
              onActiveLineChange?.(0);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-3.5 py-2 text-xs font-medium text-lab-text dark:text-lab-text-dark"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      )}
    </div>
  );
}
