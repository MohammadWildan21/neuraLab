import { useCallback, useEffect, useState } from 'react';
import { Header, type RouteKey } from './components/Header';
import { BerandaPage } from './pages/BerandaPage';
import { PetaBelajarPage } from './pages/PetaBelajarPage';
import { PelajaranPage } from './pages/PelajaranPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { CodeLabPage } from './pages/CodeLabPage';
import { LabEvaluasiPage } from './pages/LabEvaluasiPage';
import { GlosariumPage } from './pages/GlosariumPage';
import type { SimType } from './data/curriculum';
import { loadProgress, saveProgress, type ProgressState } from './lib/progress';

interface ParsedRoute {
  route: RouteKey;
  param?: string;
}

function parseHash(): ParsedRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (!hash) return { route: 'beranda' };
  const [first, second] = hash.split('/');
  const valid: RouteKey[] = [
    'beranda',
    'peta-belajar',
    'pelajaran',
    'playground',
    'code-lab',
    'lab-evaluasi',
    'glosarium',
  ];
  if (valid.includes(first as RouteKey)) {
    return { route: first as RouteKey, param: second };
  }
  return { route: 'beranda' };
}

export default function App() {
  const [locationState, setLocationState] = useState<ParsedRoute>(() => parseHash());
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [codeSnippet, setCodeSnippet] = useState<{ code: string; title: string } | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setLocationState(parseHash());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        try {
          localStorage.setItem('neuralab_theme', 'dark');
        } catch {
          // ignore
        }
      } else {
        document.documentElement.classList.remove('dark');
        try {
          localStorage.setItem('neuralab_theme', 'light');
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, []);

  const navigate = useCallback((route: RouteKey, param?: string) => {
    const nextHash =
      route === 'beranda'
        ? '#/'
        : param
          ? `#/${route}/${param}`
          : `#/${route}`;
    window.location.hash = nextHash;
    setLocationState({ route, param });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleToggleComplete = useCallback((slug: string, completed: boolean) => {
    setProgress((prev) => {
      const existing = prev.lessons[slug] ?? {
        completed: false,
        quizAnswers: {},
        quizScore: null,
        simulationRan: false,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        lessons: {
          ...prev.lessons,
          [slug]: {
            ...existing,
            completed,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  }, []);

  const handleAnswerQuiz = useCallback(
    (
      slug: string,
      questionId: string,
      optionIndex: number,
      totalQuestions: number,
      correctCount: number
    ) => {
      setProgress((prev) => {
        const existing = prev.lessons[slug] ?? {
          completed: false,
          quizAnswers: {},
          quizScore: null,
          simulationRan: false,
          updatedAt: new Date().toISOString(),
        };
        const nextAnswers = { ...existing.quizAnswers, [questionId]: optionIndex };
        const score = Math.round((correctCount / Math.max(1, totalQuestions)) * 100);
        return {
          ...prev,
          lessons: {
            ...prev.lessons,
            [slug]: {
              ...existing,
              quizAnswers: nextAnswers,
              quizScore: score,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  const handleRecordSimRun = useCallback((slug: string) => {
    setProgress((prev) => {
      const existing = prev.lessons[slug] ?? {
        completed: false,
        quizAnswers: {},
        quizScore: null,
        simulationRan: false,
        updatedAt: new Date().toISOString(),
      };
      if (existing.simulationRan) return prev;
      return {
        ...prev,
        lessons: {
          ...prev.lessons,
          [slug]: {
            ...existing,
            simulationRan: true,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  }, []);

  const handleOpenCodeLabWithCode = useCallback(
    (code: string, title: string) => {
      setCodeSnippet({ code, title });
      navigate('code-lab');
    },
    [navigate]
  );

  return (
    <div className="min-h-screen flex flex-col bg-lab-bg dark:bg-lab-bg-dark text-lab-text dark:text-lab-text-dark">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-lab-purple focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Lewati ke konten utama
      </a>

      <Header
        activeRoute={locationState.route}
        onNavigate={navigate}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      <main id="konten-utama" className="flex-1 min-w-0">
        {locationState.route === 'beranda' && (
          <BerandaPage
            progress={progress}
            onNavigate={navigate}
            onRecordSimRun={handleRecordSimRun}
          />
        )}
        {locationState.route === 'peta-belajar' && (
          <PetaBelajarPage progress={progress} onNavigate={navigate} />
        )}
        {locationState.route === 'pelajaran' && (
          <PelajaranPage
            slug={locationState.param ?? 'logistic-regression'}
            progress={progress}
            onSelectLesson={(slug) => navigate('pelajaran', slug)}
            onToggleComplete={handleToggleComplete}
            onAnswerQuiz={handleAnswerQuiz}
            onRecordSimRun={handleRecordSimRun}
            onOpenCodeLabWithCode={handleOpenCodeLabWithCode}
          />
        )}
        {locationState.route === 'playground' && (
          <PlaygroundPage initialSim={(locationState.param as SimType) || 'gradient-descent'} />
        )}
        {locationState.route === 'code-lab' && (
          <CodeLabPage
            isDark={isDark}
            initialCode={codeSnippet?.code}
            initialTitle={codeSnippet?.title}
            onRunRecorded={() =>
              setProgress((prev) => ({ ...prev, codeLabRuns: prev.codeLabRuns + 1 }))
            }
          />
        )}
        {locationState.route === 'lab-evaluasi' && (
          <LabEvaluasiPage
            onRunRecorded={() =>
              setProgress((prev) => ({ ...prev, evalLabRuns: prev.evalLabRuns + 1 }))
            }
          />
        )}
        {locationState.route === 'glosarium' && <GlosariumPage onNavigate={navigate} />}
      </main>

      <footer className="border-t border-lab-border dark:border-lab-border-dark mt-12">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-lab-muted dark:text-lab-muted-dark">
          <p>NeuraLab · Catatan lab Machine Learning &amp; Deep Learning berbahasa Indonesia.</p>
          <p>Progres tersimpan lokal di browser Anda.</p>
        </div>
      </footer>
    </div>
  );
}
