import { createRng, seededShuffle } from './rng';
import { binaryCrossEntropy, sigmoid } from './metrics';

/* ---------------- 1. K-Means ---------------- */
export interface KMeansPoint {
  x: number;
  y: number;
  cluster: number;
}

export interface KMeansState {
  k: number;
  seed: number;
  points: KMeansPoint[];
  centroids: Array<{ x: number; y: number }>;
  step: number;
  phase: 'assign' | 'update';
  inertia: number;
  converged: boolean;
}

function generateClusterPoints(seed: number): KMeansPoint[] {
  const rng = createRng(seed);
  const centers = [
    [-1.6, -1.2],
    [1.6, -1.0],
    [0.1, 1.5],
    [-1.3, 1.2],
  ];
  const pts: KMeansPoint[] = [];
  for (const [cx, cy] of centers) {
    for (let i = 0; i < 18; i++) {
      const a = rng() * 2 * Math.PI;
      const r = Math.sqrt(-2 * Math.log(Math.max(1e-6, rng()))) * 0.48;
      pts.push({
        x: cx + r * Math.cos(a),
        y: cy + r * Math.sin(a),
        cluster: 0,
      });
    }
  }
  return pts;
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function computeInertia(points: KMeansPoint[], centroids: Array<{ x: number; y: number }>): number {
  return points.reduce((acc, p) => {
    const c = centroids[p.cluster];
    return acc + (c ? distSq(p.x, p.y, c.x, c.y) : 0);
  }, 0);
}

export function initKMeans(k = 3, seed = 42): KMeansState {
  const rng = createRng(seed + k * 7);
  const points = generateClusterPoints(seed);
  const picked = seededShuffle(points, rng).slice(0, k);
  const centroids = picked.map((p) => ({ x: p.x, y: p.y }));
  const assigned = points.map((p) => {
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < k; c++) {
      const d = distSq(p.x, p.y, centroids[c].x, centroids[c].y);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return { ...p, cluster: best };
  });
  return {
    k,
    seed,
    points: assigned,
    centroids,
    step: 0,
    phase: 'update',
    inertia: computeInertia(assigned, centroids),
    converged: false,
  };
}

export function stepKMeans(state: KMeansState): KMeansState {
  if (state.converged) return state;

  if (state.phase === 'update') {
    const nextCentroids = state.centroids.map((c, idx) => {
      const members = state.points.filter((p) => p.cluster === idx);
      if (members.length === 0) return c;
      return {
        x: members.reduce((a, p) => a + p.x, 0) / members.length,
        y: members.reduce((a, p) => a + p.y, 0) / members.length,
      };
    });
    const moved = nextCentroids.some(
      (nc, idx) => distSq(nc.x, nc.y, state.centroids[idx].x, state.centroids[idx].y) > 1e-6
    );
    return {
      ...state,
      centroids: nextCentroids,
      step: state.step + 1,
      phase: 'assign',
      inertia: computeInertia(state.points, nextCentroids),
      converged: !moved,
    };
  }

  let changed = false;
  const nextPoints = state.points.map((p) => {
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < state.k; c++) {
      const d = distSq(p.x, p.y, state.centroids[c].x, state.centroids[c].y);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    if (best !== p.cluster) changed = true;
    return { ...p, cluster: best };
  });

  return {
    ...state,
    points: nextPoints,
    step: state.step + 1,
    phase: 'update',
    inertia: computeInertia(nextPoints, state.centroids),
    converged: !changed,
  };
}

/* ---------------- 2. 2D Convolution ---------------- */
export const DEFAULT_IMAGE_6X6: number[][] = [
  [1, 1, 1, 0, 0, 0],
  [1, 2, 1, 0, 0, 0],
  [1, 2, 2, 1, 0, 0],
  [0, 1, 2, 2, 1, 0],
  [0, 0, 1, 2, 1, 1],
  [0, 0, 0, 1, 1, 1],
];

export const KERNEL_PRESETS: Record<string, { label: string; kernel: number[][] }> = {
  edge: {
    label: 'Deteksi Tepi',
    kernel: [
      [-1, -1, -1],
      [-1, 8, -1],
      [-1, -1, -1],
    ],
  },
  vertical: {
    label: 'Tepi Vertikal (Sobel)',
    kernel: [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1],
    ],
  },
  sharpen: {
    label: 'Penajam',
    kernel: [
      [0, -1, 0],
      [-1, 5, -1],
      [0, -1, 0],
    ],
  },
  blur: {
    label: 'Rata-rata Halus',
    kernel: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
  },
};

export interface ConvResult {
  padded: number[][];
  output: number[][];
  outRows: number;
  outCols: number;
  windowProducts: number[][];
  windowSum: number;
  inputRow: number;
  inputCol: number;
}

export function padMatrix(matrix: number[][], padding: number): number[][] {
  if (padding <= 0) return matrix.map((r) => r.slice());
  const rows = matrix.length;
  const cols = matrix[0].length;
  const out: number[][] = [];
  for (let r = 0; r < rows + padding * 2; r++) {
    const row: number[] = [];
    for (let c = 0; c < cols + padding * 2; c++) {
      const sr = r - padding;
      const sc = c - padding;
      if (sr >= 0 && sr < rows && sc >= 0 && sc < cols) row.push(matrix[sr][sc]);
      else row.push(0);
    }
    out.push(row);
  }
  return out;
}

export function computeConvolution(
  image: number[][],
  kernel: number[][],
  stride: number,
  padding: number,
  activeOutRow = 0,
  activeOutCol = 0,
  normalize = false
): ConvResult {
  const padded = padMatrix(image, padding);
  const kSize = kernel.length;
  const outRows = Math.floor((padded.length - kSize) / stride) + 1;
  const outCols = Math.floor((padded[0].length - kSize) / stride) + 1;
  const norm = normalize ? Math.max(1, kernel.flat().reduce((a, b) => a + b, 0)) : 1;

  const output: number[][] = [];
  for (let or = 0; or < outRows; or++) {
    const row: number[] = [];
    for (let oc = 0; oc < outCols; oc++) {
      let sum = 0;
      for (let kr = 0; kr < kSize; kr++) {
        for (let kc = 0; kc < kSize; kc++) {
          sum += padded[or * stride + kr][oc * stride + kc] * kernel[kr][kc];
        }
      }
      row.push(Number((sum / norm).toFixed(2)));
    }
    output.push(row);
  }

  const safeOr = Math.min(Math.max(0, activeOutRow), Math.max(0, outRows - 1));
  const safeOc = Math.min(Math.max(0, activeOutCol), Math.max(0, outCols - 1));
  const inputRow = safeOr * stride;
  const inputCol = safeOc * stride;
  const windowProducts: number[][] = [];
  let windowSum = 0;
  for (let kr = 0; kr < kSize; kr++) {
    const prow: number[] = [];
    for (let kc = 0; kc < kSize; kc++) {
      const prod = padded[inputRow + kr][inputCol + kc] * kernel[kr][kc];
      prow.push(prod);
      windowSum += prod;
    }
    windowProducts.push(prow);
  }

  return {
    padded,
    output,
    outRows,
    outCols,
    windowProducts,
    windowSum: Number((windowSum / norm).toFixed(2)),
    inputRow,
    inputCol,
  };
}

/* ---------------- 3. KNN ---------------- */
export function predictKnnProba(
  point: [number, number],
  XTrain: number[][],
  yTrain: number[],
  k: number
): number {
  const dists = XTrain.map((row, idx) => ({
    d: distSq(point[0], point[1], row[0], row[1]),
    y: yTrain[idx],
  }));
  dists.sort((a, b) => a.d - b.d);
  const topK = dists.slice(0, Math.min(k, dists.length));
  return topK.reduce((acc, item) => acc + item.y, 0) / Math.max(1, topK.length);
}

/* ---------------- 4. Tiny MLP (Forward + Backprop) ---------------- */
export type ActivationKind = 'tanh' | 'relu' | 'sigmoid';

export interface MlpNetwork {
  layerSizes: number[];
  activation: ActivationKind;
  weights: number[][][]; // [layer][out][in]
  biases: number[][]; // [layer][out]
  epoch: number;
  lossHistory: number[];
  valLossHistory: number[];
  lastGradAvg: number[];
}

function act(z: number, kind: ActivationKind): number {
  if (kind === 'tanh') return Math.tanh(z);
  if (kind === 'relu') return z > 0 ? z : 0;
  return sigmoid(z);
}

function actDeriv(z: number, a: number, kind: ActivationKind): number {
  if (kind === 'tanh') return 1 - a * a;
  if (kind === 'relu') return z > 0 ? 1 : 0;
  return a * (1 - a);
}

export function initMlp(
  hiddenLayers: number[],
  activation: ActivationKind = 'tanh',
  seed = 42
): MlpNetwork {
  const rng = createRng(seed);
  const layerSizes = [2, ...hiddenLayers, 1];
  const weights: number[][][] = [];
  const biases: number[][] = [];

  for (let l = 0; l < layerSizes.length - 1; l++) {
    const fanIn = layerSizes[l];
    const fanOut = layerSizes[l + 1];
    const scale = Math.sqrt(2 / (fanIn + fanOut));
    const wMat: number[][] = [];
    const bVec: number[] = [];
    for (let o = 0; o < fanOut; o++) {
      const row: number[] = [];
      for (let i = 0; i < fanIn; i++) {
        row.push((rng() * 2 - 1) * scale * 1.3);
      }
      wMat.push(row);
      bVec.push(0);
    }
    weights.push(wMat);
    biases.push(bVec);
  }

  return {
    layerSizes,
    activation,
    weights,
    biases,
    epoch: 0,
    lossHistory: [],
    valLossHistory: [],
    lastGradAvg: weights.map(() => 0),
  };
}

export function mlpForward(net: MlpNetwork, x: number[]): { zs: number[][]; as: number[][] } {
  const zs: number[][] = [];
  const as: number[][] = [x];
  let curr = x;
  for (let l = 0; l < net.weights.length; l++) {
    const isOutput = l === net.weights.length - 1;
    const zVec: number[] = [];
    const aVec: number[] = [];
    for (let o = 0; o < net.weights[l].length; o++) {
      let z = net.biases[l][o];
      for (let i = 0; i < curr.length; i++) z += net.weights[l][o][i] * curr[i];
      zVec.push(z);
      aVec.push(isOutput ? sigmoid(z) : act(z, net.activation));
    }
    zs.push(zVec);
    as.push(aVec);
    curr = aVec;
  }
  return { zs, as };
}

export function mlpPredictProba(net: MlpNetwork, X: number[][]): number[] {
  return X.map((row) => {
    const { as } = mlpForward(net, row);
    return as[as.length - 1][0];
  });
}

export function trainMlpOneEpoch(
  net: MlpNetwork,
  XTrain: number[][],
  yTrain: number[],
  learningRate: number,
  XVal?: number[][],
  yVal?: number[]
): MlpNetwork {
  const n = XTrain.length;
  const L = net.weights.length;
  const dW = net.weights.map((mat) => mat.map((row) => row.map(() => 0)));
  const dB = net.biases.map((vec) => vec.map(() => 0));

  for (let s = 0; s < n; s++) {
    const { zs, as } = mlpForward(net, XTrain[s]);
    const deltas: number[][] = new Array(L);
    // Output layer BCE + sigmoid simplifies delta to (a - y)
    deltas[L - 1] = [as[L][0] - yTrain[s]];
    for (let l = L - 2; l >= 0; l--) {
      const currDelta: number[] = new Array(net.layerSizes[l + 1]).fill(0);
      for (let i = 0; i < currDelta.length; i++) {
        let sum = 0;
        for (let o = 0; o < net.layerSizes[l + 2]; o++) {
          sum += net.weights[l + 1][o][i] * deltas[l + 1][o];
        }
        currDelta[i] = sum * actDeriv(zs[l][i], as[l + 1][i], net.activation);
      }
      deltas[l] = currDelta;
    }

    for (let l = 0; l < L; l++) {
      for (let o = 0; o < net.weights[l].length; o++) {
        dB[l][o] += deltas[l][o];
        for (let i = 0; i < net.weights[l][o].length; i++) {
          dW[l][o][i] += deltas[l][o] * as[l][i];
        }
      }
    }
  }

  const gradAvgs: number[] = [];
  const nextWeights = net.weights.map((mat, l) => {
    let gSum = 0;
    let gCnt = 0;
    const out = mat.map((row, o) =>
      row.map((w, i) => {
        const g = dW[l][o][i] / n;
        gSum += Math.abs(g);
        gCnt++;
        return w - learningRate * g;
      })
    );
    gradAvgs.push(gCnt > 0 ? gSum / gCnt : 0);
    return out;
  });
  const nextBiases = net.biases.map((vec, l) => vec.map((b, o) => b - learningRate * (dB[l][o] / n)));

  const updated: MlpNetwork = {
    ...net,
    weights: nextWeights,
    biases: nextBiases,
    epoch: net.epoch + 1,
    lastGradAvg: gradAvgs,
    lossHistory: net.lossHistory,
    valLossHistory: net.valLossHistory,
  };

  const tLoss = binaryCrossEntropy(yTrain, mlpPredictProba(updated, XTrain));
  const vLoss = XVal && yVal ? binaryCrossEntropy(yVal, mlpPredictProba(updated, XVal)) : tLoss;
  updated.lossHistory = [...net.lossHistory, tLoss];
  updated.valLossHistory = [...net.valLossHistory, vLoss];
  return updated;
}
