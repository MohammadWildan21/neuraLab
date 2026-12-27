import { binaryCrossEntropy, sigmoid } from './metrics';

export type FeatureDegree = 1 | 2 | 3;

export interface LogRegModel {
  weights: number[];
  bias: number;
  degree: FeatureDegree;
  lambdaL2: number;
  learningRate: number;
  epoch: number;
  trainLossHistory: number[];
  valLossHistory: number[];
  trainAccHistory: number[];
  valAccHistory: number[];
  lastGradNorm: number;
}

export const LOGREG_PSEUDOCODE = [
  'inisialisasi w = 0, b = 0',
  'untuk setiap epoch:',
  '    hitung prediksi ŷ = σ(Xw + b)',
  '    hitung loss train dan val',
  '    hitung gradien dari data train',
  '    perbarui w ← w - α·∂L/∂w, b ← b - α·∂L/∂b',
  'evaluasi sekali pada data test',
];

/**
 * Expands 2D features [x1, x2] to polynomial features of degree 1, 2, or 3.
 * Degree 1 matches PRD Section 10 directly: [x1, x2] (linear boundary).
 * Degree 2/3 lets learners see why non-linear features fit make_moons better.
 */
export function expandFeatures(X: number[][], degree: FeatureDegree): number[][] {
  if (degree === 1) return X;
  return X.map(([x1, x2]) => {
    if (degree === 2) {
      return [x1, x2, x1 * x1, x1 * x2, x2 * x2];
    }
    return [
      x1,
      x2,
      x1 * x1,
      x1 * x2,
      x2 * x2,
      x1 * x1 * x1,
      x1 * x1 * x2,
      x1 * x2 * x2,
      x2 * x2 * x2,
    ];
  });
}

export function featureCount(degree: FeatureDegree): number {
  if (degree === 1) return 2;
  if (degree === 2) return 5;
  return 9;
}

export function initLogRegModel(
  degree: FeatureDegree = 1,
  learningRate = 0.1,
  lambdaL2 = 0
): LogRegModel {
  return {
    weights: new Array(featureCount(degree)).fill(0),
    bias: 0,
    degree,
    lambdaL2,
    learningRate,
    epoch: 0,
    trainLossHistory: [],
    valLossHistory: [],
    trainAccHistory: [],
    valAccHistory: [],
    lastGradNorm: 0,
  };
}

export function predictProba(XExpanded: number[][], weights: number[], bias: number): number[] {
  const out = new Array(XExpanded.length);
  for (let i = 0; i < XExpanded.length; i++) {
    const row = XExpanded[i];
    let z = bias;
    for (let j = 0; j < weights.length; j++) z += row[j] * weights[j];
    out[i] = sigmoid(z);
  }
  return out;
}

export function predictSingle(point: [number, number], weights: number[], bias: number, degree: FeatureDegree): number {
  const expanded = expandFeatures([point], degree)[0];
  let z = bias;
  for (let j = 0; j < weights.length; j++) z += expanded[j] * weights[j];
  return sigmoid(z);
}

function accuracy(yTrue: number[], yProb: number[]): number {
  if (yTrue.length === 0) return 0;
  let ok = 0;
  for (let i = 0; i < yTrue.length; i++) {
    if ((yProb[i] >= 0.5 ? 1 : 0) === yTrue[i]) ok++;
  }
  return ok / yTrue.length;
}

/**
 * Performs one exact full-batch gradient descent epoch on training data ONLY.
 * Mirrors PRD Section 10:
 *   p = 1 / (1 + exp(-(X @ w + b)))
 *   dw = (X.T @ (p - y)) / n + (lambda / n) * w
 *   db = mean(p - y)
 */
export function trainOneEpoch(
  model: LogRegModel,
  XTrainRaw: number[][],
  yTrain: number[],
  XValRaw?: number[][],
  yVal?: number[]
): LogRegModel {
  const XTrain = expandFeatures(XTrainRaw, model.degree);
  const n = XTrain.length;
  const d = model.weights.length;

  const pTrain = predictProba(XTrain, model.weights, model.bias);
  const dw = new Array(d).fill(0);
  let db = 0;

  for (let i = 0; i < n; i++) {
    const err = pTrain[i] - yTrain[i];
    db += err;
    const row = XTrain[i];
    for (let j = 0; j < d; j++) dw[j] += row[j] * err;
  }

  let gradNormSq = 0;
  const nextWeights = new Array(d);
  for (let j = 0; j < d; j++) {
    const g = dw[j] / n + (model.lambdaL2 * model.weights[j]) / n;
    gradNormSq += g * g;
    nextWeights[j] = model.weights[j] - model.learningRate * g;
  }
  const gb = db / n;
  gradNormSq += gb * gb;
  const nextBias = model.bias - model.learningRate * gb;

  const newPTrain = predictProba(XTrain, nextWeights, nextBias);
  const trainLoss = binaryCrossEntropy(yTrain, newPTrain);
  const trainAcc = accuracy(yTrain, newPTrain);

  let valLoss = trainLoss;
  let valAcc = trainAcc;
  if (XValRaw && yVal && XValRaw.length > 0) {
    const XVal = expandFeatures(XValRaw, model.degree);
    const newPVal = predictProba(XVal, nextWeights, nextBias);
    valLoss = binaryCrossEntropy(yVal, newPVal);
    valAcc = accuracy(yVal, newPVal);
  }

  return {
    ...model,
    weights: nextWeights,
    bias: nextBias,
    epoch: model.epoch + 1,
    trainLossHistory: [...model.trainLossHistory, trainLoss],
    valLossHistory: [...model.valLossHistory, valLoss],
    trainAccHistory: [...model.trainAccHistory, trainAcc],
    valAccHistory: [...model.valAccHistory, valAcc],
    lastGradNorm: Math.sqrt(gradNormSq),
  };
}

export function trainEpochs(
  model: LogRegModel,
  epochs: number,
  XTrainRaw: number[][],
  yTrain: number[],
  XValRaw?: number[][],
  yVal?: number[]
): LogRegModel {
  let current = model;
  for (let i = 0; i < epochs; i++) {
    current = trainOneEpoch(current, XTrainRaw, yTrain, XValRaw, yVal);
  }
  return current;
}
