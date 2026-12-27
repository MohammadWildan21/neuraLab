/// <reference lib="webworker" />
import { trainOneEpoch, type LogRegModel } from '../lib/ml/logisticRegression';

export interface EvalWorkerIn {
  type: 'train';
  runId: number;
  model: LogRegModel;
  XTrain: number[][];
  yTrain: number[];
  XVal: number[][];
  yVal: number[];
  epochsToRun: number;
  stepDelayMs?: number;
}

export interface EvalWorkerOut {
  type: 'epoch';
  runId: number;
  model: LogRegModel;
  done: boolean;
}

self.onmessage = async (event: MessageEvent<EvalWorkerIn>) => {
  const { type, runId, XTrain, yTrain, XVal, yVal, epochsToRun, stepDelayMs = 0 } = event.data;
  if (type !== 'train') return;

  let current = event.data.model;
  for (let i = 0; i < epochsToRun; i++) {
    current = trainOneEpoch(current, XTrain, yTrain, XVal, yVal);
    const done = i === epochsToRun - 1;
    // Emit updates at every epoch for small runs, or every 2 epochs for smooth UI
    if (epochsToRun <= 60 || i % 2 === 0 || done) {
      postMessage({ type: 'epoch', runId, model: current, done } satisfies EvalWorkerOut);
    }
    if (stepDelayMs > 0 && !done) {
      await new Promise((r) => setTimeout(r, stepDelayMs));
    }
  }
};
