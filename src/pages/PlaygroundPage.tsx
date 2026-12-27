import { useState } from 'react';
import type { SimType } from '../data/curriculum';
import { GradientDescentSim } from '../components/simulations/GradientDescentSim';
import { DecisionBoundarySim } from '../components/simulations/DecisionBoundarySim';
import { NetworkPlaygroundSim } from '../components/simulations/NetworkPlaygroundSim';
import { KMeansSim } from '../components/simulations/KMeansSim';
import { ConvolutionSim } from '../components/simulations/ConvolutionSim';
import { ThresholdSim } from '../components/simulations/ThresholdSim';

interface PlaygroundPageProps {
  initialSim?: SimType;
}

const SIM_TABS: Array<{ id: SimType; label: string; desc: string }> = [
  { id: 'gradient-descent', label: 'Gradient descent', desc: 'Atur learning rate dan titik awal, lihat bola turun di kurva loss beserta garis singgung gradien.' },
  { id: 'decision-boundary', label: 'Decision boundary', desc: 'Ubah dataset, algoritma (linear, polinomial, KNN), dan noise untuk melihat batas keputusan berubah.' },
  { id: 'network-playground', label: 'Network playground', desc: 'Susun hidden layer, jumlah neuron, dan aktivasi untuk memisahkan data bulan sabit.' },
  { id: 'kmeans', label: 'K-Means', desc: 'Ubah nilai K dan random seed untuk melihat centroid bergeser dan titik berpindah cluster.' },
  { id: 'convolution', label: 'Konvolusi 3×3', desc: 'Pilih kernel, stride, dan padding untuk mengamati perkalian elemen per jendela.' },
  { id: 'threshold', label: 'Threshold & ROC', desc: 'Geser nilai ambang untuk melihat perubahan confusion matrix, precision, recall, F1, dan titik ROC.' },
];

export function PlaygroundPage({ initialSim = 'gradient-descent' }: PlaygroundPageProps) {
  const [active, setActive] = useState<SimType>(initialSim);
  const meta = SIM_TABS.find((t) => t.id === active) ?? SIM_TABS[0];

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <header className="space-y-2 border-b border-lab-border dark:border-lab-border-dark pb-5">
        <p className="text-xs font-medium text-lab-muted dark:text-lab-muted-dark">
          6 simulasi deterministik · Random seed tetap
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-lab-text dark:text-white">
          Playground Simulasi Interaktif
        </h1>
        <p className="text-sm text-lab-muted dark:text-lab-muted-dark max-w-[65ch]">
          Semua simulasi dihitung langsung dengan rumus sungguhan (bukan animasi rekaman) sehingga hasil selalu dapat diulang untuk seed yang sama.
        </p>
      </header>

      {/* Tab strip */}
      <div
        role="tablist"
        aria-label="Pilih simulasi"
        className="flex flex-wrap gap-1.5 rounded-xl bg-lab-surface-subtle dark:bg-lab-surface-subtle-dark p-1.5 border border-lab-border dark:border-lab-border-dark"
      >
        {SIM_TABS.map((tab) => {
          const isSelected = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActive(tab.id)}
              className={`rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                isSelected
                  ? 'bg-lab-surface dark:bg-lab-surface-dark text-lab-text dark:text-white shadow-sm'
                  : 'text-lab-muted dark:text-lab-muted-dark hover:text-lab-text dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active simulation stage */}
      <section className="rounded-xl border border-lab-border dark:border-lab-border-dark bg-lab-surface dark:bg-lab-surface-dark p-4 sm:p-6 space-y-4">
        <div className="border-b border-lab-border dark:border-lab-border-dark pb-3">
          <h2 className="text-lg font-bold text-lab-text dark:text-white">{meta.label}</h2>
          <p className="text-sm text-lab-muted dark:text-lab-muted-dark">{meta.desc}</p>
        </div>

        <div className="max-w-[780px] mx-auto">
          {active === 'gradient-descent' && <GradientDescentSim />}
          {active === 'decision-boundary' && <DecisionBoundarySim />}
          {active === 'network-playground' && <NetworkPlaygroundSim />}
          {active === 'kmeans' && <KMeansSim />}
          {active === 'convolution' && <ConvolutionSim />}
          {active === 'threshold' && <ThresholdSim />}
        </div>
      </section>
    </div>
  );
}
