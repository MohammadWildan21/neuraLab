import { createRng, randNormal, seededShuffle } from './rng';

export type DatasetKind = 'moons' | 'circles' | 'linear';

export interface LabeledDataset {
  X: number[][];
  y: number[];
}

export interface SplitDataset {
  XTrain: number[][];
  yTrain: number[];
  XVal: number[][];
  yVal: number[];
  XTest: number[][];
  yTest: number[];
}

export interface ScalerState {
  mean: number[];
  std: number[];
  fittedOnCount: number;
}

/**
 * Generates two interleaving half-circles (mirrors sklearn.datasets.make_moons).
 */
export function makeMoons(nSamples = 600, noise = 0.25, seed = 42): LabeledDataset {
  const rng = createRng(seed);
  const nOut = Math.floor(nSamples / 2);
  const nIn = nSamples - nOut;
  const X: number[][] = [];
  const y: number[] = [];

  for (let i = 0; i < nOut; i++) {
    const angle = nOut > 1 ? (Math.PI * i) / (nOut - 1) : 0;
    X.push([Math.cos(angle) + randNormal(rng, 0, noise), Math.sin(angle) + randNormal(rng, 0, noise)]);
    y.push(0);
  }

  for (let i = 0; i < nIn; i++) {
    const angle = nIn > 1 ? (Math.PI * i) / (nIn - 1) : 0;
    X.push([
      1 - Math.cos(angle) + randNormal(rng, 0, noise),
      1 - Math.sin(angle) - 0.5 + randNormal(rng, 0, noise),
    ]);
    y.push(1);
  }

  const indices = seededShuffle(
    X.map((_, idx) => idx),
    rng
  );
  return {
    X: indices.map((i) => X[i]),
    y: indices.map((i) => y[i]),
  };
}

/**
 * Generates two concentric circles (mirrors sklearn.datasets.make_circles).
 */
export function makeCircles(nSamples = 400, noise = 0.1, factor = 0.5, seed = 42): LabeledDataset {
  const rng = createRng(seed);
  const nOut = Math.floor(nSamples / 2);
  const nIn = nSamples - nOut;
  const X: number[][] = [];
  const y: number[] = [];

  for (let i = 0; i < nOut; i++) {
    const angle = (2 * Math.PI * i) / nOut;
    X.push([Math.cos(angle) + randNormal(rng, 0, noise), Math.sin(angle) + randNormal(rng, 0, noise)]);
    y.push(0);
  }
  for (let i = 0; i < nIn; i++) {
    const angle = (2 * Math.PI * i) / nIn;
    X.push([
      factor * Math.cos(angle) + randNormal(rng, 0, noise),
      factor * Math.sin(angle) + randNormal(rng, 0, noise),
    ]);
    y.push(1);
  }

  const indices = seededShuffle(
    X.map((_, idx) => idx),
    rng
  );
  return {
    X: indices.map((i) => X[i]),
    y: indices.map((i) => y[i]),
  };
}

/**
 * Generates linearly separable 2D Gaussian blobs with slight noise.
 */
export function makeLinear(nSamples = 400, noise = 0.55, seed = 42): LabeledDataset {
  const rng = createRng(seed);
  const n0 = Math.floor(nSamples / 2);
  const n1 = nSamples - n0;
  const X: number[][] = [];
  const y: number[] = [];

  for (let i = 0; i < n0; i++) {
    X.push([-1.0 + randNormal(rng, 0, noise), -0.8 + randNormal(rng, 0, noise)]);
    y.push(0);
  }
  for (let i = 0; i < n1; i++) {
    X.push([1.0 + randNormal(rng, 0, noise), 0.9 + randNormal(rng, 0, noise)]);
    y.push(1);
  }

  const indices = seededShuffle(
    X.map((_, idx) => idx),
    rng
  );
  return {
    X: indices.map((i) => X[i]),
    y: indices.map((i) => y[i]),
  };
}

export function generateDataset(
  kind: DatasetKind,
  nSamples: number,
  noise: number,
  seed: number
): LabeledDataset {
  if (kind === 'circles') return makeCircles(nSamples, noise, 0.5, seed);
  if (kind === 'linear') return makeLinear(nSamples, Math.max(0.2, noise * 2.1), seed);
  return makeMoons(nSamples, noise, seed);
}

/**
 * Stratified split into train / validation / test sets.
 * Preserves class ratio across all three splits.
 */
export function stratifiedSplit(
  dataset: LabeledDataset,
  trainRatio: number,
  valRatio: number,
  seed = 42
): SplitDataset {
  const rng = createRng(seed);
  const class0: number[] = [];
  const class1: number[] = [];
  dataset.y.forEach((label, idx) => {
    if (label === 0) class0.push(idx);
    else class1.push(idx);
  });

  const splitClass = (indices: number[]) => {
    const shuffled = seededShuffle(indices, rng);
    const nTrain = Math.max(1, Math.round(shuffled.length * trainRatio));
    const nVal = Math.max(1, Math.round(shuffled.length * valRatio));
    const safeTrain = Math.min(nTrain, shuffled.length - 2);
    const safeVal = Math.min(nVal, shuffled.length - safeTrain - 1);
    return {
      train: shuffled.slice(0, safeTrain),
      val: shuffled.slice(safeTrain, safeTrain + safeVal),
      test: shuffled.slice(safeTrain + safeVal),
    };
  };

  const s0 = splitClass(class0);
  const s1 = splitClass(class1);

  const trainIdx = seededShuffle([...s0.train, ...s1.train], rng);
  const valIdx = seededShuffle([...s0.val, ...s1.val], rng);
  const testIdx = seededShuffle([...s0.test, ...s1.test], rng);

  return {
    XTrain: trainIdx.map((i) => dataset.X[i]),
    yTrain: trainIdx.map((i) => dataset.y[i]),
    XVal: valIdx.map((i) => dataset.X[i]),
    yVal: valIdx.map((i) => dataset.y[i]),
    XTest: testIdx.map((i) => dataset.X[i]),
    yTest: testIdx.map((i) => dataset.y[i]),
  };
}

/**
 * Mirrors sklearn.preprocessing.StandardScaler (population std, ddof=0).
 * Always fit ONLY on training data to prevent data leakage.
 */
export function fitStandardScaler(XTrain: number[][]): ScalerState {
  const n = XTrain.length;
  if (n === 0) return { mean: [], std: [], fittedOnCount: 0 };
  const d = XTrain[0].length;
  const mean = new Array(d).fill(0);
  const variance = new Array(d).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) mean[j] += XTrain[i][j];
  }
  for (let j = 0; j < d; j++) mean[j] /= n;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) {
      const diff = XTrain[i][j] - mean[j];
      variance[j] += diff * diff;
    }
  }
  const std = variance.map((v) => {
    const s = Math.sqrt(v / n);
    return s === 0 ? 1 : s;
  });

  return { mean, std, fittedOnCount: n };
}

export function transformWithScaler(X: number[][], scaler: ScalerState): number[][] {
  return X.map((row) => row.map((val, j) => (val - scaler.mean[j]) / scaler.std[j]));
}
