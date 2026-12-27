import { ArrowRight, Check } from 'lucide-react';
import { CURRICULUM_OVERVIEW, MVP_LESSONS } from '../data/curriculum';
import { computeCompletionPercent, type ProgressState } from '../lib/progress';
import type { RouteKey } from '../components/Header';

interface PetaBelajarPageProps {
  progress: ProgressState;
  onNavigate: (route: RouteKey, slug?: string) => void;
}

export function PetaBelajarPage({ progress, onNavigate }: PetaBelajarPageProps) {
  const completionPct = computeCompletionPercent(progress, MVP_LESSONS.length);
  const completedCount = Object.values(progress.lessons).filter((l) => l.completed).length;

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="space-y-3 border-b border-lab-border dark:border-lab-border-dark pb-6">
        <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark">
          Kurikulum 12 modul · 6 modul MVP aktif · 6 modul Fase 2
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-lab-text dark:text-white">
          Peta Belajar Machine Learning &amp; Deep Learning
        </h1>
        <p className="text-sm sm:text-base text-lab-muted dark:text-lab-muted-dark max-w-[68ch]">
          Progres Anda disimpan lokal di browser. Mulai dari konsep dasar hingga evaluasi model jujur menggunakan split train, validation, dan test.
        </p>

        <div className="max-w-md pt-2 space-y-1.5">
          <div className="flex justify-between text-xs text-lab-muted dark:text-lab-muted-dark">
            <span>Progres modul MVP</span>
            <span className="font-mono font-semibold tabular-nums text-lab-text dark:text-white">
              {completedCount}/{MVP_LESSONS.length} selesai ({completionPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark overflow-hidden">
            <div
              className="h-full bg-lab-gradient transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left border-collapse">
          <thead>
            <tr className="border-b border-lab-border dark:border-lab-border-dark text-xs font-semibold text-lab-muted dark:text-lab-muted-dark">
              <th className="py-3 pr-4">Modul</th>
              <th className="py-3 pr-4">Isi materi</th>
              <th className="py-3 pr-4">Simulasi</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lab-border dark:divide-lab-border-dark text-sm">
            {CURRICULUM_OVERVIEW.map((mod) => {
              const isMvp = mod.phase === 'mvp';
              const done = isMvp && progress.lessons[mod.slug]?.completed;
              const quizScore = progress.lessons[mod.slug]?.quizScore;
              return (
                <tr key={mod.id} className="align-top">
                  <td className="py-4 pr-4 font-medium text-lab-text dark:text-white whitespace-nowrap">
                    <span className="font-mono text-xs text-lab-muted dark:text-lab-muted-dark mr-2 tabular-nums">
                      {String(mod.id).padStart(2, '0')}
                    </span>
                    {mod.title}
                  </td>
                  <td className="py-4 pr-4 text-lab-muted dark:text-lab-muted-dark">{mod.topics}</td>
                  <td className="py-4 pr-4 text-lab-muted dark:text-lab-muted-dark">{mod.simName}</td>
                  <td className="py-4 pr-4 text-xs whitespace-nowrap">
                    {done ? (
                      <span className="inline-flex items-center gap-1 font-medium text-[#067647] dark:text-[#6EE7B7]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Selesai{quizScore !== null && quizScore !== undefined ? ` (${quizScore}%)` : ''}
                      </span>
                    ) : isMvp ? (
                      <span className="text-lab-text dark:text-lab-text-dark">Tersedia (MVP)</span>
                    ) : (
                      <span className="text-lab-muted dark:text-lab-muted-dark">Fase 2</span>
                    )}
                  </td>
                  <td className="py-4 text-right whitespace-nowrap">
                    {isMvp ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('pelajaran', mod.slug)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-3 py-1.5 text-xs font-semibold text-lab-text dark:text-lab-text-dark hover:border-lab-purple"
                      >
                        <span>Pelajari</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : mod.simType ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('playground', mod.simType)}
                        className="text-xs font-medium text-lab-blue dark:text-[#70A7FF] hover:underline"
                      >
                        Coba simulasi →
                      </button>
                    ) : (
                      <span className="text-xs text-lab-muted dark:text-lab-muted-dark">Segera hadir</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
