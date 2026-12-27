import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import {
  computeConvolution,
  DEFAULT_IMAGE_6X6,
  KERNEL_PRESETS,
} from '../../lib/ml/simulations';

export function ConvolutionSim() {
  const [presetKey, setPresetKey] = useState<string>('vertical');
  const [stride, setStride] = useState(1);
  const [padding, setPadding] = useState(0);
  const [windowIndex, setWindowIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const kernel = KERNEL_PRESETS[presetKey].kernel;
  const normalize = presetKey === 'blur';

  const preview = useMemo(
    () => computeConvolution(DEFAULT_IMAGE_6X6, kernel, stride, padding, 0, 0, normalize),
    [kernel, stride, padding, normalize]
  );

  const totalWindows = preview.outRows * preview.outCols;
  const safeIdx = windowIndex % Math.max(1, totalWindows);
  const activeOr = Math.floor(safeIdx / preview.outCols);
  const activeOc = safeIdx % preview.outCols;

  const result = useMemo(
    () => computeConvolution(DEFAULT_IMAGE_6X6, kernel, stride, padding, activeOr, activeOc, normalize),
    [kernel, stride, padding, activeOr, activeOc, normalize]
  );

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setWindowIndex((prev) => (prev + 1) % Math.max(1, totalWindows));
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, totalWindows]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <label className="font-medium text-lab-text dark:text-lab-text-dark">
          Kernel 3×3
          <select
            value={presetKey}
            onChange={(e) => {
              setPresetKey(e.target.value);
              setWindowIndex(0);
            }}
            className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-2 text-xs text-lab-text dark:text-lab-text-dark"
          >
            {Object.entries(KERNEL_PRESETS).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="font-medium text-lab-text dark:text-lab-text-dark">
          Stride
          <select
            value={stride}
            onChange={(e) => {
              setStride(Number(e.target.value));
              setWindowIndex(0);
            }}
            className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-2 text-xs text-lab-text dark:text-lab-text-dark"
          >
            <option value={1}>Stride 1</option>
            <option value={2}>Stride 2</option>
          </select>
        </label>
        <label className="font-medium text-lab-text dark:text-lab-text-dark">
          Padding
          <select
            value={padding}
            onChange={(e) => {
              setPadding(Number(e.target.value));
              setWindowIndex(0);
            }}
            className="mt-1 w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-2.5 py-2 text-xs text-lab-text dark:text-lab-text-dark"
          >
            <option value={0}>Padding 0</option>
            <option value={1}>Padding 1</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        {/* Input grid */}
        <div>
          <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark mb-1.5">
            Input ({result.padded.length}×{result.padded[0].length})
          </p>
          <div className="overflow-x-auto">
            <div
              className="inline-grid gap-1"
              style={{ gridTemplateColumns: `repeat(${result.padded[0].length}, minmax(26px, 30px))` }}
            >
              {result.padded.map((row, r) =>
                row.map((val, c) => {
                  const inWindow =
                    r >= result.inputRow &&
                    r < result.inputRow + 3 &&
                    c >= result.inputCol &&
                    c < result.inputCol + 3;
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`h-7 flex items-center justify-center rounded text-xs font-mono tabular-nums border ${
                        inWindow
                          ? 'border-[#6D4AFF] bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/30 text-lab-text dark:text-white font-semibold'
                          : 'border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark text-lab-muted dark:text-lab-muted-dark'
                      }`}
                    >
                      {val}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Window multiply */}
        <div>
          <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark mb-1.5">
            Perkalian jendela aktif
          </p>
          <div className="grid grid-cols-3 gap-1 max-w-[140px]">
            {kernel.map((row, kr) =>
              row.map((kVal, kc) => {
                const iVal = result.padded[result.inputRow + kr][result.inputCol + kc];
                return (
                  <div
                    key={`${kr}-${kc}`}
                    className="rounded border border-lab-border dark:border-lab-border-dark bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark px-1 py-1.5 text-center font-mono text-[10px] leading-tight text-lab-text dark:text-lab-text-dark"
                  >
                    <div>
                      {iVal}×{kVal}
                    </div>
                    <div className="font-semibold text-lab-purple dark:text-[#A58DFF]">
                      ={result.windowProducts[kr][kc]}
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <p className="mt-2 font-mono text-xs text-lab-text dark:text-white tabular-nums">
            Jumlah = <strong>{result.windowSum}</strong>
          </p>
        </div>

        {/* Output feature map */}
        <div>
          <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark mb-1.5">
            Feature map ({result.outRows}×{result.outCols})
          </p>
          <div className="overflow-x-auto">
            <div
              className="inline-grid gap-1"
              style={{ gridTemplateColumns: `repeat(${result.outCols}, minmax(30px, 34px))` }}
            >
              {result.output.map((row, or) =>
                row.map((val, oc) => {
                  const isActive = or === activeOr && oc === activeOc;
                  return (
                    <button
                      type="button"
                      key={`o-${or}-${oc}`}
                      onClick={() => {
                        setPlaying(false);
                        setWindowIndex(or * result.outCols + oc);
                      }}
                      className={`h-8 flex items-center justify-center rounded text-xs font-mono tabular-nums border transition-colors ${
                        isActive
                          ? 'border-[#F59E42] bg-[#F59E42]/20 text-lab-text dark:text-white font-bold'
                          : 'border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark text-lab-muted dark:text-lab-muted-dark hover:border-lab-purple'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-lab-gradient px-3.5 py-2 text-xs font-semibold text-white"
        >
          {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{playing ? 'Jeda' : 'Play'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setWindowIndex((prev) => (prev + 1) % Math.max(1, totalWindows));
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
            setWindowIndex(0);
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
