import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from './rng';
import {
  makeMoons,
  stratifiedSplit,
  fitStandardScaler,
  transformWithScaler,
} from './datasets';
import {
  binaryCrossEntropy,
  computeConfusionMatrix,
  precisionScore,
  recallScore,
  f1Score,
  accuracyScore,
  computeRocCurve,
  computeRocAuc,
  buildClassificationReport,
  mae,
  rmse,
  r2Score,
} from './metrics';
import {
  initGdState,
  stepGd,
  gdGrad,
  deterministicStartW,
} from './gradientDescent';
import {
  initLogRegModel,
  trainEpochs,
  predictProba,
  expandFeatures,
} from './logisticRegression';
import {
  initKMeans,
  stepKMeans,
  computeConvolution,
  KERNEL_PRESETS,
  initMlp,
  trainMlpOneEpoch,
} from './simulations';

function approx(actual: number, expected: number, tol = 1e-6, label = '') {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label} expected ${expected} ± ${tol}, got ${actual}`
  );
}

test('RNG dan simulasi bersifat deterministik untuk seed yang sama', () => {
  const r1 = createRng(42);
  const r2 = createRng(42);
  for (let i = 0; i < 10; i++) {
    assert.equal(r1(), r2());
  }
  assert.equal(deterministicStartW(42, 'convex'), deterministicStartW(42, 'convex'));
  assert.deepEqual(makeMoons(120, 0.25, 42), makeMoons(120, 0.25, 42));
});

test('StandardScaler hanya di-fit pada data train (tanpa data leakage)', () => {
  const ds = makeMoons(600, 0.25, 42);
  const split = stratifiedSplit(ds, 0.6, 0.2, 42);
  assert.equal(split.XTrain.length, 360);
  assert.equal(split.XVal.length, 120);
  assert.equal(split.XTest.length, 120);

  const scaler = fitStandardScaler(split.XTrain);
  assert.equal(scaler.fittedOnCount, 360);

  const XTrScaled = transformWithScaler(split.XTrain, scaler);
  const mean0 = XTrScaled.reduce((a, r) => a + r[0], 0) / XTrScaled.length;
  const std0 = Math.sqrt(
    XTrScaled.reduce((a, r) => a + (r[0] - mean0) ** 2, 0) / XTrScaled.length
  );
  approx(mean0, 0, 1e-9, 'train mean0');
  approx(std0, 1, 1e-9, 'train std0');

  // Verify validation mean is NOT forced to exactly 0 (proving scaler wasn't refit on val)
  const XValScaled = transformWithScaler(split.XVal, scaler);
  const valMean0 = XValScaled.reduce((a, r) => a + r[0], 0) / XValScaled.length;
  assert.ok(Math.abs(valMean0) > 1e-4, 'val mean must reflect train scaler, not refit');
});

test('Gradient Descent menurunkan loss dan sinkron dengan pseudocode', () => {
  let state = initGdState(-2.5, 0.25, 'convex', 42);
  assert.equal(state.activeLine, 0);
  const initialLoss = state.currentLoss;

  for (let i = 0; i < 25; i++) {
    state = stepGd(state);
  }
  assert.ok(state.currentLoss < initialLoss, 'loss must decrease');
  approx(state.currentW, 1.5, 0.05, 'converged near minimum w=1.5');
  assert.ok(Math.abs(gdGrad(state.currentW, 'convex')) < 0.06);
  assert.ok([4, 5].includes(state.activeLine));

  // Divergence guard with huge learning rate
  let divergedState = initGdState(-2.5, 5.0, 'convex', 42);
  for (let i = 0; i < 5; i++) divergedState = stepGd(divergedState);
  assert.equal(divergedState.diverged, true);
});

test('Metrik klasifikasi cocok persis dengan definisi scikit-learn', () => {
  // Reference vector verified against sklearn.metrics definitions:
  // y_true = [0, 0, 1, 1, 1, 0, 1, 0]
  // y_prob = [0.1, 0.4, 0.35, 0.8, 0.9, 0.6, 0.7, 0.2]
  // threshold = 0.5 -> y_pred = [0, 0, 0, 1, 1, 1, 1, 0]
  // TN=3, FP=1, FN=1, TP=3
  const yTrue = [0, 0, 1, 1, 1, 0, 1, 0];
  const yProb = [0.1, 0.4, 0.35, 0.8, 0.9, 0.6, 0.7, 0.2];
  const yPred = yProb.map((p) => (p >= 0.5 ? 1 : 0));

  const cm = computeConfusionMatrix(yTrue, yPred);
  assert.deepEqual(cm, { tn: 3, fp: 1, fn: 1, tp: 3 });
  approx(accuracyScore(cm), 0.75, 1e-12, 'accuracy');
  approx(precisionScore(cm), 0.75, 1e-12, 'precision');
  approx(recallScore(cm), 0.75, 1e-12, 'recall');
  approx(f1Score(cm), 0.75, 1e-12, 'f1');

  // Exact ROC-AUC: pairs sorted desc by score:
  // (0.9,1), (0.8,1), (0.7,1), (0.6,0), (0.4,0), (0.35,1), (0.2,0), (0.1,0)
  // Concordant pairs = 3*4 + 1*2 = 14 out of 4*4 = 16 -> AUC = 14/16 = 0.875
  const auc = computeRocAuc(yTrue, yProb);
  approx(auc, 0.875, 1e-12, 'roc_auc');

  const roc = computeRocCurve(yTrue, yProb);
  assert.equal(roc[0].fpr, 0);
  assert.equal(roc[0].tpr, 0);
  assert.equal(roc[roc.length - 1].fpr, 1);
  assert.equal(roc[roc.length - 1].tpr, 1);

  const report = buildClassificationReport(yTrue, yProb, 0.5);
  assert.equal(report.length, 4);
  assert.equal(report[3].support, 8);
  approx(report[2].f1, 0.75, 1e-12, 'macro f1');
});

test('Log loss dengan tied scores ROC AUC dan metrik regresi cocok dengan sklearn', () => {
  // Tie test: [0, 1, 0, 1] with scores [0.5, 0.5, 0.5, 0.5] -> AUC = 0.5
  approx(computeRocAuc([0, 1, 0, 1], [0.5, 0.5, 0.5, 0.5]), 0.5, 1e-12, 'tied auc');

  // Binary cross entropy check: y=[1, 0], p=[0.8, 0.2] -> -mean(log(0.8), log(0.8)) = -log(0.8)
  approx(binaryCrossEntropy([1, 0], [0.8, 0.2]), -Math.log(0.8), 1e-12, 'log_loss');

  // Regression metrics: y_true = [3, -0.5, 2, 7], y_pred = [2.5, 0.0, 2, 8]
  // sklearn docs exact values: MAE=0.5, R2=0.9486081370449679
  const yt = [3, -0.5, 2, 7];
  const yp = [2.5, 0.0, 2, 8];
  approx(mae(yt, yp), 0.5, 1e-12, 'MAE');
  approx(rmse(yt, yp), Math.sqrt(0.375), 1e-12, 'RMSE');
  approx(r2Score(yt, yp), 0.9486081370449679, 1e-12, 'R2');
});

test('Logistic Regression menurunkan train loss pada make_moons (degree 1 dan 3)', () => {
  const ds = makeMoons(240, 0.2, 42);
  const split = stratifiedSplit(ds, 0.6, 0.2, 42);
  const scaler = fitStandardScaler(split.XTrain);
  const XTr = transformWithScaler(split.XTrain, scaler);
  const XVal = transformWithScaler(split.XVal, scaler);

  const m1 = trainEpochs(initLogRegModel(1, 0.1, 0), 120, XTr, split.yTrain, XVal, split.yVal);
  assert.ok(
    m1.trainLossHistory[m1.trainLossHistory.length - 1] < m1.trainLossHistory[0],
    'degree 1 train loss must decrease'
  );

  const m3 = trainEpochs(initLogRegModel(3, 0.3, 0), 150, XTr, split.yTrain, XVal, split.yVal);
  const p3 = predictProba(expandFeatures(XVal, 3), m3.weights, m3.bias);
  const acc3 = p3.filter((p, i) => (p >= 0.5 ? 1 : 0) === split.yVal[i]).length / p3.length;
  assert.ok(acc3 > 0.85, `expected degree 3 val accuracy > 0.85, got ${acc3}`);
});

test('K-Means, Konvolusi 3x3, dan Tiny MLP berjalan benar', () => {
  let km = initKMeans(3, 42);
  const initInertia = km.inertia;
  for (let i = 0; i < 12; i++) km = stepKMeans(km);
  assert.ok(km.inertia <= initInertia, 'K-Means inertia must not increase');

  const conv = computeConvolution(
    [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ],
    KERNEL_PRESETS.vertical.kernel,
    1,
    0
  );
  // [-1*1 + 0*2 + 1*3] + [-2*4 + 0*5 + 2*6] + [-1*7 + 0*8 + 1*9] = 2 + 4 + 2 = 8
  assert.equal(conv.outRows, 1);
  assert.equal(conv.outCols, 1);
  assert.equal(conv.output[0][0], 8);

  let net = initMlp([4], 'tanh', 42);
  const ds = makeMoons(80, 0.15, 42);
  const scaler = fitStandardScaler(ds.X);
  const Xs = transformWithScaler(ds.X, scaler);
  for (let i = 0; i < 30; i++) net = trainMlpOneEpoch(net, Xs, ds.y, 0.4);
  assert.ok(net.lossHistory[net.lossHistory.length - 1] < net.lossHistory[0], 'MLP loss decreases');
});
