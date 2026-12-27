import { ArrowRight, Check } from 'lucide-react';
import { getMvpLessonsOrdered } from '../data/curriculum';
import { GradientDescentSim } from '../components/simulations/GradientDescentSim';
import { computeCompletionPercent, type ProgressState } from '../lib/progress';
import type { RouteKey } from '../components/Header';

interface BerandaPageProps {
  progress: ProgressState;
  onNavigate: (route: RouteKey, slug?: string) => void;
  onRecordSimRun: (slug: string) => void;
}

export function BerandaPage({ progress, onNavigate, onRecordSimRun }: BerandaPageProps) {
  const mvpLessons = getMvpLessonsOrdered();
  const completionPct = computeCompletionPercent(progress, mvpLessons.length);
  const completedCount = Object.values(progress.lessons).filter((l) => l.completed).length;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-14">
      {/* Hero with live playable simulation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-5 space-y-5 lg:pt-4">
          <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark">
            Catatan lab interaktif · Bahasa Indonesia · Tanpa instalasi
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-lab-text dark:text-white leading-[1.15]">
            Baca rumusnya, geser parameternya, jalankan kodenya di satu tempat.
          </h1>
          <p className="text-base leading-relaxed text-lab-muted dark:text-lab-muted-dark max-w-[52ch]">
            NeuraLab menyatukan intuisi, matematika KaTeX, simulasi deterministik, dan skrip Python (NumPy &amp; scikit-learn) langsung di browser agar setiap angka benar-benar dihitung.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('pelajaran', 'logistic-regression')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-lab-gradient px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
            >
              <span>Mulai Logistic Regression</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lab-evaluasi')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-5 py-2.5 text-sm font-medium text-lab-text dark:text-lab-text-dark hover:bg-lab-surface-subtle dark:hover:bg-lab-surface-subtle-dark"
            >
              Buka Lab Evaluasi
            </button>
          </div>

          <div className="pt-4 border-t border-lab-border dark:border-lab-border-dark space-y-2 max-w-[380px]">
            <div className="flex items-center justify-between text-xs text-lab-muted dark:text-lab-muted-dark">
              <span>Progres MVP tersimpan di browser</span>
              <span className="font-mono font-semibold tabular-nums text-lab-text dark:text-white">
                {completedCount}/{mvpLessons.length} modul ({completionPct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark overflow-hidden">
              <div
                className="h-full bg-lab-gradient transition-all duration-300"
                style={{ width: `${completionPct}%` }}
                role="progressbar"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progres penyelesaian modul MVP"
              />
            </div>
          </div>
        </div>

        {/* Right: Playable hero simulation */}
        <div className="lg:col-span-7 rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-lab-text dark:text-white">
                Simulasi Langsung: Gradient Descent
              </h2>
              <p className="text-xs text-lab-muted dark:text-lab-muted-dark">
                Geser learning rate atau tekan Step untuk melihat arah gradien dan penurunan loss.
              </p>
            </div>
          </div>
          <GradientDescentSim compact onRun={() => onRecordSimRun('matematika')} />
        </div>
      </section>

      {/* Curriculum notebook index */}
      <section className="space-y-6 border-t border-lab-border dark:border-lab-border-dark pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-lab-text dark:text-white">
              6 Modul MVP siap dipelajari
            </h2>
            <p className="mt-1 text-sm text-lab-muted dark:text-lab-muted-dark">
              Setiap modul mengikuti 8 blok seragam: intuisi, teori, matematika, simulasi, algoritma, kode, alur data, dan latihan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('peta-belajar')}
            className="text-sm font-medium text-lab-purple dark:text-[#A58DFF] hover:underline whitespace-nowrap"
          >
            Lihat semua 12 modul →
          </button>
        </div>

        <div className="divide-y divide-lab-border dark:divide-lab-border-dark border-y border-lab-border dark:border-lab-border-dark">
          {mvpLessons.map((lesson) => {
            const done = progress.lessons[lesson.slug]?.completed;
            return (
              <div
                key={lesson.slug}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4"
              >
                <div className="flex items-start gap-4">
                  <span className="font-mono text-xs font-semibold tabular-nums text-lab-muted dark:text-lab-muted-dark w-6 pt-1 shrink-0">
                    {String(lesson.id).padStart(2, '0')}
                  </span>
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-lab-text dark:text-white">
                        {lesson.title}
                      </h3>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#067647] dark:text-[#6EE7B7]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Selesai
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-lab-muted dark:text-lab-muted-dark max-w-[65ch]">
                      {lesson.summary}
                    </p>
                    <p className="text-xs text-lab-muted dark:text-lab-muted-dark">
                      Simulasi: {lesson.simulationLabel} · {lesson.durationMin} menit
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('pelajaran', lesson.slug)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-4 py-2 text-xs font-semibold text-lab-text dark:text-lab-text-dark hover:border-lab-purple shrink-0 self-start sm:self-center"
                >
                  <span>Buka materi</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Flagship two-column workbench guide */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-lab-border dark:border-lab-border-dark pt-10">
        <div className="space-y-2.5">
          <h2 className="text-lg font-bold text-lab-text dark:text-white">
            Lab Train, Validation, Test &amp; Evaluasi
          </h2>
          <p className="text-sm leading-relaxed text-lab-muted dark:text-lab-muted-dark">
            Atur rasio split (misal 60/20/20), latih model di Web Worker, pantau kurva train vs validation untuk mengenali overfitting, kunci konfigurasi terbaik, lalu uji sekali pada data test dengan peringatan jika Anda mengulang tuning.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('lab-evaluasi')}
            className="text-sm font-semibold text-lab-blue dark:text-[#70A7FF] hover:underline"
          >
            Coba Lab Evaluasi →
          </button>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-lg font-bold text-lab-text dark:text-white">
            Code Lab Python di Browser (Pyodide)
          </h2>
          <p className="text-sm leading-relaxed text-lab-muted dark:text-lab-muted-dark">
            Tulis dan jalankan kode NumPy dan scikit-learn di Web Worker tanpa instalasi lokal. Pyodide hanya dimuat saat Code Lab dibuka agar halaman lain tetap ringan. Tersedia tombol Jalankan, Hentikan, dan referensi PyTorch untuk disalin ke Google Colab.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('code-lab')}
            className="text-sm font-semibold text-lab-blue dark:text-[#70A7FF] hover:underline"
          >
            Buka Code Lab →
          </button>
        </div>
      </section>
    </div>
  );
}
