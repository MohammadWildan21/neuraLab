import { useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';
import { getLessonBySlug, getMvpLessonsOrdered, type LessonData } from '../data/curriculum';
import { MathTex } from '../components/MathTex';
import { GradientDescentSim } from '../components/simulations/GradientDescentSim';
import { DecisionBoundarySim } from '../components/simulations/DecisionBoundarySim';
import { NetworkPlaygroundSim } from '../components/simulations/NetworkPlaygroundSim';
import { KMeansSim } from '../components/simulations/KMeansSim';
import { ThresholdSim } from '../components/simulations/ThresholdSim';
import type { ProgressState } from '../lib/progress';

interface PelajaranPageProps {
  slug: string;
  progress: ProgressState;
  onSelectLesson: (slug: string) => void;
  onToggleComplete: (slug: string, completed: boolean) => void;
  onAnswerQuiz: (slug: string, questionId: string, optionIndex: number, totalQuestions: number, correctCount: number) => void;
  onRecordSimRun: (slug: string) => void;
  onOpenCodeLabWithCode: (code: string, title: string) => void;
}

export function PelajaranPage({
  slug,
  progress,
  onSelectLesson,
  onToggleComplete,
  onAnswerQuiz,
  onRecordSimRun,
  onOpenCodeLabWithCode,
}: PelajaranPageProps) {
  const lessons = getMvpLessonsOrdered();
  const lesson: LessonData = getLessonBySlug(slug) ?? getLessonBySlug('logistic-regression')!;
  const lessonProgress = progress.lessons[lesson.slug];

  const [activeCodeLine, setActiveCodeLine] = useState(0);
  const [codeTab, setCodeTab] = useState<'numpy' | 'sklearn' | 'pytorch'>('numpy');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  const renderSimulation = (compact: boolean) => {
    const onRun = () => onRecordSimRun(lesson.slug);
    switch (lesson.simulationType) {
      case 'decision-boundary':
        return <DecisionBoundarySim compact={compact} onActiveLineChange={setActiveCodeLine} onRun={onRun} />;
      case 'network-playground':
        return <NetworkPlaygroundSim compact={compact} onActiveLineChange={setActiveCodeLine} onRun={onRun} />;
      case 'kmeans':
        return <KMeansSim onRun={onRun} />;
      case 'threshold':
        return <ThresholdSim />;
      case 'gradient-descent':
      default:
        return (
          <GradientDescentSim
            compact={compact}
            onActiveLineChange={setActiveCodeLine}
            onRun={onRun}
            hidePseudocode={compact}
          />
        );
    }
  };

  const currentCode =
    codeTab === 'numpy' ? lesson.code.numpy : codeTab === 'sklearn' ? lesson.code.sklearn : lesson.code.pytorchRef;

  const isCompleted = Boolean(lessonProgress?.completed);
  const quizAnswers = lessonProgress?.quizAnswers ?? {};

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      {/* Three-column desktop layout per PRD Section 11: sidebar modul | materi tengah | simulasi sticky kanan */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_360px] gap-6 xl:gap-8 items-start">
        {/* Column 1: Left module sidebar */}
        <aside
          aria-label="Daftar modul"
          className="lg:sticky lg:top-20 rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-3"
        >
          <h2 className="px-2 pb-2 text-xs font-semibold text-lab-muted dark:text-lab-muted-dark border-b border-lab-border dark:border-lab-border-dark mb-2">
            Modul Pelajaran (MVP)
          </h2>
          <nav aria-label="Pilih pelajaran">
            <ul className="space-y-1">
              {lessons.map((item) => {
                const active = item.slug === lesson.slug;
                const done = progress.lessons[item.slug]?.completed;
                return (
                  <li key={item.slug}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLesson(item.slug);
                        setActiveCodeLine(0);
                        setCodeTab('numpy');
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#6D4AFF]/10 dark:bg-[#6D4AFF]/20 text-lab-purple dark:text-[#C4B5FD]'
                          : 'text-lab-text dark:text-lab-text-dark hover:bg-lab-surface-subtle dark:hover:bg-lab-surface-subtle-dark'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono text-lab-muted dark:text-lab-muted-dark mr-1.5 tabular-nums">
                          {item.id}.
                        </span>
                        {item.shortTitle}
                      </span>
                      {done && (
                        <Check
                          className="h-3.5 w-3.5 text-[#067647] dark:text-[#6EE7B7] shrink-0"
                          aria-label="Selesai"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Compact jump links for the 8 blocks */}
          <div className="hidden lg:block mt-4 pt-3 border-t border-lab-border dark:border-lab-border-dark px-2">
            <p className="text-xs font-semibold text-lab-muted dark:text-lab-muted-dark mb-1.5">
              8 Blok Pelajaran
            </p>
            <ol className="text-xs text-lab-muted dark:text-lab-muted-dark space-y-1">
              <li><a href="#blok-intuisi" className="hover:text-lab-text dark:hover:text-white">1. Intuisi</a></li>
              <li><a href="#blok-teori" className="hover:text-lab-text dark:hover:text-white">2. Teori</a></li>
              <li><a href="#blok-matematika" className="hover:text-lab-text dark:hover:text-white">3. Matematika</a></li>
              <li><a href="#blok-simulasi" className="hover:text-lab-text dark:hover:text-white">4. Simulasi</a></li>
              <li><a href="#blok-algoritma" className="hover:text-lab-text dark:hover:text-white">5. Algoritma</a></li>
              <li><a href="#blok-kode" className="hover:text-lab-text dark:hover:text-white">6. Kode</a></li>
              <li><a href="#blok-alur-data" className="hover:text-lab-text dark:hover:text-white">7. Alur data</a></li>
              <li><a href="#blok-latihan" className="hover:text-lab-text dark:hover:text-white">8. Latihan</a></li>
            </ol>
          </div>
        </aside>

        {/* Column 2: Center 8-block MDX-style lesson article */}
        <article className="min-w-0 space-y-10">
          <header className="space-y-2 border-b border-lab-border dark:border-lab-border-dark pb-6">
            <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark">
              Modul {lesson.id} · {lesson.durationMin} menit · Simulasi {lesson.simulationLabel}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-lab-text dark:text-white">
              {lesson.title}
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-lab-muted dark:text-lab-muted-dark">
              {lesson.summary}
            </p>
          </header>

          {/* Block 1: Intuisi */}
          <section id="blok-intuisi" className="space-y-3 scroll-mt-20">
            <h2 className="text-lg font-bold text-lab-text dark:text-white">1. Intuisi</h2>
            <p className="text-[15px] leading-[1.7] text-lab-text dark:text-lab-text-dark max-w-[68ch]">
              {lesson.intuition}
            </p>
          </section>

          {/* Block 2: Teori */}
          <section id="blok-teori" className="space-y-4 scroll-mt-20 border-t border-lab-border dark:border-lab-border-dark pt-8">
            <h2 className="text-lg font-bold text-lab-text dark:text-white">2. Teori</h2>
            <p className="text-[15px] leading-[1.7] text-lab-text dark:text-lab-text-dark max-w-[68ch]">
              {lesson.theory.definition}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4">
                <h3 className="text-sm font-semibold text-[#067647] dark:text-[#6EE7B7] mb-2">Kapan dipakai</h3>
                <ul className="space-y-1.5 text-sm text-lab-muted dark:text-lab-muted-dark list-disc list-inside">
                  {lesson.theory.whenToUse.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4">
                <h3 className="text-sm font-semibold text-[#B42318] dark:text-[#FCA5A5] mb-2">Kapan tidak dipakai</h3>
                <ul className="space-y-1.5 text-sm text-lab-muted dark:text-lab-muted-dark list-disc list-inside">
                  {lesson.theory.whenNotToUse.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Block 3: Matematika (KaTeX) */}
          <section id="blok-matematika" className="space-y-4 scroll-mt-20 border-t border-lab-border dark:border-lab-border-dark pt-8">
            <h2 className="text-lg font-bold text-lab-text dark:text-white">3. Matematika</h2>
            <div className="space-y-4">
              {lesson.math.formulas.map((f, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4"
                >
                  <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark mb-1">
                    {f.label}
                  </p>
                  <MathTex latex={f.latex} display />
                  <ul className="mt-2 pt-2 border-t border-lab-border dark:border-lab-border-dark flex flex-wrap gap-x-5 gap-y-1 text-xs text-lab-muted dark:text-lab-muted-dark">
                    {f.symbols.map((s, si) => (
                      <li key={si} className="inline-flex items-baseline gap-1.5">
                        <MathTex latex={s.symbol} className="font-semibold text-lab-text dark:text-white" />
                        <span>= {s.meaning}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark p-4 space-y-1.5">
              <h3 className="text-sm font-semibold text-lab-text dark:text-white">Contoh hitung angka kecil</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm text-lab-text dark:text-lab-text-dark">
                {lesson.math.workedExample.map((step, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Block 4: Simulasi (mobile inline; desktop mirrored in sticky right panel) */}
          <section id="blok-simulasi" className="space-y-3 scroll-mt-20 border-t border-lab-border dark:border-lab-border-dark pt-8">
            <h2 className="text-lg font-bold text-lab-text dark:text-white">4. Simulasi</h2>
            <p className="text-sm text-lab-muted dark:text-lab-muted-dark">
              Pada layar desktop, panel simulasi menempel di kolom kanan agar bisa dimainkan sambil membaca rumus dan pseudocode.
            </p>
            <div className="lg:hidden rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4">
              {renderSimulation(true)}
            </div>
          </section>

          {/* Block 5: Algoritma (pseudocode disorot sinkron) */}
          <section id="blok-algoritma" className="space-y-3 scroll-mt-20 border-t border-lab-border dark:border-lab-border-dark pt-8">
            <h2 className="text-lg font-bold text-lab-text dark:text-white">5. Algoritma</h2>
            <p className="text-sm text-lab-muted dark:text-lab-muted-dark">
              Baris yang disorot ikut berubah saat simulasi dijalankan atau dilangkahkan.
            </p>
            <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-[#121325] p-3">
              <ol className="font-mono text-xs sm:text-[13px] leading-relaxed space-y-0.5 overflow-x-auto">
                {lesson.pseudocode.map((line, idx) => {
                  const active = activeCodeLine === idx;
                  return (
                    <li
                      key={idx}
                      className={`rounded px-2.5 py-1 whitespace-pre transition-colors ${
                        active
                          ? 'bg-[#6D4AFF]/15 dark:bg-[#6D4AFF]/25 text-lab-text dark:text-white font-semibold'
                          : 'text-lab-muted dark:text-lab-muted-dark'
                      }`}
                    >
                      {line}
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>

          {/* Block 6: Kode (NumPy / scikit-learn / PyTorch referensi) */}
          <section id="blok-kode" className="space-y-3 scroll-mt-20 border-t border-lab-border dark:border-lab-border-dark pt-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-lab-text dark:text-white">6. Kode</h2>
              <div className="flex items-center gap-1 rounded-lg bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark p-1">
                <button
                  type="button"
                  onClick={() => setCodeTab('numpy')}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    codeTab === 'numpy'
                      ? 'bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-white shadow-sm'
                      : 'text-lab-muted dark:text-lab-muted-dark'
                  }`}
                >
                  NumPy
                </button>
                <button
                  type="button"
                  onClick={() => setCodeTab('sklearn')}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    codeTab === 'sklearn'
                      ? 'bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-white shadow-sm'
                      : 'text-lab-muted dark:text-lab-muted-dark'
                  }`}
                >
                  scikit-learn
                </button>
                <button
                  type="button"
                  onClick={() => setCodeTab('pytorch')}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    codeTab === 'pytorch'
                      ? 'bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-white shadow-sm'
                      : 'text-lab-muted dark:text-lab-muted-dark'
                  }`}
                >
                  PyTorch (Colab)
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-[#121325] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-lab-border dark:border-lab-border-dark bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark">
                <span className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark">
                  {codeTab === 'numpy'
                    ? lesson.code.numpyTitle
                    : codeTab === 'sklearn'
                      ? lesson.code.sklearnTitle
                      : 'Referensi PyTorch (tidak dijalankan di browser pada MVP)'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(currentCode, codeTab)}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-lab-text dark:text-lab-text-dark hover:bg-lab-surface dark:hover:bg-lab-surface-dark"
                  >
                    {copiedKey === codeTab ? (
                      <Check className="h-3.5 w-3.5 text-[#067647] dark:text-[#6EE7B7]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedKey === codeTab ? 'Disalin' : 'Salin'}</span>
                  </button>
                  {codeTab !== 'pytorch' && (
                    <button
                      type="button"
                      onClick={() => onOpenCodeLabWithCode(currentCode, lesson.title)}
                      className="inline-flex items-center gap-1 rounded bg-lab-gradient px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Buka di Code Lab</span>
                    </button>
                  )}
                </div>
              </div>
              <pre className="p-4 text-xs sm:text-[13px] font-mono leading-relaxed text-lab-text dark:text-lab-text-dark overflow-x-auto">
                <code>{currentCode}</code>
              </pre>
            </div>
          </section>

          {/* Block 7: Alur data */}
          <section id="blok-alur-data" className="space-y-3 scroll-mt-20 border-t border-lab-border dark:border-lab-border-dark pt-8">
            <h2 className="text-lg font-bold text-lab-text dark:text-white">7. Alur Data &amp; Bentuk (Shape)</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-lab-border dark:border-lab-border-dark text-xs font-semibold text-lab-muted dark:text-lab-muted-dark">
                    <th className="py-2 pr-3">Tahap</th>
                    <th className="py-2 pr-3">Shape</th>
                    <th className="py-2">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lab-border dark:divide-lab-border-dark">
                  {lesson.dataFlow.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 pr-3 font-medium text-lab-text dark:text-white">{row.stage}</td>
                      <td className="py-2.5 pr-3 font-mono text-xs text-lab-purple dark:text-[#A58DFF]">{row.shape}</td>
                      <td className="py-2.5 text-lab-muted dark:text-lab-muted-dark">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Block 8: Latihan */}
          <section id="blok-latihan" className="space-y-5 scroll-mt-20 border-t border-lab-border dark:border-lab-border-dark pt-8">
            <h2 className="text-lg font-bold text-lab-text dark:text-white">8. Latihan &amp; Kuis</h2>
            <div className="space-y-4">
              {lesson.quiz.map((q, qIdx) => {
                const selected = quizAnswers[q.id];
                const answered = selected !== undefined;
                const isCorrect = selected === q.correctIndex;
                return (
                  <fieldset
                    key={q.id}
                    className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 space-y-3"
                  >
                    <legend className="text-sm font-semibold text-lab-text dark:text-white px-1">
                      {qIdx + 1}. {q.prompt}
                    </legend>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const chosen = selected === optIdx;
                        const right = optIdx === q.correctIndex;
                        let style =
                          'border-lab-border dark:border-lab-border-dark bg-lab-bg dark:bg-lab-bg-dark text-lab-text dark:text-lab-text-dark hover:border-lab-purple';
                        if (answered && right) {
                          style =
                            'border-[#067647] bg-[#ECFDF3] dark:bg-[#102E24] text-[#065F46] dark:text-[#A7F3D0] font-medium';
                        } else if (answered && chosen && !right) {
                          style =
                            'border-[#B42318] bg-[#FEF3F2] dark:bg-[#3A1719] text-[#912018] dark:text-[#FECACA]';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              const nextMap = { ...quizAnswers, [q.id]: optIdx };
                              const correctTotal = lesson.quiz.reduce(
                                (acc, item) => acc + (nextMap[item.id] === item.correctIndex ? 1 : 0),
                                0
                              );
                              onAnswerQuiz(lesson.slug, q.id, optIdx, lesson.quiz.length, correctTotal);
                            }}
                            className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <p
                        className={`text-xs leading-relaxed rounded-md px-3 py-2 ${
                          isCorrect
                            ? 'bg-[#ECFDF3] dark:bg-[#102E24] text-[#065F46] dark:text-[#A7F3D0]'
                            : 'bg-[#FEF3F2] dark:bg-[#3A1719] text-[#912018] dark:text-[#FECACA]'
                        }`}
                      >
                        <strong>{isCorrect ? 'Benar. ' : 'Belum tepat. '}</strong>
                        {q.explanation}
                      </p>
                    )}
                  </fieldset>
                );
              })}
            </div>

            <div className="rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark p-4 space-y-2">
              <h3 className="text-sm font-semibold text-lab-text dark:text-white">Tantangan kode</h3>
              <p className="text-sm text-lab-muted dark:text-lab-muted-dark">{lesson.code.challengePrompt}</p>
              <button
                type="button"
                onClick={() => onOpenCodeLabWithCode(lesson.code.numpy, lesson.title)}
                className="text-xs font-semibold text-lab-purple dark:text-[#A58DFF] hover:underline"
              >
                Kerjakan di Code Lab →
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-lab-border dark:border-lab-border-dark">
              <button
                type="button"
                onClick={() => onToggleComplete(lesson.slug, !isCompleted)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                  isCompleted
                    ? 'border border-[#067647] bg-[#ECFDF3] dark:bg-[#102E24] text-[#065F46] dark:text-[#A7F3D0]'
                    : 'bg-lab-gradient text-white hover:opacity-95'
                }`}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{isCompleted ? 'Modul Selesai (Klik untuk batal)' : 'Tandai Modul Selesai'}</span>
              </button>
              {lessonProgress?.quizScore !== null && lessonProgress?.quizScore !== undefined && (
                <span className="text-xs font-mono tabular-nums text-lab-muted dark:text-lab-muted-dark">
                  Skor kuis: {lessonProgress.quizScore}%
                </span>
              )}
            </div>
          </section>
        </article>

        {/* Column 3: Sticky simulation panel (desktop) */}
        <aside
          aria-label="Panel simulasi interaktif"
          className="hidden lg:block lg:sticky lg:top-20 rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 space-y-3"
        >
          <div className="border-b border-lab-border dark:border-lab-border-dark pb-2">
            <h2 className="text-sm font-semibold text-lab-text dark:text-white">
              Simulasi: {lesson.simulationLabel}
            </h2>
            <p className="text-xs text-lab-muted dark:text-lab-muted-dark">
              Sinkron dengan blok 5 (Algoritma).
            </p>
          </div>
          {renderSimulation(true)}
        </aside>
      </div>
    </div>
  );
}
