import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { initKMeans, stepKMeans, type KMeansState } from '../../lib/ml/simulations';

const CLUSTER_COLORS = ['#6D4AFF', '#F59E42', '#2F7BFF', '#10B981'];

export function KMeansSim({ onRun }: { onRun?: () => void }) {
  const [k, setK] = useState(3);
  const [seed, setSeed] = useState(42);
  const [state, setState] = useState<KMeansState>(() => initKMeans(3, 42));
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(false);
    setState(initKMeans(k, seed));
  }, [k, seed]);

  useEffect(() => {
    if (!playing || state.converged) return;
    const id = window.setInterval(() => {
      setState((prev) => {
        const next = stepKMeans(prev);
        if (next.converged) setPlaying(false);
        return next;
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, state.converged]);

  const size = 320;
  const pad = 20;
  const toX = (x: number) => pad + ((x + 3) / 6) * (size - pad * 2);
  const toY = (y: number) => size - pad - ((y + 3) / 6) * (size - pad * 2);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-2">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`Simulasi K-Means dengan ${k} cluster pada langkah ${state.step}`}
          className="mx-auto w-full max-w-[320px] h-auto block"
        >
          {state.points.map((p, i) => {
            const c = state.centroids[p.cluster];
            return (
              <g key={i}>
                <line
                  x1={toX(p.x)}
                  y1={toY(p.y)}
                  x2={toX(c.x)}
                  y2={toY(c.y)}
                  stroke={CLUSTER_COLORS[p.cluster % CLUSTER_COLORS.length]}
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
                <circle
                  cx={toX(p.x)}
                  cy={toY(p.y)}
                  r="4"
                  fill={CLUSTER_COLORS[p.cluster % CLUSTER_COLORS.length]}
                />
              </g>
            );
          })}
          {state.centroids.map((c, idx) => (
            <g key={`c-${idx}`}>
              <rect
                x={toX(c.x) - 7}
                y={toY(c.y) - 7}
                width="14"
                height="14"
                rx="3"
                fill={CLUSTER_COLORS[idx % CLUSTER_COLORS.length]}
                className="stroke-white dark:stroke-[#0F1020]"
                strokeWidth="2.5"
              />
            </g>
          ))}
        </svg>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-xs border-y border-lab-border dark:border-lab-border-dark py-2.5">
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Langkah</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">{state.step}</dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Inersia (SSE)</dt>
          <dd className="font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">{state.inertia.toFixed(1)}</dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Tahap berikut</dt>
          <dd className="font-medium text-lab-text dark:text-white">
            {state.converged ? 'Konvergen' : state.phase === 'update' ? 'Geser centroid' : 'Pilih cluster'}
          </dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1">
            <label htmlFor="km-k" className="font-medium text-lab-text dark:text-lab-text-dark">Jumlah cluster (K)</label>
            <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{k}</span>
          </div>
          <input
            id="km-k"
            type="range"
            min="2"
            max="4"
            step="1"
            value={k}
            onChange={(e) => setK(Number(e.target.value))}
            className="w-full accent-[#6D4AFF]"
          />
        </div>
        <div>
          <label htmlFor="km-seed" className="block font-medium text-lab-text dark:text-lab-text-dark mb-1">
            Random seed
          </label>
          <select
            id="km-seed"
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value))}
            className="w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-2 text-xs text-lab-text dark:text-lab-text-dark"
          >
            <option value={42}>Seed 42</option>
            <option value={11}>Seed 11</option>
            <option value={99}>Seed 99</option>
          </select>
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
            setState((prev) => stepKMeans(prev));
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
            setState(initKMeans(k, seed));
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
