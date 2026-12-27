/**
 * Classification & regression evaluation metrics matching scikit-learn definitions exactly.
 */

export interface ConfusionMatrix {
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}

export interface ClassificationMetrics {
  matrix: ConfusionMatrix;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  fpr: number;
  tpr: number;
  logLoss: number;
  supportPos: number;
  supportNeg: number;
}

export interface RocPoint {
  threshold: number;
  fpr: number;
  tpr: number;
}

export function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

/**
 * Binary Cross-Entropy (Log Loss) with clip eps=1e-9 matching PRD Section 10.
 */
export function binaryCrossEntropy(yTrue: number[], yProb: number[], eps = 1e-9): number {
  if (yTrue.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < yTrue.length; i++) {
    const p = Math.min(1 - eps, Math.max(eps, yProb[i]));
    const y = yTrue[i];
    sum += y * Math.log(p) + (1 - y) * Math.log(1 - p);
  }
  return -sum / yTrue.length;
}

/**
 * Exact 2x2 binary confusion matrix matching sklearn.metrics.confusion_matrix(y_true, y_pred).
 * Layout: [[TN, FP], [FN, TP]]
 */
export function computeConfusionMatrix(yTrue: number[], yPred: number[]): ConfusionMatrix {
  let tn = 0;
  let fp = 0;
  let fn = 0;
  let tp = 0;
  for (let i = 0; i < yTrue.length; i++) {
    const actual = yTrue[i] >= 0.5 ? 1 : 0;
    const pred = yPred[i] >= 0.5 ? 1 : 0;
    if (actual === 0 && pred === 0) tn++;
    else if (actual === 0 && pred === 1) fp++;
    else if (actual === 1 && pred === 0) fn++;
    else tp++;
  }
  return { tn, fp, fn, tp };
}

export function precisionScore(cm: ConfusionMatrix): number {
  const denom = cm.tp + cm.fp;
  return denom === 0 ? 0 : cm.tp / denom;
}

export function recallScore(cm: ConfusionMatrix): number {
  const denom = cm.tp + cm.fn;
  return denom === 0 ? 0 : cm.tp / denom;
}

export function f1Score(cm: ConfusionMatrix): number {
  const p = precisionScore(cm);
  const r = recallScore(cm);
  return p + r === 0 ? 0 : (2 * p * r) / (p + r);
}

export function accuracyScore(cm: ConfusionMatrix): number {
  const total = cm.tn + cm.fp + cm.fn + cm.tp;
  return total === 0 ? 0 : (cm.tp + cm.tn) / total;
}

export function evaluateAtThreshold(
  yTrue: number[],
  yProb: number[],
  threshold: number
): ClassificationMetrics {
  const yPred = yProb.map((p) => (p >= threshold ? 1 : 0));
  const matrix = computeConfusionMatrix(yTrue, yPred);
  const pos = matrix.tp + matrix.fn;
  const neg = matrix.tn + matrix.fp;
  return {
    matrix,
    accuracy: accuracyScore(matrix),
    precision: precisionScore(matrix),
    recall: recallScore(matrix),
    f1: f1Score(matrix),
    fpr: neg === 0 ? 0 : matrix.fp / neg,
    tpr: pos === 0 ? 0 : matrix.tp / pos,
    logLoss: binaryCrossEntropy(yTrue, yProb),
    supportPos: pos,
    supportNeg: neg,
  };
}

/**
 * Exact ROC curve matching sklearn.metrics.roc_curve(y_true, y_score).
 * Groups tied scores together before recording (FPR, TPR) points.
 */
export function computeRocCurve(yTrue: number[], yProb: number[]): RocPoint[] {
  const totalPos = yTrue.reduce((acc, y) => acc + (y >= 0.5 ? 1 : 0), 0);
  const totalNeg = yTrue.length - totalPos;
  if (totalPos === 0 || totalNeg === 0) {
    return [
      { threshold: Infinity, fpr: 0, tpr: 0 },
      { threshold: 0, fpr: 1, tpr: 1 },
    ];
  }

  const pairs = yTrue
    .map((y, i) => ({ y: y >= 0.5 ? 1 : 0, p: yProb[i] }))
    .sort((a, b) => b.p - a.p);

  const points: RocPoint[] = [{ threshold: Infinity, fpr: 0, tpr: 0 }];
  let tp = 0;
  let fp = 0;

  let i = 0;
  while (i < pairs.length) {
    const currentScore = pairs[i].p;
    while (i < pairs.length && pairs[i].p === currentScore) {
      if (pairs[i].y === 1) tp++;
      else fp++;
      i++;
    }
    points.push({
      threshold: currentScore,
      fpr: fp / totalNeg,
      tpr: tp / totalPos,
    });
  }

  return points;
}

/**
 * Trapezoidal AUC matching sklearn.metrics.auc(fpr, tpr) / roc_auc_score.
 */
export function computeRocAuc(yTrue: number[], yProb: number[]): number {
  const roc = computeRocCurve(yTrue, yProb);
  let area = 0;
  for (let i = 1; i < roc.length; i++) {
    area += (roc[i].fpr - roc[i - 1].fpr) * ((roc[i].tpr + roc[i - 1].tpr) / 2);
  }
  return area;
}

export function mae(yTrue: number[], yPred: number[]): number {
  if (yTrue.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < yTrue.length; i++) sum += Math.abs(yTrue[i] - yPred[i]);
  return sum / yTrue.length;
}

export function rmse(yTrue: number[], yPred: number[]): number {
  if (yTrue.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < yTrue.length; i++) {
    const d = yTrue[i] - yPred[i];
    sum += d * d;
  }
  return Math.sqrt(sum / yTrue.length);
}

export function r2Score(yTrue: number[], yPred: number[]): number {
  if (yTrue.length === 0) return 0;
  const mean = yTrue.reduce((a, b) => a + b, 0) / yTrue.length;
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < yTrue.length; i++) {
    const diff = yTrue[i] - yPred[i];
    const dev = yTrue[i] - mean;
    ssRes += diff * diff;
    ssTot += dev * dev;
  }
  if (ssTot === 0) return ssRes === 0 ? 1 : 0;
  return 1 - ssRes / ssTot;
}

/**
 * Computes sklearn-compatible classification_report rows for class 0, class 1, macro avg, weighted avg.
 */
export interface ClassificationReportRow {
  label: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export function buildClassificationReport(yTrue: number[], yProb: number[], threshold: number): ClassificationReportRow[] {
  const m = evaluateAtThreshold(yTrue, yProb, threshold);
  const { tn, fp, fn, tp } = m.matrix;

  const p0 = tn + fn === 0 ? 0 : tn / (tn + fn);
  const r0 = tn + fp === 0 ? 0 : tn / (tn + fp);
  const f10 = p0 + r0 === 0 ? 0 : (2 * p0 * r0) / (p0 + r0);
  const s0 = tn + fp;

  const p1 = m.precision;
  const r1 = m.recall;
  const f11 = m.f1;
  const s1 = tp + fn;

  const total = s0 + s1;
  const safeTotal = total === 0 ? 1 : total;

  return [
    { label: 'Kelas 0', precision: p0, recall: r0, f1: f10, support: s0 },
    { label: 'Kelas 1', precision: p1, recall: r1, f1: f11, support: s1 },
    {
      label: 'Rata-rata makro',
      precision: (p0 + p1) / 2,
      recall: (r0 + r1) / 2,
      f1: (f10 + f11) / 2,
      support: total,
    },
    {
      label: 'Rata-rata tertimbang',
      precision: (p0 * s0 + p1 * s1) / safeTotal,
      recall: (r0 * s0 + r1 * s1) / safeTotal,
      f1: (f10 * s0 + f11 * s1) / safeTotal,
      support: total,
    },
  ];
}
