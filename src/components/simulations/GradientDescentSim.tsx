import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import {
  deterministicStartW,
  gdLoss,
  GD_PSEUDOCODE,
  initGdState,
  stepGd,
  type GdState,
  type LossLandscapeKind,
} from '../../lib/ml/gradientDescent';

interface GradientDescentSimProps {
  compact?: boolean;
  onActiveLineChange?: (line: number) => void;
  onRun?: () => void;
  hidePseudocode?: boolean;
}

export function GradientDescentSim({
  compact = false,
  onActiveLineChange,
  onRun,
  hidePseudocode = false,
}: GradientDescentSimProps) {
  const [landscape, setLandscape] = useState<LossLandscapeKind>('convex');
  const [seed, setSeed] = useState(42);
  const [learningRate, setLearningRate] = useState(0.22);
  const [startW, setStartW] = useState(() => deterministicStartW(42, 'convex'));
  const [state, setState] = useState<GdState>(() => initGdState(deterministicStartW(42, 'convex'), 0.22, 'convex', 42));
  const [playing, setPlaying] = useState(false);

  const onActiveLineRef = useRef(onActiveLineChange);
  onActiveLineRef.current = onActiveLineChange;

  useEffect(() => {
    onActiveLineRef.current?.(state.activeLine);
  }, [state.activeLine]);

  useEffect(() => {
    if (!playing) return;
    if (state.converged || state.diverged || state.step >= 60) {
      setPlaying(false);
      return;
    }
    const timer = window.setInterval(() => {
      setState((prev) => {
        const next = stepGd(prev);
        if (next.converged || next.diverged || next.step >= 60) {
          setPlaying(false);
        }
        return next;
      });
    }, 260);
    return () => window.clearInterval(timer);
  }, [playing, state.converged, state.diverged, state.step]);

  const resetWith = (nextStart: number, nextLr: number, nextLand: LossLandscapeKind, nextSeed: number) => {
    setPlaying(false);
    setState(initGdState(nextStart, nextLr, nextLand, nextSeed));
  };

  const handleStep = () => {
    setPlaying(false);
    onRun?.();
    setState((prev) => stepGd(prev));
  };

  const handlePlayToggle = () => {
    if (state.converged || state.diverged) {
      resetWith(startW, learningRate, landscape, seed);
      setPlaying(true);
      onRun?.();
      return;
    }
    onRun?.();
    setPlaying((p) => !p);
  };

  const handleSeedApply = (nextSeed: number) => {
    const w0 = deterministicStartW(nextSeed, landscape);
    setSeed(nextSeed);
    setStartW(w0);
    resetWith(w0, learningRate, landscape, nextSeed);
  };

  // SVG plot geometry
  const width = 520;
  const height = compact ? 176 : 260;
  const padL = 42;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const xMin = -3.2;
  const xMax = 4.2;
  const yMax = landscape === 'convex' ? 12.5 : 4.2;
  const yMin = 0;

  const toX = (w: number) => padL + ((w - xMin) / (xMax - xMin)) * (width - padL - padR);
  const toY = (l: number) => height - padB - ((l - yMin) / (yMax - yMin)) * (height - padT - padB);

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 140; i++) {
      const w = xMin + ((xMax - xMin) * i) / 140;
      const l = Math.min(yMax + 0.5, gdLoss(w, landscape));
      pts.push(`${i === 0 ? 'M' : 'L'} ${toX(w).toFixed(1)} ${toY(l).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [landscape, height]);

  const trailPoints = state.history
    .filter((pt) => pt.w >= xMin - 0.5 && pt.w <= xMax + 0.5)
    .map((pt) => `${toX(pt.w).toFixed(1)},${toY(Math.min(yMax, pt.loss)).toFixed(1)}`)
    .join(' ');

  const clampedCurrentW = Math.max(xMin, Math.min(xMax, state.currentW));
  const clampedCurrentL = Math.max(yMin, Math.min(yMax, state.currentLoss));
  const bx = toX(clampedCurrentW);
  const by = toY(clampedCurrentL);

  // Tangent segment centered at current point
  const dwTan = 0.65;
  const t1w = clampedCurrentW - dwTan;
  const t2w = clampedCurrentW + dwTan;
  const t1l = state.currentLoss + state.currentGrad * (t1w - state.currentW);
  const t2l = state.currentLoss + state.currentGrad * (t2w - state.currentW);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-lab-muted dark:text-lab-muted-dark">
        <div className="flex items-center gap-1 rounded-lg bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark p-1">
          <button
            type="button"
            onClick={() => {
              const nextLand: LossLandscapeKind = 'convex';
              setLandscape(nextLand);
              resetWith(startW, learningRate, nextLand, seed);
            }}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              landscape === 'convex'
                ? 'bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-white shadow-sm'
                : 'text-lab-muted dark:text-lab-muted-dark hover:text-lab-text dark:hover:text-white'
            }`}
          >
            Konveks
          </button>
          <button
            type="button"
            onClick={() => {
              const nextLand: LossLandscapeKind = 'double_well';
              const w0 = deterministicStartW(seed, nextLand);
              setLandscape(nextLand);
              setStartW(w0);
              resetWith(w0, learningRate, nextLand, seed);
            }}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              landscape === 'double_well'
                ? 'bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-white shadow-sm'
                : 'text-lab-muted dark:text-lab-muted-dark hover:text-lab-text dark:hover:text-white'
            }`}
          >
            Non-konveks
          </button>
        </div>

        <span className="font-mono tabular-nums">Seed: {seed}</span>
      </div>

      {/* Curve canvas */}
      <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Kurva loss gradient descent pada langkah ${state.step}, posisi w ${state.currentW.toFixed(2)}, loss ${state.currentLoss.toFixed(3)}`}
          className="w-full h-auto block"
          data-testid="gd-svg"
        >
          <defs>
            <linearGradient id="gdCurveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6D4AFF" />
              <stop offset="100%" stopColor="#2F7BFF" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = toY(yMin + t * (yMax - yMin));
            const val = yMin + t * (yMax - yMin);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  className="stroke-lab-border dark:stroke-lab-border-dark"
                  strokeDasharray="3 4"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-lab-muted dark:fill-lab-muted-dark text-[11px] font-mono"
                >
                  {val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {[-3, -2, -1, 0, 1, 2, 3, 4].map((tick) => (
            <text
              key={tick}
              x={toX(tick)}
              y={height - 10}
              textAnchor="middle"
              className="fill-lab-muted dark:fill-lab-muted-dark text-[11px] font-mono"
            >
              {tick}
            </text>
          ))}

          <text
            x={(padL + width - padR) / 2}
            y={height - 0}
            textAnchor="middle"
            className="hidden"
          >
            w
          </text>

          {/* Loss curve */}
          <path d={curvePath} fill="none" stroke="url(#gdCurveGrad)" strokeWidth="2.5" />

          {/* Path trail */}
          {state.history.length > 1 && (
            <polyline
              points={trailPoints}
              fill="none"
              stroke="#F59E42"
              strokeWidth="2"
              strokeOpacity="0.8"
            />
          )}
          {state.history.slice(-14).map((pt) =>
            pt.w >= xMin && pt.w <= xMax ? (
              <circle
                key={pt.step}
                cx={toX(pt.w)}
                cy={toY(Math.min(yMax, pt.loss))}
                r="3"
                fill="#F59E42"
                fillOpacity="0.55"
              />
            ) : null
          )}

          {/* Tangent line indicating gradient */}
          {!state.diverged && (
            <line
              x1={toX(t1w)}
              y1={toY(Math.max(yMin - 1, Math.min(yMax + 1, t1l)))}
              x2={toX(t2w)}
              y2={toY(Math.max(yMin - 1, Math.min(yMax + 1, t2l)))}
              stroke="#F59E42"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          )}

          {/* Active ball */}
          <circle
            cx={bx}
            cy={by}
            r="7"
            fill="#6D4AFF"
            className="stroke-white dark:stroke-[#0F1020]"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Live numeric readout */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-y border-lab-border dark:border-lab-border-dark py-3">
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Langkah</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white" data-testid="gd-step">
            {state.step}
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Posisi w</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white">
            {state.currentW.toFixed(3)}
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Loss L(w)</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-lab-text dark:text-white" data-testid="gd-loss">
            {state.diverged ? 'Divergen' : state.currentLoss.toFixed(4)}
          </dd>
        </div>
        <div>
          <dt className="text-lab-muted dark:text-lab-muted-dark">Gradien dL/dw</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#C97118] dark:text-lab-amber">
            {state.diverged ? '∞' : state.currentGrad.toFixed(3)}
          </dd>
        </div>
      </dl>

      {state.diverged && (
        <p className="text-xs font-medium text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF3F2] dark:bg-[#3A1719] rounded-md px-3 py-2 border border-[#FECDCA] dark:border-[#6B272B]">
          Status: Divergen. Learning rate terlalu besar sehingga langkah melompat keluar kurva. Turunkan α lalu klik Reset.
        </p>
      )}
      {state.converged && !state.diverged && (
        <p className="text-xs font-medium text-[#067647] dark:text-[#6EE7B7] bg-[#ECFDF3] dark:bg-[#102E24] rounded-md px-3 py-2 border border-[#ABEFC6] dark:border-[#1E5641]">
          Status: Konvergen. Nilai |gradien| &lt; 0,005 pada langkah ke-{state.step}.
        </p>
      )}

      {/* Controls */}
      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor={`gd-lr-${compact ? 'c' : 'f'}`} className="font-medium text-lab-text dark:text-lab-text-dark">
              Learning rate (α)
            </label>
            <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{learningRate.toFixed(2)}</span>
          </div>
          <input
            id={`gd-lr-${compact ? 'c' : 'f'}`}
            type="range"
            min="0.02"
            max="2.10"
            step="0.02"
            value={learningRate}
            onChange={(e) => {
              const nextLr = Number(e.target.value);
              setLearningRate(nextLr);
              setState((prev) => ({ ...prev, learningRate: nextLr }));
            }}
            className="w-full accent-[#6D4AFF] h-2 cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor={`gd-start-${compact ? 'c' : 'f'}`} className="font-medium text-lab-text dark:text-lab-text-dark">
                Titik awal (w₀)
              </label>
              <span className="font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">{startW.toFixed(2)}</span>
            </div>
            <input
              id={`gd-start-${compact ? 'c' : 'f'}`}
              type="range"
              min="-3.0"
              max="3.8"
              step="0.1"
              value={startW}
              onChange={(e) => {
                const w0 = Number(e.target.value);
                setStartW(w0);
                resetWith(w0, learningRate, landscape, seed);
              }}
              className="w-full accent-[#6D4AFF] h-2 cursor-pointer"
            />
          </div>

          <div className="flex items-end gap-2">
            <label htmlFor={`gd-seed-${compact ? 'c' : 'f'}`} className="text-xs font-medium text-lab-text dark:text-lab-text-dark sr-only">
              Random seed
            </label>
            <select
              id={`gd-seed-${compact ? 'c' : 'f'}`}
              value={seed}
              onChange={(e) => handleSeedApply(Number(e.target.value))}
              className="w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-3 py-2 text-xs font-medium text-lab-text dark:text-lab-text-dark"
            >
              <option value={42}>Seed 42 (default)</option>
              <option value={7}>Seed 7</option>
              <option value={123}>Seed 123</option>
              <option value={2026}>Seed 2026</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-lab-gradient px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95"
          >
            {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            <span>{playing ? 'Jeda' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-4 py-2 text-sm font-medium text-lab-text dark:text-lab-text-dark hover:bg-lab-surface-subtle dark:hover:bg-lab-surface-subtle-dark"
          >
            <StepForward className="h-4 w-4" aria-hidden="true" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={() => resetWith(startW, learningRate, landscape, seed)}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-4 py-2 text-sm font-medium text-lab-text dark:text-lab-text-dark hover:bg-lab-surface-subtle dark:hover:bg-lab-surface-subtle-dark"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Synced pseudocode */}
      {!hidePseudocode && (
        <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface-subtle dark:bg-[#121325] p-3">
          <p className="text-xs font-semibold text-lab-muted dark:text-lab-muted-dark mb-2">
            Pseudocode sinkron
          </p>
          <ol className="font-mono text-xs leading-relaxed space-y-0.5 overflow-x-auto">
            {GD_PSEUDOCODE.map((line, idx) => {
              const active = state.activeLine === idx;
              return (
                <li
                  key={idx}
                  className={`rounded px-2 py-0.5 whitespace-pre transition-colors ${
                    active
                      ? 'bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/25 text-lab-text dark:text-white font-semibold'
                      : 'text-lab-muted dark:text-lab-muted-dark'
                  }`}
                >
                  {line}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
