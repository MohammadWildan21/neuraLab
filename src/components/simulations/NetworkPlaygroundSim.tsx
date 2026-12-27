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
  initMlp,
  mlpForward,
  trainMlpOneEpoch,
  type ActivationKind,
  type MlpNetwork,
} from '../../lib/ml/simulations';

interface NetworkPlaygroundSimProps {
  compact?: boolean;
  onActiveLineChange?: (line: number) => void;
  onRun?: () => void;
}

export function NetworkPlaygroundSim({
  compact = false,
  onActiveLineChange,
  onRun,
}: NetworkPlaygroundSimProps) {
  const [datasetKind, setDatasetKind] = useState<DatasetKind>('moons');
  const [layersCount, setLayersCount] = useState<1 | 2>(1);
  const [neurons, setNeurons] = useState(5);
  const [activation, setActivation] = useState<ActivationKind>('tanh');
  const [lr, setLr] = useState(0.6);
  const [seed] = useState(42);
  const [playing, setPlaying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const hiddenLayers = useMemo(
    () => (layersCount === 1 ? [neurons] : [neurons, Math.max(2, neurons - 2)]),
    [layersCount, neurons]
  );

  const data = useMemo(() => {
    const raw = generateDataset(datasetKind, 180, 0.16, seed);
    const split = stratifiedSplit(raw, 0.72, 0.14, seed);
    const scaler = fitStandardScaler(split.XTrain);
    return {
      XTrain: transformWithScaler(split.XTrain, scaler),
      yTrain: split.yTrain,
      XVal: transformWithScaler(split.XVal, scaler),
      yVal: split.yVal,
    };
  }, [datasetKind, seed]);

  const [net, setNet] = useState<MlpNetwork>(() => initMlp(hiddenLayers, activation, seed));

  useEffect(() => {
    setPlaying(false);
    setNet(initMlp(hiddenLayers, activation, seed));
    onActiveLineChange?.(0);
  }, [hiddenLayers, activation, datasetKind, seed]);

  useEffect(() => {
    if (!playing) return;
    if (net.epoch >= 220) {
      setPlaying(false);
      return;
    }
    const timer = window.setInterval(() => {
      setNet((prev) => {
        if (prev.epoch >= 220) {
          setPlaying(false);
          return prev;
        }
        return trainMlpOneEpoch(prev, data.XTrain, data.yTrain, lr, data.XVal, data.yVal);
      });
      onActiveLineChange?.(4);
    }, 65);
    return () => window.clearInterval(timer);
  }, [playing, net.epoch, data, lr, onActiveLineChange]);

  // Draw decision surface
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 240;
    const grid = 36;
    const cell = size / grid;
    const min = -2.5;
    const max = 2.5;

    ctx.clearRect(0, 0, size, size);

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x1 = min + ((gx + 0.5) / grid) * (max - min);
        const x2 = max - ((gy + 0.5) / grid) * (max - min);
        const { as } = mlpForward(net, [x1, x2]);
        const p = as[as.length - 1][0];
        const r = Math.round(109 + (245 - 109) * p);
        const g = Math.round(74 + (158 - 74) * p);
        const b = Math.round(255 + (66 - 255) * p);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.34)`;
        ctx.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);
      }
    }

    data.XTrain.forEach((pt, i) => {
      const px = ((pt[0] - min) / (max - min)) * size;
      const py = ((max - pt[1]) / (max - min)) * size;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = data.yTrain[i] === 0 ? '#6D4AFF' : '#F59E42';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }, [net, data]);

  // Network topology SVG layout
  const svgW = 260;
  const svgH = 140;
  const layerPositions = useMemo(() => {
    const L = net.layerSizes.length;
    return net.layerSizes.map((count, lIdx) => {
      const x = 30 + (lIdx / Math.max(1, L - 1)) * (svgW - 60);
      return Array.from({ length: count }, (_, nIdx) => {
        const span = Math.min(svgH - 36, (count - 1) * 24);
        const y = svgH / 2 - span / 2 + (count === 1 ? 0 : (nIdx / (count - 1)) * span);
        return { x, y };
      });
    });
  }, [net.layerSizes]);

  const lastLoss = net.lossHistory[net.lossHistory.length - 1];
  const lastVal = net.valLossHistory[net.valLossHistory.length - 1];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-xs font-medium text-lab-text dark:text-lab-text-dark">
          Dataset
          <select
            value={datasetKind}
            onChange={(e) => setDatasetKind(e.target.value as DatasetKind)}
            className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-2 text-xs text-lab-text dark:text-lab-text-dark"
          >
            <option value="moons">Bulan sabit</option>
            <option value="circles">Lingkaran</option>
            <option value="linear">Linear</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-lab-text dark:text-lab-text-dark">
          Aktivasi
          <select
            value={activation}
            onChange={(e) => setActivation(e.target.value as ActivationKind)}
            className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-2 text-xs text-lab-text dark:text-lab-text-dark"
          >
            <option value="tanh">tanh</option>
            <option value="relu">ReLU</option>
            <option value="sigmoid">sigmoid</option>
          </select>
        </label>
      </div>

      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
        <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-2">
          <canvas
            ref={canvasRef}
            width={240}
            height={240}
            aria-label="Batas keputusan Neural Network"
            className="mx-auto w-full max-w-[260px] aspect-square block rounded"
          />
        </div>

        <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-2 flex flex-col justify-between">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto" role="img" aria-label={`Arsitektur jaringan ${net.layerSizes.join(' - ')}`}>
            {net.weights.map((mat, l) =>
              mat.map((row, o) =>
                row.map((w, i) => {
                  const p1 = layerPositions[l][i];
                  const p2 = layerPositions[l + 1][o];
                  const mag = Math.min(3.5, Math.max(0.5, Math.abs(w) * 1.6));
                  return (
                    <line
                      key={`${l}-${o}-${i}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={w >= 0 ? '#6D4AFF' : '#F59E42'}
                      strokeOpacity={Math.min(0.95, 0.25 + Math.abs(w) * 0.45)}
                      strokeWidth={mag}
                    />
                  );
                })
              )
            )}
            {layerPositions.map((layer, lIdx) =>
              layer.map((pt, nIdx) => (
                <circle
                  key={`n-${lIdx}-${nIdx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="6"
                  fill={lIdx === 0 ? '#2F7BFF' : lIdx === layerPositions.length - 1 ? '#F59E42' : '#6D4AFF'}
                  className="stroke-white dark:stroke-[#16182C]"
                  strokeWidth="1.5"
                />
              ))
            )}
          </svg>
          <div className="text-[11px] text-lab-muted dark:text-lab-muted-dark font-mono text-center mt-1">
            Lapisan: {net.layerSizes.join(' → ')} · gradien rata²:{' '}
            {net.lastGradAvg.map((g) => g.toFixed(3)).join(' / ')}
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-xs border-y border-lab-border dark:border-lab-border-dark py-2.5">
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Epoch</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">{net.epoch}</dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Train Loss</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">
            {lastLoss !== undefined ? lastLoss.toFixed(4) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Val Loss</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">
            {lastVal !== undefined ? lastVal.toFixed(4) : '—'}
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div>
          <div className="flex justify-between mb-1">
            <label htmlFor="nn-layers" className="font-medium text-lab-text dark:text-lab-text-dark">Hidden layer</label>
            <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{layersCount}</span>
          </div>
          <input
            id="nn-layers"
            type="range"
            min="1"
            max="2"
            step="1"
            value={layersCount}
            onChange={(e) => setLayersCount(Number(e.target.value) as 1 | 2)}
            className="w-full accent-[#6D4AFF]"
          />
        </div>
        <div>
          <div className="flex justify-between mb-1">
            <label htmlFor="nn-neurons" className="font-medium text-lab-text dark:text-lab-text-dark">Neuron/layer</label>
            <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{neurons}</span>
          </div>
          <input
            id="nn-neurons"
            type="range"
            min="2"
            max="6"
            step="1"
            value={neurons}
            onChange={(e) => setNeurons(Number(e.target.value))}
            className="w-full accent-[#6D4AFF]"
          />
        </div>
        <div>
          <div className="flex justify-between mb-1">
            <label htmlFor="nn-lr" className="font-medium text-lab-text dark:text-lab-text-dark">Learning rate</label>
            <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{lr.toFixed(2)}</span>
          </div>
          <input
            id="nn-lr"
            type="range"
            min="0.1"
            max="1.5"
            step="0.1"
            value={lr}
            onChange={(e) => setLr(Number(e.target.value))}
            className="w-full accent-[#6D4AFF]"
          />
        </div>
      </div>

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
          onClick={() => {
            setPlaying(false);
            onRun?.();
            onActiveLineChange?.(3);
            setNet((prev) => trainMlpOneEpoch(prev, data.XTrain, data.yTrain, lr, data.XVal, data.yVal));
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-3.5 py-2 text-xs font-medium text-lab-text dark:text-lab-text-dark"
        >
          <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Step</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setNet(initMlp(hiddenLayers, activation, seed));
            onActiveLineChange?.(0);
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-3.5 py-2 text-xs font-medium text-lab-text dark:text-lab-text-dark"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
