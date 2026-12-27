import { useMemo, useState } from 'react';
import { GLOSSARY_ENTRIES, type GlossaryEntry } from '../data/glossary';
import { MathTex } from '../components/MathTex';
import type { RouteKey } from '../components/Header';

interface GlosariumPageProps {
  onNavigate: (route: RouteKey, slug?: string) => void;
}

const CATEGORIES: Array<'Semua' | GlossaryEntry['category']> = [
  'Semua',
  'Dasar',
  'Matematika',
  'Model',
  'Evaluasi',
  'Deep Learning',
];

export function GlosariumPage({ onNavigate }: GlosariumPageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Semua' | GlossaryEntry['category']>('Semua');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      const matchCat = category === 'Semua' || entry.category === category;
      const matchText =
        !q ||
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [query, category]);

  return (
    <div className="mx-auto max-w-[1040px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <header className="space-y-2 border-b border-lab-border dark:border-lab-border-dark pb-5">
        <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark">
          {GLOSSARY_ENTRIES.length} istilah inti · Dilengkapi notasi KaTeX
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-lab-text dark:text-white">
          Glosarium Machine Learning &amp; Deep Learning
        </h1>
      </header>

      <div className="space-y-3">
        <div>
          <label htmlFor="glossary-search" className="sr-only">
            Cari istilah glosarium
          </label>
          <input
            id="glossary-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari istilah (misal: sigmoid, data leakage, ROC-AUC)..."
            className="w-full rounded-lg border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark px-4 py-2.5 text-sm text-lab-text dark:text-lab-text-dark placeholder:text-lab-muted dark:placeholder:text-lab-muted-dark"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter kategori glosarium">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark text-lab-purple dark:text-[#C4B5FD] border border-lab-purple/40'
                    : 'text-lab-muted dark:text-lab-muted-dark hover:text-lab-text dark:hover:text-white border border-lab-border dark:border-lab-border-dark'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-lab-muted dark:text-lab-muted-dark py-6">
          Tidak ada istilah yang cocok dengan pencarian &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <dl className="divide-y divide-lab-border dark:divide-lab-border-dark border-y border-lab-border dark:border-lab-border-dark">
          {filtered.map((entry) => (
            <div key={entry.term} className="py-4 space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-base font-semibold text-lab-text dark:text-white">
                  {entry.term}
                </dt>
                <span className="text-xs text-lab-muted dark:text-lab-muted-dark">
                  {entry.category}
                </span>
              </div>
              <dd className="text-sm leading-relaxed text-lab-muted dark:text-lab-muted-dark max-w-[70ch]">
                {entry.definition}
              </dd>
              {entry.formula && (
                <div className="pt-1 overflow-x-auto">
                  <MathTex latex={entry.formula} className="text-sm text-lab-text dark:text-lab-text-dark" />
                </div>
              )}
              {entry.relatedSlug && (
                <button
                  type="button"
                  onClick={() => onNavigate('pelajaran', entry.relatedSlug)}
                  className="text-xs font-medium text-lab-blue dark:text-[#70A7FF] hover:underline pt-0.5"
                >
                  Baca di modul terkait →
                </button>
              )}
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
