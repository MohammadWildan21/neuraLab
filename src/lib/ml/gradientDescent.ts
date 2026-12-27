/**
 * Pure 1D Gradient Descent simulation engine with exact analytical derivatives,
 * deterministic seeding, divergence protection, and pseudocode line synchronization.
 */

export type LossLandscapeKind = 'convex' | 'double_well';

export interface GdPoint {
  step: number;
  w: number;
  loss: number;
  grad: number;
  activeLine: number;
}

export interface GdState {
  landscape: LossLandscapeKind;
  learningRate: number;
  startW: number;
  seed: number;
  currentW: number;
  currentLoss: number;
  currentGrad: number;
  step: number;
  activeLine: number;
  diverged: boolean;
  converged: boolean;
  history: GdPoint[];
}

export const GD_PSEUDOCODE = [
  'inisialisasi w ← titik_awal (dari seed)',
  'ulangi untuk setiap langkah:',
  '    hitung loss L(w)',
  '    hitung gradien g ← dL/dw',
  '    perbarui w ← w - α · g',
  '    berhenti jika |g| < 0.005',
];

export function gdLoss(w: number, landscape: LossLandscapeKind): number {
  if (landscape === 'double_well') {
    // Non-convex landscape with global minimum near w = 1.65 and local minimum near w = -1.55
    return 0.08 * w * w * w * w - 0.42 * w * w - 0.12 * w + 0.85;
  }
  // Smooth convex parabola centered at w = 1.5 with minimum loss = 0.25
  return 0.55 * (w - 1.5) * (w - 1.5) + 0.25;
}

export function gdGrad(w: number, landscape: LossLandscapeKind): number {
  if (landscape === 'double_well') {
    return 0.32 * w * w * w - 0.84 * w - 0.12;
  }
  return 1.1 * (w - 1.5);
}

export function initGdState(
  startW: number,
  learningRate: number,
  landscape: LossLandscapeKind = 'convex',
  seed = 42
): GdState {
  const loss = gdLoss(startW, landscape);
  const grad = gdGrad(startW, landscape);
  return {
    landscape,
    learningRate,
    startW,
    seed,
    currentW: startW,
    currentLoss: loss,
    currentGrad: grad,
    step: 0,
    activeLine: 0,
    diverged: false,
    converged: Math.abs(grad) < 0.005,
    history: [{ step: 0, w: startW, loss, grad, activeLine: 0 }],
  };
}

/**
 * Advances Gradient Descent by one full update step (with internal sub-phase tracking for pseudocode).
 */
export function stepGd(state: GdState): GdState {
  if (state.diverged) return state;
  const g = gdGrad(state.currentW, state.landscape);
  if (Math.abs(g) < 0.005) {
    return { ...state, currentGrad: g, converged: true, activeLine: 5 };
  }

  const nextW = state.currentW - state.learningRate * g;
  const diverged = !Number.isFinite(nextW) || Math.abs(nextW) > 12;
  const clampedW = diverged ? Math.sign(nextW || 1) * 12 : nextW;
  const nextLoss = gdLoss(clampedW, state.landscape);
  const nextGrad = gdGrad(clampedW, state.landscape);
  const nextStep = state.step + 1;
  const converged = !diverged && Math.abs(nextGrad) < 0.005;

  const point: GdPoint = {
    step: nextStep,
    w: clampedW,
    loss: diverged ? 12 : nextLoss,
    grad: nextGrad,
    activeLine: converged ? 5 : 4,
  };

  return {
    ...state,
    currentW: clampedW,
    currentLoss: point.loss,
    currentGrad: nextGrad,
    step: nextStep,
    activeLine: point.activeLine,
    diverged,
    converged,
    history: [...state.history, point].slice(-80),
  };
}

export function deterministicStartW(seed: number, landscape: LossLandscapeKind): number {
  const normalized = ((Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1) * 2 - 1);
  if (landscape === 'double_well') {
    return Number((normalized * 2.6).toFixed(2));
  }
  return Number((-2.2 + normalized * 1.1).toFixed(2));
}
