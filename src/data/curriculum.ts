export type SimType =
  | 'gradient-descent'
  | 'decision-boundary'
  | 'network-playground'
  | 'kmeans'
  | 'convolution'
  | 'threshold';

export interface FormulaItem {
  latex: string;
  label: string;
  symbols: Array<{ symbol: string; meaning: string }>;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DataFlowStep {
  stage: string;
  shape: string;
  note: string;
}

export interface LessonData {
  id: number;
  slug: string;
  title: string;
  shortTitle: string;
  phase: 'mvp' | 'fase2';
  summary: string;
  simulationType: SimType;
  simulationLabel: string;
  durationMin: number;
  intuition: string;
  theory: {
    definition: string;
    whenToUse: string[];
    whenNotToUse: string[];
  };
  math: {
    formulas: FormulaItem[];
    workedExample: string[];
  };
  pseudocode: string[];
  code: {
    numpyTitle: string;
    numpy: string;
    sklearnTitle: string;
    sklearn: string;
    pytorchRef: string;
    challengePrompt: string;
  };
  dataFlow: DataFlowStep[];
  quiz: QuizQuestion[];
}

export const CURRICULUM_OVERVIEW: Array<{
  id: number;
  slug: string;
  title: string;
  topics: string;
  simName: string;
  phase: 'mvp' | 'fase2';
  simType?: SimType;
}> = [
  {
    id: 0,
    slug: 'peta-besar',
    title: 'Peta besar',
    topics: 'AI, ML, DL; supervised, unsupervised, reinforcement',
    simName: 'Pengelompok jenis masalah',
    phase: 'mvp',
    simType: 'kmeans',
  },
  {
    id: 1,
    slug: 'matematika',
    title: 'Matematika',
    topics: 'Vektor, matriks, turunan, chain rule, probabilitas',
    simName: 'Transformasi matriks, garis singgung',
    phase: 'mvp',
    simType: 'gradient-descent',
  },
  {
    id: 2,
    slug: 'data',
    title: 'Data',
    topics: 'Cleaning, encoding, scaling, split, data leakage',
    simName: 'Pipeline data interaktif',
    phase: 'fase2',
  },
  {
    id: 3,
    slug: 'regresi-linear',
    title: 'Regresi linear',
    topics: 'MSE, gradient descent',
    simName: 'Geser bobot, lihat loss',
    phase: 'mvp',
    simType: 'gradient-descent',
  },
  {
    id: 4,
    slug: 'logistic-regression',
    title: 'Klasifikasi & Logistic regression',
    topics: 'Logistic regression, KNN, decision tree, SVM, random forest',
    simName: 'Decision boundary',
    phase: 'mvp',
    simType: 'decision-boundary',
  },
  {
    id: 5,
    slug: 'unsupervised',
    title: 'Unsupervised',
    topics: 'K-Means, PCA',
    simName: 'Centroid bergerak, proyeksi data',
    phase: 'fase2',
    simType: 'kmeans',
  },
  {
    id: 6,
    slug: 'neural-network',
    title: 'Neural network',
    topics: 'Perceptron, aktivasi, forward dan backpropagation',
    simName: 'Network playground',
    phase: 'mvp',
    simType: 'network-playground',
  },
  {
    id: 7,
    slug: 'training-lanjut',
    title: 'Training lanjut',
    topics: 'SGD, Adam, regularisasi, dropout, early stopping',
    simName: 'Adu optimizer',
    phase: 'fase2',
  },
  {
    id: 8,
    slug: 'cnn',
    title: 'CNN',
    topics: 'Konvolusi, pooling, feature map',
    simName: 'Kernel bergeser pada gambar',
    phase: 'fase2',
    simType: 'convolution',
  },
  {
    id: 9,
    slug: 'rnn-lstm',
    title: 'RNN dan LSTM',
    topics: 'Sekuens, gate, vanishing gradient',
    simName: 'Aliran hidden state',
    phase: 'fase2',
  },
  {
    id: 10,
    slug: 'transformer',
    title: 'Transformer',
    topics: 'Embedding, attention, positional encoding',
    simName: 'Heatmap attention',
    phase: 'fase2',
  },
  {
    id: 11,
    slug: 'evaluasi',
    title: 'Evaluasi',
    topics: 'Confusion matrix, precision, recall, F1, ROC-AUC, MAE, RMSE, R²',
    simName: 'Geser threshold',
    phase: 'mvp',
    simType: 'threshold',
  },
];

export const MVP_LESSONS: LessonData[] = [
  {
    id: 4,
    slug: 'logistic-regression',
    title: 'Logistic Regression',
    shortTitle: 'Logistic regression',
    phase: 'mvp',
    summary:
      'Model klasifikasi biner yang memetakan kombinasi linear fitur menjadi probabilitas antara 0 dan 1 menggunakan fungsi sigmoid.',
    simulationType: 'decision-boundary',
    simulationLabel: 'Decision boundary',
    durationMin: 18,
    intuition:
      'Bayangkan Anda menilai apakah seorang siswa akan lulus ujian berdasarkan jam belajar dan nilai latihan. Jika hanya memakai garis lurus tanpa batas, nilai prediksi bisa melompat ke −0,4 atau 1,7 — angka yang tidak masuk akal sebagai peluang. Logistic regression memasang "perangkap lembut" berbentuk huruf S (sigmoid) di ujung rumus garis lurus. Hasil negatif besar ditekan mendekati 0%, hasil positif besar ditekan mendekati 100%, dan titik nol berada tepat di 50%. Anda cukup menggeser satu garis pemisah sampai kesalahan tebakan paling kecil.',
    theory: {
      definition:
        'Logistic regression adalah algoritma klasifikasi terawasi (supervised) yang memodelkan probabilitas kelas positif P(y = 1 | x) dengan melewati kombinasi linear z = wᵀx + b ke fungsi sigmoid, lalu mengoptimalkan parameter menggunakan binary cross-entropy (log loss).',
      whenToUse: [
        'Target berupa dua kelas (biner) atau beberapa kelas (softmax/multinomial).',
        'Hubungan antar fitur terhadap log-odds mendekati linear atau setelah ekspansi fitur polinomial sederhana.',
        'Anda membutuhkan baseline cepat, bobot yang mudah dijelaskan, dan probabilitas terkalibrasi.',
      ],
      whenNotToUse: [
        'Batas antar kelas melengkung tajam seperti dua bulan sabit (make_moons) tanpa transformasi fitur.',
        'Data memiliki interaksi non-linear kompleks seperti gambar atau teks mentah (gunakan neural network).',
        'Skala antar fitur sangat berbeda namun Anda melewatkan standardisasi sebelum gradient descent.',
      ],
    },
    math: {
      formulas: [
        {
          latex: 'z = w \\cdot x + b',
          label: 'Skor linear (logit)',
          symbols: [
            { symbol: 'x', meaning: 'vektor fitur masukan berdimensi d' },
            { symbol: 'w', meaning: 'vektor bobot yang dipelajari model' },
            { symbol: 'b', meaning: 'bias (pergeseran batas keputusan)' },
          ],
        },
        {
          latex: '\\hat{y} = \\sigma(z) = \\frac{1}{1 + e^{-z}}',
          label: 'Fungsi aktivasi sigmoid',
          symbols: [
            { symbol: '\\hat{y}', meaning: 'probabilitas prediksi untuk kelas 1, rentang (0, 1)' },
            { symbol: 'e', meaning: 'bilangan Euler (≈ 2,71828)' },
          ],
        },
        {
          latex: 'L = -\\frac{1}{n} \\sum_{i=1}^{n} \\left[ y_i \\log \\hat{y}_i + (1 - y_i) \\log(1 - \\hat{y}_i) \\right]',
          label: 'Binary cross-entropy (log loss)',
          symbols: [
            { symbol: 'n', meaning: 'jumlah sampel pada data train' },
            { symbol: 'y_i', meaning: 'label asli bernilai 0 atau 1' },
          ],
        },
        {
          latex: '\\frac{\\partial L}{\\partial w} = \\frac{1}{n} X^\\top (\\hat{y} - y), \\quad \\frac{\\partial L}{\\partial b} = \\frac{1}{n} \\sum (\\hat{y} - y)',
          label: 'Gradien terhadap bobot dan bias',
          symbols: [
            { symbol: 'X^\\top', meaning: 'transpos matriks fitur berukuran (d, n)' },
            { symbol: '\\hat{y} - y', meaning: 'selisih antara probabilitas prediksi dan label asli' },
          ],
        },
        {
          latex: 'w \\leftarrow w - \\alpha \\frac{\\partial L}{\\partial w}, \\quad b \\leftarrow b - \\alpha \\frac{\\partial L}{\\partial b}',
          label: 'Pembaruan gradient descent',
          symbols: [
            { symbol: '\\alpha', meaning: 'learning rate (ukuran langkah per iterasi)' },
          ],
        },
      ],
      workedExample: [
        'Misal satu data x = [2, 1], label asli y = 1, bobot awal w = [0, 0], b = 0, α = 0,1.',
        'Hitung skor linear: z = 0·2 + 0·1 + 0 = 0.',
        'Hitung sigmoid: ŷ = 1 / (1 + e⁰) = 0,5.',
        'Hitung log loss: L = -[1·ln(0,5) + 0] ≈ 0,6931.',
        'Hitung gradien: ∂L/∂w = [2·(0,5 − 1), 1·(0,5 − 1)] = [−1,0, −0,5], dan ∂L/∂b = −0,5.',
        'Perbarui parameter: w ← [0, 0] − 0,1·[−1,0, −0,5] = [0,10, 0,05], dan b ← 0 − 0,1·(−0,5) = 0,05.',
      ],
    },
    pseudocode: [
      'inisialisasi w = 0, b = 0',
      'untuk setiap epoch:',
      '    hitung prediksi ŷ = σ(Xw + b)',
      '    hitung loss train dan val',
      '    hitung gradien dari data train',
      '    perbarui w ← w - α·∂L/∂w, b ← b - α·∂L/∂b',
      'evaluasi sekali pada data test',
    ],
    code: {
      numpyTitle: 'Implementasi NumPy dari nol (dataset make_moons)',
      numpy: `import numpy as np
from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report

X, y = make_moons(n_samples=600, noise=0.25, random_state=42)
X_tr, X_tmp, y_tr, y_tmp = train_test_split(
    X, y, test_size=0.4, stratify=y, random_state=42)
X_val, X_te, y_val, y_te = train_test_split(
    X_tmp, y_tmp, test_size=0.5, stratify=y_tmp, random_state=42)

scaler = StandardScaler().fit(X_tr)  # fit hanya di train
X_tr, X_val, X_te = map(scaler.transform, (X_tr, X_val, X_te))

def predict(X, w, b):
    return 1 / (1 + np.exp(-(X @ w + b)))

def loss(y, p):
    p = np.clip(p, 1e-9, 1 - 1e-9)
    return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))

w, b, lr = np.zeros(X_tr.shape[1]), 0.0, 0.1
for epoch in range(1, 201):
    p = predict(X_tr, w, b)
    w -= lr * X_tr.T @ (p - y_tr) / len(y_tr)
    b -= lr * np.mean(p - y_tr)
    if epoch % 20 == 0:
        print(epoch,
              'train', round(loss(y_tr, predict(X_tr, w, b)), 4),
              'val', round(loss(y_val, predict(X_val, w, b)), 4))

y_pred = (predict(X_te, w, b) >= 0.5).astype(int)
print(classification_report(y_te, y_pred))`,
      sklearnTitle: 'Versi ringkas scikit-learn',
      sklearn: `from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.metrics import classification_report

X, y = make_moons(n_samples=600, noise=0.25, random_state=42)
X_tr, X_te, y_tr, y_te = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42)

model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_tr, y_tr)
print(classification_report(y_te, model.predict(X_te)))`,
      pytorchRef: `# Referensi PyTorch (salin ke Google Colab — tidak dijalankan di browser)
import torch
import torch.nn as nn

model = nn.Sequential(nn.Linear(2, 1), nn.Sigmoid())
loss_fn = nn.BCELoss()
optimizer = torch.optim.SGD(model.parameters(), lr=0.1)

# X_t: tensor float32 (360, 2), y_t: tensor float32 (360, 1)
for epoch in range(200):
    optimizer.zero_grad()
    p = model(X_t)
    loss = loss_fn(p, y_t)
    loss.backward()
    optimizer.step()`,
      challengePrompt:
        'Buka Code Lab dan ubah learning rate menjadi 0.5 lalu tambahkan fitur polinomial x[:, 0]**2. Bandingkan nilai val loss dan F1-score dengan versi linear.',
    },
    dataFlow: [
      { stage: 'Dataset mentah (make_moons)', shape: 'X: (600, 2) · y: (600,)', note: 'Dua koordinat 2D dan label 0/1.' },
      { stage: 'Split stratified 60 / 20 / 20', shape: 'Train: (360, 2) · Val: (120, 2) · Test: (120, 2)', note: 'Proporsi kelas seimbang di tiap bagian.' },
      { stage: 'StandardScaler (fit di train saja)', shape: 'X_tr, X_val, X_te: rata-rata train = 0, std = 1', note: 'Mencegah data leakage dari val/test.' },
      { stage: 'Perkalian linear Xw + b', shape: 'z: (360,)', note: 'Skor tak terbatas sebelum sigmoid.' },
      { stage: 'Sigmoid σ(z)', shape: 'ŷ: (360,) ∈ (0, 1)', note: 'Probabilitas kelas 1.' },
      { stage: 'Evaluasi test akhir', shape: 'CM: (2, 2) · Metrik skalar', note: 'Dihitung sekali setelah model dikunci.' },
    ],
    quiz: [
      {
        id: 'lr-q1',
        prompt: 'Mengapa fungsi StandardScaler hanya boleh di-fit pada data train?',
        options: [
          'Agar proses training berjalan dua kali lebih cepat di browser.',
          'Agar statistik (mean dan std) dari validation/test tidak bocor ke proses belajar model.',
          'Karena fungsi transform pada scikit-learn tidak menerima data test.',
        ],
        correctIndex: 1,
        explanation:
          'Jika scaler di-fit pada seluruh data sebelum split, rata-rata dan standar deviasi data test ikut memengaruhi model (data leakage). Ini membuat skor evaluasi tampak terlalu optimis.',
      },
      {
        id: 'lr-q2',
        prompt: 'Berapa nilai sigmoid σ(z) tepat ketika skor linear z = 0?',
        options: ['0,0', '0,5', '1,0'],
        correctIndex: 1,
        explanation:
          'Karena e⁰ = 1, maka σ(0) = 1 / (1 + 1) = 0,5. Nilai ini menjadi titik batas keputusan alami (threshold 0,5).',
      },
      {
        id: 'lr-q3',
        prompt: 'Mengapa logistic regression linear kesulitan memisahkan dataset make_moons?',
        options: [
          'Karena make_moons memiliki tiga kelas berbeda.',
          'Karena batas keputusan logistic regression linear berbentuk garis lurus, sementara data berbentuk bulan sabit melengkung.',
          'Karena binary cross-entropy hanya cocok untuk data gambar.',
        ],
        correctIndex: 1,
        explanation:
          'Persamaan w₁x₁ + w₂x₂ + b = 0 selalu membentuk garis lurus di bidang 2D. Untuk memisahkan dua bulan sabit, kita memerlukan fitur non-linear (misalnya polinomial) atau neural network seperti di Modul 6.',
      },
    ],
  },
  {
    id: 0,
    slug: 'peta-besar',
    title: 'Peta Besar AI, ML, dan Deep Learning',
    shortTitle: 'Peta besar',
    phase: 'mvp',
    summary:
      'Memahami perbedaan AI, Machine Learning, dan Deep Learning serta kapan suatu masalah masuk kategori supervised, unsupervised, atau reinforcement.',
    simulationType: 'kmeans',
    simulationLabel: 'Pengelompokan tanpa label',
    durationMin: 10,
    intuition:
      'Bayangkan Anda diminta memisahkan jeruk matang dan mentah. Jika menulis ratusan aturan manual ("jika warna oranye dan tekstur halus…"), itu AI klasik berbasis aturan. Jika Anda menunjukkan 500 foto berlabel lalu komputer menemukan batas warnanya sendiri, itu Machine Learning. Jika foto mentah langsung dimasukkan ke tumpukan lapisan neuron yang belajar mengenali warna, bentuk, dan tangkai sekaligus, itulah Deep Learning.',
    theory: {
      definition:
        'AI adalah payung besar sistem cerdas. Machine Learning (ML) adalah cabang AI yang belajar pola dari data tanpa aturan eksplisit. Deep Learning (DL) adalah cabang ML yang menggunakan jaringan saraf berlapis banyak.',
      whenToUse: [
        'Supervised: ketika Anda memiliki label target (harga rumah, deteksi spam).',
        'Unsupervised: ketika data tidak berlabel dan Anda ingin menemukan kelompok atau struktur.',
        'Reinforcement: ketika agen belajar dari umpan balik reward dalam lingkungan dinamis.',
      ],
      whenNotToUse: [
        'Jangan pakai ML jika aturan pasti dan sederhana sudah cukup (contoh: hitung pajak).',
        'Jangan langsung melompat ke Deep Learning untuk data tabel kecil yang bisa diselesaikan model linear.',
      ],
    },
    math: {
      formulas: [
        {
          latex: '\\hat{y} = f_\\theta(x)',
          label: 'Fungsi prediksi umum',
          symbols: [
            { symbol: 'x', meaning: 'data masukan (fitur)' },
            { symbol: '\\theta', meaning: 'parameter yang dicari saat training' },
            { symbol: '\\hat{y}', meaning: 'prediksi keluaran model' },
          ],
        },
        {
          latex: '\\theta^* = \\arg\\min_\\theta \\frac{1}{n} \\sum_{i=1}^n \\mathcal{L}(f_\\theta(x_i), y_i)',
          label: 'Tujuan belajar (minimasi loss)',
          symbols: [
            { symbol: '\\mathcal{L}', meaning: 'fungsi rugi pengukur kesalahan prediksi' },
            { symbol: '\\theta^*', meaning: 'parameter terbaik dengan rata-rata loss terkecil' },
          ],
        },
      ],
      workedExample: [
        'Diketahui 3 rumah: luas 50 m² (harga 300 jt), 80 m² (480 jt), 100 m² (600 jt).',
        'Model sederhana f_θ(x) = θ·x dengan tebakan awal θ = 5 menghasilkan [250, 400, 500].',
        'Dengan θ = 6, prediksi menjadi [300, 480, 600] dengan rata-rata kesalahan 0.',
      ],
    },
    pseudocode: [
      'tentukan jenis masalah (label ada / tidak ada)',
      'pilih kelompok algoritma yang sesuai',
      'bagi data menjadi train, validation, dan test',
      'latih model θ untuk meminimalkan loss di train',
      'evaluasi generalisasi di data test',
    ],
    code: {
      numpyTitle: 'Contoh pengelompokan fitur sederhana (NumPy)',
      numpy: `import numpy as np

# Dua fitur: jam belajar dan nilai latihan
X = np.array([[1, 45], [2, 50], [6, 82], [7, 90]])
y = np.array([0, 0, 1, 1])  # 0 = belum lulus, 1 = lulus

print("Bentuk X:", X.shape, "Bentuk y:", y.shape)
print("Rata-rata per fitur:", X.mean(axis=0))
print("Proporsi kelas lulus:", y.mean())`,
      sklearnTitle: 'Baseline cepat dengan scikit-learn',
      sklearn: `from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression

X, y = load_iris(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)
clf = LogisticRegression(max_iter=500).fit(X_tr, y_tr)
print("Akurasi test:", round(clf.score(X_te, y_te), 3))`,
      pytorchRef: `# Referensi PyTorch (Google Colab)
import torch
x = torch.tensor([[1.0, 45.0], [7.0, 90.0]])
print("Shape tensor:", x.shape)`,
      challengePrompt:
        'Coba ganti random_state di Code Lab dan amati apakah akurasi test berubah pada dataset Iris yang kecil.',
    },
    dataFlow: [
      { stage: 'Data mentah', shape: 'n sampel × d fitur', note: 'Angka, tabel, gambar, atau teks.' },
      { stage: 'Pemisahan peran', shape: 'Train | Validation | Test', note: 'Mencegah evaluasi semu.' },
      { stage: 'Pola belajar', shape: 'Parameter θ', note: 'Dihitung hanya dari data train.' },
    ],
    quiz: [
      {
        id: 'pb-q1',
        prompt: 'Mengelompokkan pelanggan toko tanpa label kategori sebelumnya termasuk jenis belajar apa?',
        options: ['Supervised learning', 'Unsupervised learning', 'Reinforcement learning'],
        correctIndex: 1,
        explanation:
          'Karena tidak ada label target yang diberikan, algoritma harus menemukan struktur atau cluster sendiri. Itu ciri utama unsupervised learning seperti K-Means.',
      },
      {
        id: 'pb-q2',
        prompt: 'Urutan cakupan dari yang paling luas ke paling spesifik adalah:',
        options: [
          'Deep Learning → Machine Learning → AI',
          'AI → Machine Learning → Deep Learning',
          'Machine Learning → AI → Deep Learning',
        ],
        correctIndex: 1,
        explanation:
          'AI adalah bidang paling luas, Machine Learning bagian dari AI, dan Deep Learning bagian dari Machine Learning.',
      },
    ],
  },
  {
    id: 1,
    slug: 'matematika',
    title: 'Matematika Inti: Vektor, Turunan, dan Gradien',
    shortTitle: 'Matematika',
    phase: 'mvp',
    summary:
      'Memahami cara turunan dan chain rule menunjukkan arah terbaik untuk menurunkan fungsi kesalahan (loss).',
    simulationType: 'gradient-descent',
    simulationLabel: 'Gradient descent',
    durationMin: 15,
    intuition:
      'Bayangkan Anda berdiri di lereng bukit berkabut dan ingin turun ke lembah terendah. Anda tidak bisa melihat seluruh peta, tetapi kaki Anda merasakan kemiringan tanah tepat di bawah sepatu. Kemiringan itu adalah turunan (gradien). Jika tanah menanjak ke kanan, Anda melangkah ke kiri; jika curam, Anda melangkah lebih hati-hati agar tidak terpental ke seberang.',
    theory: {
      definition:
        'Turunan f\'(w) mengukur laju perubahan nilai loss ketika bobot w digeser sangat kecil. Dalam ruang banyak dimensi, kumpulan seluruh turunan parsial disebut gradien ∇L.',
      whenToUse: [
        'Hampir semua model modern (regresi linear, logistic regression, neural network) dilatih menggunakan gradien.',
        'Chain rule memungkinkan perhitungan gradien dari lapisan keluaran mundur ke lapisan awal (backpropagation).',
      ],
      whenNotToUse: [
        'Fungsi yang tidak dapat diturunkan di mana pun atau masalah kombinasi diskrit murni membutuhkan teknik lain.',
      ],
    },
    math: {
      formulas: [
        {
          latex: 'L(w) = 0{,}55(w - 1{,}5)^2 + 0{,}25',
          label: 'Contoh fungsi loss kuadratik (konveks)',
          symbols: [
            { symbol: 'w', meaning: 'parameter bobot tunggal' },
            { symbol: '1{,}5', meaning: 'titik minimum global tempat loss = 0,25' },
          ],
        },
        {
          latex: '\\frac{dL}{dw} = 1{,}1(w - 1{,}5)',
          label: 'Turunan analitik (gradien)',
          symbols: [
            { symbol: 'dL/dw', meaning: 'kemiringan garis singgung kurva di titik w' },
          ],
        },
        {
          latex: '\\frac{\\partial L}{\\partial w} = \\frac{\\partial L}{\\partial \\hat{y}} \\cdot \\frac{\\partial \\hat{y}}{\\partial z} \\cdot \\frac{\\partial z}{\\partial w}',
          label: 'Chain rule (aturan rantai)',
          symbols: [
            { symbol: '\\partial', meaning: 'turunan parsial terhadap satu variabel' },
          ],
        },
      ],
      workedExample: [
        'Misal w = −1,0. Maka loss L(−1,0) = 0,55·(−2,5)² + 0,25 = 3,6875.',
        'Gradien dL/dw = 1,1·(−2,5) = −2,75 (miring turun ke kanan).',
        'Dengan α = 0,2: w baru = −1,0 − 0,2·(−2,75) = −0,45.',
        'Loss baru = 0,55·(−1,95)² + 0,25 = 2,3414 — turun tajam!',
      ],
    },
    pseudocode: [
      'inisialisasi w ← titik_awal (dari seed)',
      'ulangi untuk setiap langkah:',
      '    hitung loss L(w)',
      '    hitung gradien g ← dL/dw',
      '    perbarui w ← w - α · g',
      '    berhenti jika |g| < 0.005',
    ],
    code: {
      numpyTitle: 'Gradient descent 1D dengan NumPy',
      numpy: `import numpy as np

def loss(w):
    return 0.55 * (w - 1.5)**2 + 0.25

def grad(w):
    return 1.1 * (w - 1.5)

w, lr = -2.2, 0.25
for step in range(1, 16):
    g = grad(w)
    w = w - lr * g
    if step in (1, 3, 5, 10, 15):
        print(f"step {step:2d} | w={w:+.4f} | loss={loss(w):.4f} | g={g:+.4f}")`,
      sklearnTitle: 'Verifikasi perkalian matriks (dot product)',
      sklearn: `import numpy as np

X = np.array([[1.0, 2.0], [3.0, 4.0]])
w = np.array([0.5, -0.5])
print("X @ w =", X @ w)
print("Bentuk hasil:", (X @ w).shape)`,
      pytorchRef: `# Referensi autograd PyTorch (Google Colab)
import torch
w = torch.tensor(-1.0, requires_grad=True)
L = 0.55 * (w - 1.5)**2 + 0.25
L.backward()
print("dL/dw:", w.grad.item())`,
      challengePrompt:
        'Coba naikkan learning rate α menjadi 1.85 di simulasi atau Code Lab. Amati bagaimana langkah memantul melewati titik minimum.',
    },
    dataFlow: [
      { stage: 'Parameter awal', shape: 'w: skalar (atau vektor d)', note: 'Diambil dari random seed tetap.' },
      { stage: 'Evaluasi loss', shape: 'L(w): skalar', note: 'Nilai kesalahan saat ini.' },
      { stage: 'Gradien & langkah baru', shape: 'w_next = w − α·g', note: 'Berlawanan arah kemiringan naik.' },
    ],
    quiz: [
      {
        id: 'mt-q1',
        prompt: 'Jika gradien dL/dw bernilai positif di titik w saat ini, ke arah mana gradient descent menggeser w?',
        options: ['Ke kanan (nilai w naik)', 'Ke kiri (nilai w turun)', 'Diam di tempat'],
        correctIndex: 1,
        explanation:
          'Karena rumus pembaruannya w ← w − α·g dengan g > 0, nilai w akan berkurang untuk bergerak menuruni lereng.',
      },
      {
        id: 'mt-q2',
        prompt: 'Apa risiko utama jika learning rate α terlalu besar?',
        options: [
          'Model selalu mencapai titik minimum lebih rapi.',
          'Langkah melompati lembah sehingga loss berosilasi atau divergen.',
          'Gradien berubah menjadi nol secara otomatis.',
        ],
        correctIndex: 1,
        explanation:
          'α yang terlalu besar membuat pembaruan melampaui titik terendah berulang kali hingga nilai loss membesar tak terkendali.',
      },
    ],
  },
  {
    id: 3,
    slug: 'regresi-linear',
    title: 'Regresi Linear & Mean Squared Error',
    shortTitle: 'Regresi linear',
    phase: 'mvp',
    summary:
      'Memprediksi nilai kontinu dengan memasang garis terbaik yang meminimalkan rata-rata kuadrat selisih (MSE).',
    simulationType: 'gradient-descent',
    simulationLabel: 'Minimasi loss MSE',
    durationMin: 14,
    intuition:
      'Bayangkan Anda menarik satu benang lurus melintasi sekumpulan paku di papan, di mana posisi paku adalah harga rumah terhadap luasnya. Setiap paku yang tidak tersentuh benang memiliki "karet gelang" yang menarik benang ke arahnya. Karena kesalahan dikuadratkan, paku yang paling jauh menarik paling kuat. Posisi benang saat total tarikan paling seimbang adalah solusi regresi linear.',
    theory: {
      definition:
        'Regresi linear memodelkan hubungan antara fitur masukan x dan target kontinu y sebagai kombinasi linear ŷ = wx + b dengan meminimalkan Mean Squared Error (MSE).',
      whenToUse: [
        'Target berupa angka kontinu seperti harga, suhu, atau durasi.',
        'Hubungan antara fitur dan target mendekati garis lurus (linear).',
      ],
      whenNotToUse: [
        'Target berupa label kategori diskrit (gunakan klasifikasi).',
        'Data penuh outlier ekstrem yang tidak ditangani karena kuadrat memperbesar penalti outlier.',
      ],
    },
    math: {
      formulas: [
        {
          latex: '\\hat{y} = w x + b',
          label: 'Persamaan garis regresi',
          symbols: [
            { symbol: 'w', meaning: 'kemiringan garis (slope)' },
            { symbol: 'b', meaning: 'titik potong sumbu-y (intercept)' },
          ],
        },
        {
          latex: '\\text{MSE} = \\frac{1}{n} \\sum_{i=1}^{n} (\\hat{y}_i - y_i)^2',
          label: 'Fungsi loss Mean Squared Error',
          symbols: [
            { symbol: 'n', meaning: 'jumlah data latihan' },
            { symbol: '\\hat{y}_i - y_i', meaning: 'residual (selisih prediksi terhadap nilai asli)' },
          ],
        },
        {
          latex: 'R^2 = 1 - \\frac{\\sum (y_i - \\hat{y}_i)^2}{\\sum (y_i - \\bar{y})^2}',
          label: 'Koefisien determinasi R²',
          symbols: [
            { symbol: '\\bar{y}', meaning: 'rata-rata nilai target asli' },
          ],
        },
      ],
      workedExample: [
        'Data: (x, y) = {(1, 3), (2, 5), (3, 7)}.',
        'Tebakan awal w = 1, b = 0 menghasilkan prediksi [1, 2, 3] dengan selisih [−2, −3, −4].',
        'MSE = (4 + 9 + 16) / 3 = 9,67.',
        'Dengan w = 2, b = 1, prediksi menjadi [3, 5, 7], MSE = 0 dan R² = 1,0.',
      ],
    },
    pseudocode: [
      'inisialisasi w = 0, b = 0',
      'ulangi untuk setiap epoch:',
      '    prediksi ŷ = w·x + b',
      '    hitung MSE = rata-rata((ŷ - y)²)',
      '    hitung gradien ∂MSE/∂w dan ∂MSE/∂b',
      '    perbarui w dan b menggunakan α',
    ],
    code: {
      numpyTitle: 'Regresi linear dengan gradient descent (NumPy)',
      numpy: `import numpy as np

x = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
y = np.array([3.1, 4.9, 7.2, 8.8, 11.1])

w, b, lr = 0.0, 0.0, 0.05
for epoch in range(1, 201):
    y_hat = w * x + b
    err = y_hat - y
    w -= lr * (2 * np.mean(err * x))
    b -= lr * (2 * np.mean(err))
    if epoch % 50 == 0:
        print(f"epoch {epoch:3d} | MSE={np.mean(err**2):.4f} | w={w:.3f} | b={b:.3f}")`,
      sklearnTitle: 'Verifikasi dengan LinearRegression & R²',
      sklearn: `import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score

x = np.array([[1.0], [2.0], [3.0], [4.0], [5.0]])
y = np.array([3.1, 4.9, 7.2, 8.8, 11.1])

reg = LinearRegression().fit(x, y)
pred = reg.predict(x)
print("w:", round(reg.coef_[0], 3), "b:", round(reg.intercept_, 3))
print("MAE:", round(mean_absolute_error(y, pred), 4), "R2:", round(r2_score(y, pred), 4))`,
      pytorchRef: `# Referensi PyTorch (Google Colab)
import torch.nn as nn
model = nn.Linear(1, 1)
loss_fn = nn.MSELoss()`,
      challengePrompt:
        'Tambahkan satu titik outlier di x=5, y=30 pada Code Lab dan lihat seberapa besar nilai MSE berubah dibandingkan MAE.',
    },
    dataFlow: [
      { stage: 'Fitur masukan', shape: 'X: (n, d)', note: 'Matriks fitur numerik.' },
      { stage: 'Prediksi linear', shape: 'ŷ: (n,)', note: 'Nilai kontinu tak terbatas.' },
      { stage: 'Residual & MSE', shape: 'MSE: skalar ≥ 0', note: 'Semakin kecil semakin akurat.' },
    ],
    quiz: [
      {
        id: 'rl-q1',
        prompt: 'Metrik regresi mana yang memiliki satuan sama dengan target asli y dan lebih tahan terhadap outlier?',
        options: ['MSE', 'MAE', 'Binary Cross-Entropy'],
        correctIndex: 1,
        explanation:
          'MAE (Mean Absolute Error) merata-ratakan nilai mutlak kesalahan tanpa menguadratkannya, sehingga satuannya sama dengan y dan tidak terlalu dipengaruhi outlier.',
      },
      {
        id: 'rl-q2',
        prompt: 'Nilai R² = 0,95 pada data test berarti:',
        options: [
          'Model salah 95% dari waktu.',
          '95% variasi nilai target dapat dijelaskan oleh prediksi model.',
          'Learning rate ideal adalah 0,95.',
        ],
        correctIndex: 1,
        explanation:
          'R² mendekati 1 menandakan kesalahan kuadrat model jauh lebih kecil daripada sekadar menebak rata-rata data.',
      },
    ],
  },
  {
    id: 6,
    slug: 'neural-network',
    title: 'Neural Network & Backpropagation',
    shortTitle: 'Neural network',
    phase: 'mvp',
    summary:
      'Menyusun neuron berlapis dengan aktivasi non-linear untuk membentuk batas keputusan melengkung seperti data bulan sabit.',
    simulationType: 'network-playground',
    simulationLabel: 'Network playground',
    durationMin: 20,
    intuition:
      'Satu logistic regression hanya bisa menarik satu garis lurus. Namun jika kita menyusun beberapa garis lurus di lapisan tersembunyi lalu menggabungkan hasilnya, kita bisa melipat ruang fitur sehingga dua bulan sabit (make_moons) menjadi terpisah rapi. Backpropagation bekerja seperti pembagian tanggung jawab di sebuah tim: kesalahan akhir dihitung dulu, lalu setiap neuron menerima porsi koreksi sesuai besarnya pengaruh terhadap kesalahan itu.',
    theory: {
      definition:
        'Multi-Layer Perceptron (MLP) terdiri dari lapisan input, satu atau lebih lapisan tersembunyi (hidden layer) dengan fungsi aktivasi non-linear (tanh, ReLU, sigmoid), dan lapisan output. Parameter diperbarui lewat backpropagation menggunakan chain rule.',
      whenToUse: [
        'Batas keputusan non-linear (contoh: bulan sabit, lingkaran konsentris).',
        'Interaksi fitur yang rumit dan jumlah data cukup memadai.',
      ],
      whenNotToUse: [
        'Dataset tabular sangat kecil tanpa regularisasi (berisiko overfitting cepat).',
        'Tanpa fungsi aktivasi non-linear, tumpukan lapisan linear tetap hanya menjadi satu garis lurus.',
      ],
    },
    math: {
      formulas: [
        {
          latex: 'a^{[l]} = g\\left(W^{[l]} a^{[l-1]} + b^{[l]}\\right)',
          label: 'Forward pass per lapisan',
          symbols: [
            { symbol: 'l', meaning: 'indeks lapisan ke-l' },
            { symbol: 'g(\\cdot)', meaning: 'fungsi aktivasi non-linear (ReLU, tanh, sigmoid)' },
          ],
        },
        {
          latex: '\\text{ReLU}(z) = \\max(0, z), \\quad \\tanh(z) = \\frac{e^z - e^{-z}}{e^z + e^{-z}}',
          label: 'Fungsi aktivasi populer',
          symbols: [
            { symbol: 'z', meaning: 'nilai pra-aktivasi' },
          ],
        },
        {
          latex: '\\delta^{[l]} = \\left( (W^{[l+1]})^\\top \\delta^{[l+1]} \\right) \\odot g\'(z^{[l]})',
          label: 'Sinyal error backpropagation',
          symbols: [
            { symbol: '\\odot', meaning: 'perkalian elemen-per-elemen (Hadamard)' },
            { symbol: 'g\'(z)', meaning: 'turunan fungsi aktivasi' },
          ],
        },
      ],
      workedExample: [
        'Arsitektur 2 → 4 → 1 pada dataset make_moons memiliki:',
        'Lapisan 1: 2×4 bobot + 4 bias = 12 parameter.',
        'Lapisan 2: 4×1 bobot + 1 bias = 5 parameter.',
        'Total 17 parameter sudah cukup untuk menekuk batas keputusan mengikuti kedua bulan sabit.',
      ],
    },
    pseudocode: [
      'inisialisasi W, b dengan skala Xavier dari seed',
      'untuk setiap epoch:',
      '    forward pass: hitung z dan a tiap lapisan',
      '    hitung loss di output',
      '    backward pass: hitung δ mundur dari output',
      '    perbarui W dan b dengan learning rate α',
    ],
    code: {
      numpyTitle: 'Perbandingan linear vs MLP (scikit-learn)',
      numpy: `from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier

X, y = make_moons(n_samples=600, noise=0.25, random_state=42)
X_tr, X_te, y_tr, y_te = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42)

sc = StandardScaler().fit(X_tr)
X_tr, X_te = sc.transform(X_tr), sc.transform(X_te)

lin = LogisticRegression().fit(X_tr, y_tr)
mlp = MLPClassifier(hidden_layer_sizes=(8, 4), activation='tanh',
                    max_iter=500, random_state=42).fit(X_tr, y_tr)

print("Akurasi Logistic Regression:", round(lin.score(X_te, y_te), 4))
print("Akurasi Neural Network (MLP):", round(mlp.score(X_te, y_te), 4))`,
      sklearnTitle: 'Menginspeksi jumlah bobot tiap lapisan',
      sklearn: `from sklearn.neural_network import MLPClassifier
from sklearn.datasets import make_moons

X, y = make_moons(n_samples=200, noise=0.2, random_state=42)
mlp = MLPClassifier(hidden_layer_sizes=(6, 4), max_iter=400, random_state=42).fit(X, y)
for i, (w, b) in enumerate(zip(mlp.coefs_, mlp.intercepts_), start=1):
    print(f"Lapisan {i}: W={w.shape}, b={b.shape}")`,
      pytorchRef: `# Referensi PyTorch (Google Colab)
import torch.nn as nn

net = nn.Sequential(
    nn.Linear(2, 8),
    nn.Tanh(),
    nn.Linear(8, 4),
    nn.Tanh(),
    nn.Linear(4, 1),
    nn.Sigmoid(),
)`,
      challengePrompt:
        'Bandingkan aktivasi tanh dan relu pada simulasi Network Playground dengan 2 lapisan tersembunyi (6, 4) pada dataset make_moons.',
    },
    dataFlow: [
      { stage: 'Input layer', shape: '(n, 2)', note: 'Koordinat x₁ dan x₂ terstandardisasi.' },
      { stage: 'Hidden layer 1', shape: '(n, h₁)', note: 'Transformasi linear + aktivasi non-linear.' },
      { stage: 'Hidden layer 2 (opsional)', shape: '(n, h₂)', note: 'Menggabungkan pola kurva lebih halus.' },
      { stage: 'Output sigmoid', shape: '(n, 1)', note: 'Probabilitas kelas 1.' },
    ],
    quiz: [
      {
        id: 'nn-q1',
        prompt: 'Apa yang terjadi jika sebuah neural network 3 lapisan tidak memakai fungsi aktivasi non-linear sama sekali?',
        options: [
          'Jaringan tetap setara dengan satu model linear sederhana.',
          'Akurasi otomatis menjadi 100% di data make_moons.',
          'Backpropagation berhenti menghasilkan error.',
        ],
        correctIndex: 0,
        explanation:
          'Komposisi dari beberapa perkalian matriks linear selalu dapat disederhanakan menjadi satu matriks linear tunggal. Aktivasi non-linearlah yang memberi kekuatan menekuk batas keputusan.',
      },
      {
        id: 'nn-q2',
        prompt: 'Aturan kalkulus apa yang dipakai backpropagation untuk meneruskan gradien dari output ke lapisan awal?',
        options: ['Teorema Pythagoras', 'Chain rule (aturan rantai)', 'Distribusi normal'],
        correctIndex: 1,
        explanation:
          'Chain rule mengalikan turunan lokal dari lapisan paling belakang ke lapisan paling depan untuk menghitung kontribusi tiap bobot.',
      },
    ],
  },
  {
    id: 11,
    slug: 'evaluasi',
    title: 'Evaluasi Model: Confusion Matrix, F1, dan ROC-AUC',
    shortTitle: 'Evaluasi model',
    phase: 'mvp',
    summary:
      'Mengukur performa model secara jujur dengan memilih metrik yang tepat dan memisahkan data validation dari test.',
    simulationType: 'threshold',
    simulationLabel: 'Geser threshold & ROC',
    durationMin: 16,
    intuition:
      'Bayangkan sebuah alat deteksi penyakit langka yang hanya muncul pada 1 dari 100 orang. Jika alat itu rusak dan selalu menebak "sehat", akurasinya tetap 99% — padahal tidak satu pun pasien sakit yang terdeteksi! Karena itu kita membedah hasil tebakan menjadi empat kotak (confusion matrix) dan mengatur ambang keputusan (threshold) sesuai biaya kesalahan yang paling mahal.',
    theory: {
      definition:
        'Confusion matrix membagi hasil klasifikasi biner menjadi True Positive (TP), True Negative (TN), False Positive (FP), dan False Negative (FN). Dari empat angka ini diturunkan precision, recall, F1, serta kurva ROC-AUC.',
      whenToUse: [
        'Gunakan Recall tinggi ketika melewatkan kelas positif sangat berbahaya (contoh: deteksi penyakit).',
        'Gunakan Precision tinggi ketika alarm palsu sangat mahal (contoh: filter email penting).',
        'Gunakan F1-score dan ROC-AUC saat kelas tidak seimbang.',
      ],
      whenNotToUse: [
        'Jangan hanya mengandalkan Akurasi ketika rasio kelas timpang (misalnya 95% vs 5%).',
        'Jangan berulang kali menyetel threshold pada data test — gunakan data validation.',
      ],
    },
    math: {
      formulas: [
        {
          latex: '\\text{Precision} = \\frac{TP}{TP + FP}, \\quad \\text{Recall} = \\frac{TP}{TP + FN}',
          label: 'Precision dan Recall',
          symbols: [
            { symbol: 'TP', meaning: 'positif asli yang ditebak positif' },
            { symbol: 'FP', meaning: 'negatif asli yang salah ditebak positif (alarm palsu)' },
            { symbol: 'FN', meaning: 'positif asli yang terlewat sebagai negatif' },
          ],
        },
        {
          latex: 'F_1 = 2 \\cdot \\frac{\\text{Precision} \\cdot \\text{Recall}}{\\text{Precision} + \\text{Recall}}',
          label: 'Rata-rata harmonis F1-score',
          symbols: [
            { symbol: 'F_1', meaning: 'bernilai tinggi hanya jika precision dan recall sama-sama baik' },
          ],
        },
        {
          latex: '\\text{TPR} = \\frac{TP}{TP + FN}, \\quad \\text{FPR} = \\frac{FP}{FP + TN}',
          label: 'Koordinat kurva ROC',
          symbols: [
            { symbol: 'TPR', meaning: 'True Positive Rate (sama dengan recall)' },
            { symbol: 'FPR', meaning: 'False Positive Rate' },
          ],
        },
      ],
      workedExample: [
        'Contoh 8 data: y_true = [0, 0, 1, 1, 1, 0, 1, 0], y_prob = [0,1, 0,4, 0,35, 0,8, 0,9, 0,6, 0,7, 0,2].',
        'Pada threshold 0,5: TN = 3, FP = 1, FN = 1, TP = 3.',
        'Precision = 3 / (3 + 1) = 0,75 · Recall = 3 / (3 + 1) = 0,75 · F1 = 0,75.',
        'ROC-AUC (luas trapesium seluruh ambang) = 0,875.',
      ],
    },
    pseudocode: [
      'siapkan y_true dan probabilitas ŷ dari data val/test',
      'pilih nilai ambang threshold t ∈ [0, 1]',
      'ubah prediksi kelas: y_pred = (ŷ ≥ t)',
      'hitung TN, FP, FN, TP',
      'hitung precision, recall, F1, TPR, FPR',
      'geser t dari 1 ke 0 untuk membentuk kurva ROC',
    ],
    code: {
      numpyTitle: 'Menghitung confusion matrix & F1 (NumPy)',
      numpy: `import numpy as np
from sklearn.metrics import confusion_matrix, precision_score, recall_score, f1_score, roc_auc_score

y_true = np.array([0, 0, 1, 1, 1, 0, 1, 0])
y_prob = np.array([0.1, 0.4, 0.35, 0.8, 0.9, 0.6, 0.7, 0.2])
y_pred = (y_prob >= 0.5).astype(int)

cm = confusion_matrix(y_true, y_pred)
print("Confusion Matrix [[TN, FP], [FN, TP]]:")
print(cm)
print("Precision:", precision_score(y_true, y_pred))
print("Recall:", recall_score(y_true, y_pred))
print("F1:", f1_score(y_true, y_pred))
print("ROC-AUC:", roc_auc_score(y_true, y_prob))`,
      sklearnTitle: 'Membandingkan dua threshold berbeda',
      sklearn: `import numpy as np
from sklearn.metrics import precision_score, recall_score, f1_score

y_true = np.array([0, 0, 1, 1, 1, 0, 1, 0])
y_prob = np.array([0.1, 0.4, 0.35, 0.8, 0.9, 0.6, 0.7, 0.2])

for t in (0.3, 0.5, 0.7):
    pred = (y_prob >= t).astype(int)
    print(f"t={t} -> P={precision_score(y_true, pred):.2f}, R={recall_score(y_true, pred):.2f}, F1={f1_score(y_true, pred):.2f}")`,
      pytorchRef: `# Referensi PyTorch (Google Colab)
import torch
y_pred = (y_prob >= 0.5).int()
tp = ((y_pred == 1) & (y_true == 1)).sum().item()
print("TP:", tp)`,
      challengePrompt:
        'Buka Lab Evaluasi dan coba geser threshold dari 0,5 ke 0,25. Perhatikan bagaimana Recall naik sementara Precision biasanya turun.',
    },
    dataFlow: [
      { stage: 'Probabilitas model', shape: 'y_prob: (n,) ∈ [0, 1]', note: 'Keluaran sigmoid sebelum dibulatkan.' },
      { stage: 'Thresholding', shape: 'y_pred: (n,) ∈ {0, 1}', note: 'Dipilih lewat data validation.' },
      { stage: 'Confusion matrix', shape: '(2, 2)', note: 'Dasar Precision, Recall, dan F1.' },
      { stage: 'Kurva ROC & AUC', shape: 'Daftar titik (FPR, TPR)', note: 'Bebas pilihan satu threshold tunggal.' },
    ],
    quiz: [
      {
        id: 'ev-q1',
        prompt: 'Saat Anda menurunkan threshold klasifikasi dari 0,5 ke 0,2, kecenderungan yang terjadi adalah:',
        options: [
          'Recall naik dan False Positive (FP) ikut berpotensi naik.',
          'Precision selalu naik menjadi 1,0.',
          'Nilai ROC-AUC ikut berubah drastis.',
        ],
        correctIndex: 0,
        explanation:
          'Ambang lebih rendah membuat model lebih mudah menebak kelas 1. Lebih banyak kasus positif tertangkap (Recall naik), tetapi alarm palsu (FP) juga cenderung meningkat. ROC-AUC tidak berubah karena mengukur seluruh ambang sekaligus.',
      },
      {
        id: 'ev-q2',
        prompt: 'Mengapa muncul peringatan jika Anda menjalankan ulang data test setelah kembali menyetel hyperparameter?',
        options: [
          'Karena kode Python melarang pemanggilan fungsi lebih dari sekali.',
          'Karena keputusan tuning yang dipengaruhi skor test membuat evaluasi akhir bias (test overfitting).',
          'Karena StandardScaler terhapus otomatis.',
        ],
        correctIndex: 1,
        explanation:
          'Data test adalah ujian akhir yang hanya boleh dilihat sekali setelah model dikunci dari hasil validation. Jika dipakai bolak-balik untuk memilih model, skor test tidak lagi mencerminkan performa pada data baru.',
      },
    ],
  },
];

export function getLessonBySlug(slug: string): LessonData | undefined {
  return MVP_LESSONS.find((l) => l.slug === slug);
}

export function getMvpLessonsOrdered(): LessonData[] {
  return [...MVP_LESSONS].sort((a, b) => a.id - b.id);
}
