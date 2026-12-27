const STORAGE_KEY = 'neuralab_progress_v1';

export interface LessonProgress {
  completed: boolean;
  quizAnswers: Record<string, number>;
  quizScore: number | null;
  simulationRan: boolean;
  updatedAt: string;
}

export interface ProgressState {
  lessons: Record<string, LessonProgress>;
  codeLabRuns: number;
  evalLabRuns: number;
}

export function emptyProgress(): ProgressState {
  return {
    lessons: {},
    codeLabRuns: 0,
    evalLabRuns: 0,
  };
}

export function loadProgress(): ProgressState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return emptyProgress();
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      lessons: parsed.lessons && typeof parsed.lessons === 'object' ? parsed.lessons : {},
      codeLabRuns: typeof parsed.codeLabRuns === 'number' ? parsed.codeLabRuns : 0,
      evalLabRuns: typeof parsed.evalLabRuns === 'number' ? parsed.evalLabRuns : 0,
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function computeCompletionPercent(state: ProgressState, totalMvpModules: number): number {
  if (totalMvpModules <= 0) return 0;
  const done = Object.values(state.lessons).filter((l) => l.completed).length;
  return Math.min(100, Math.round((done / totalMvpModules) * 100));
}
