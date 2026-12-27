export interface GlossaryEntry {
  term: string;
  formula?: string;
  category: 'Dasar' | 'Matematika' | 'Model' | 'Evaluasi' | 'Deep Learning';
  definition: string;
  relatedSlug?: string;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Backpropagation',
    formula: '\\delta^{[l]} = ((W^{[l+1]})^\\top \\delta^{[l+1]}) \\odot g\'(z^{[l]})',
    category: 'Deep Learning',
    definition:
      'Metode menghitung gradien loss terhadap setiap bobot jaringan saraf dari lapisan keluaran mundur ke lapisan awal memakai chain rule.',
    relatedSlug: 'neural-network',
  },
  {
    term: 'Binary Cross-Entropy (Log Loss)',
    formula: 'L = -\\frac{1}{n}\\sum [y\\log\\hat{y} + (1-y)\\log(1-\\hat{y})]',
    category: 'Matematika',
    definition:
      'Fungsi loss standar untuk klasifikasi biner yang memberi penalti besar ketika model terlalu yakin namun menebak salah.',
    relatedSlug: 'logistic-regression',
  },
  {
    term: 'Confusion Matrix',
    category: 'Evaluasi',
    definition:
      'Tabel 2×2 berisi True Negative (TN), False Positive (FP), False Negative (FN), dan True Positive (TP) untuk membedah kesalahan klasifikasi.',
    relatedSlug: 'evaluasi',
  },
  {
    term: 'Data Leakage',
    category: 'Dasar',
    definition:
      'Kebocoran informasi dari data validation atau test ke dalam proses training—misalnya men-fit StandardScaler pada seluruh dataset sebelum split.',
    relatedSlug: 'logistic-regression',
  },
  {
    term: 'Decision Boundary',
    formula: 'w \\cdot x + b = 0',
    category: 'Model',
    definition:
      'Garis atau permukaan tempat model klasifikasi mengubah tebakan dari kelas 0 menjadi kelas 1 (biasanya saat probabilitas tepat 0,5).',
    relatedSlug: 'logistic-regression',
  },
  {
    term: 'Epoch',
    category: 'Dasar',
    definition:
      'Satu putaran penuh saat model membaca seluruh sampel data training satu kali untuk menghitung gradien dan memperbarui bobot.',
    relatedSlug: 'logistic-regression',
  },
  {
    term: 'F1-Score',
    formula: 'F_1 = \\frac{2PR}{P + R}',
    category: 'Evaluasi',
    definition:
      'Rata-rata harmonis dari precision dan recall. Cocok dipakai ketika distribusi kelas tidak seimbang.',
    relatedSlug: 'evaluasi',
  },
  {
    term: 'Gradient Descent',
    formula: 'w \\leftarrow w - \\alpha \\frac{\\partial L}{\\partial w}',
    category: 'Matematika',
    definition:
      'Algoritma optimasi yang memperbarui parameter berlawanan arah gradien untuk menurunkan nilai loss secara bertahap.',
    relatedSlug: 'matematika',
  },
  {
    term: 'K-Means',
    category: 'Model',
    definition:
      'Algoritma unsupervised yang membagi titik data ke dalam K cluster dengan mengulang langkah penugasan centroid terdekat dan pembaruan rata-rata centroid.',
    relatedSlug: 'peta-besar',
  },
  {
    term: 'Konvolusi 2D',
    category: 'Deep Learning',
    definition:
      'Operasi menggeser matriks kernel kecil di atas gambar sambil mengalikan dan menjumlahkan elemen per jendela untuk mengekstrak fitur tepi atau tekstur.',
  },
  {
    term: 'Learning Rate (α)',
    category: 'Matematika',
    definition:
      'Hyperparameter pengatur besar kecilnya langkah pembaruan parameter. Terlalu kecil membuat lambat; terlalu besar memicu osilasi atau divergensi.',
    relatedSlug: 'matematika',
  },
  {
    term: 'Overfitting',
    category: 'Evaluasi',
    definition:
      'Kondisi ketika loss train terus turun tetapi loss validation mulai naik karena model menghafal noise alih-alih pola umum.',
    relatedSlug: 'evaluasi',
  },
  {
    term: 'Precision',
    formula: '\\frac{TP}{TP + FP}',
    category: 'Evaluasi',
    definition:
      'Proporsi prediksi positif yang benar-benar positif. Penting saat alarm palsu (FP) berbiaya mahal.',
    relatedSlug: 'evaluasi',
  },
  {
    term: 'Random Seed',
    category: 'Dasar',
    definition:
      'Angka awal generator bilangan acak agar pembagian data, inisialisasi bobot, dan simulasi dapat diulang dengan hasil persis sama.',
    relatedSlug: 'peta-besar',
  },
  {
    term: 'Recall (TPR)',
    formula: '\\frac{TP}{TP + FN}',
    category: 'Evaluasi',
    definition:
      'Proporsi kasus positif asli yang berhasil ditangkap oleh model. Penting saat kasus terlewat (FN) berbahaya.',
    relatedSlug: 'evaluasi',
  },
  {
    term: 'ROC-AUC',
    category: 'Evaluasi',
    definition:
      'Luas di bawah kurva ROC (FPR vs TPR) di seluruh kemungkinan threshold. Nilai 0,5 setara tebakan acak; 1,0 pemisahan sempurna.',
    relatedSlug: 'evaluasi',
  },
  {
    term: 'Sigmoid',
    formula: '\\sigma(z) = \\frac{1}{1 + e^{-z}}',
    category: 'Matematika',
    definition:
      'Fungsi aktivasi berbentuk S yang memetakan bilangan real (-∞, +∞) ke rentang probabilitas (0, 1).',
    relatedSlug: 'logistic-regression',
  },
  {
    term: 'StandardScaler',
    formula: 'x\' = \\frac{x - \\mu_{\\text{train}}}{\\sigma_{\\text{train}}}',
    category: 'Dasar',
    definition:
      'Normalisasi fitur ke rata-rata 0 dan simpangan baku 1 (ddof=0) dengan statistik yang hanya dihitung dari data train.',
    relatedSlug: 'logistic-regression',
  },
];
