<div align="center">

# 🐟 Living Lab — Fisheries Dashboard

**Sistem pemantauan ekologi kolam budidaya berbasis IoT & AI**

Aplikasi web interaktif berbasis **React JS** dan **FastAPI** untuk memantau kualitas air Kolam Bioflok secara *real-time* dan memprediksi fluktuasinya hingga **3 hari ke depan** menggunakan model Deep Learning (**LSTM**).

---

*Dirancang untuk mempermudah petambak memantau kualitas air langsung dari Google Spreadsheet — lengkap dengan peringatan dini berbasis AI untuk mencegah kematian massal ikan.*

</div>

---

## ✨ Fitur Utama

### 🏠 Welcome & Landing Page
- **Efek Typewriter** — Teks hero dinamis yang merinci kapabilitas pemantauan IoT dan AI.
- **Slideshow Dokumentasi** — Galeri foto riset yang berganti otomatis, dilengkapi swipe/drag gesture (mouse & touch) dan dioptimalkan dengan format WebP untuk menghemat bandwidth.
- **Deteksi Perangkat Low-end** — Mode hemat daya otomatis menonaktifkan partikel latar belakang dan animasi *floating orbs* pada perangkat dengan CPU <= 4 core atau layar kecil guna mencegah lag.
- **Halaman Tentang Kami ("Tentang Kami")** — Memaparkan metodologi model AI LSTM, bagan arsitektur sistem (6-node terintegrasi), tim riset FTK Undiksha, mitra kolaborator Dago Engineering & mentor industri, serta detail lokasi Universitas & Kolaborator dengan Google Maps interaktif.

---

### 🔐 Portal Dashboard (Akses Terproteksi JWT)
- **Otentikasi Server-side** — Login aman menggunakan token JWT (HS256) dengan masa berlaku **2 jam**.
- **Hashing SHA-256** — Kredensial diproteksi dengan algoritma hashing SHA-256 di sisi server dan klien untuk mencegah eksploitasi credential.
- **Keamanan Input Form** — Sanitasi ketat untuk menghindari SQL Injection, XSS HTML Injection, dan membatasi lockout login salah maksimal 5 kali (30 detik delay).
- **Auto-Logout Otomatis** — Sesi dibersihkan otomatis dari localStorage jika masa aktif habis, mengarahkan kembali admin ke landing page dengan notifikasi peringatan.

---

### 📊 Evaluasi Kualitas Air (AWQI) & Mitigasi Petani
- **Arithmetic Water Quality Index (AWQI)** — Menghitung indeks kebersihan air kolam secara terbobot: pH (0.4), Suhu (0.3), dan TDS (0.3) dengan batasan ideal: Suhu 26-30°C, pH 6.5-8.0, TDS 200-700 ppm.
- **Dial Meteran Bensin Kustom** — Dua card interaktif (Real-Time vs Prediksi) dengan visualisasi dial setengah lingkaran mirip meteran bahan bakar kendaraan. Dilengkapi jarum penunjuk yang dihitung menggunakan rumus trigonometri JavaScript untuk memastikan kompatibilitas 100% di semua browser.
- **Selector Tab Peramalan Harian** — Tab pemilihan hari prediksi (H+1, H+2, H+3) dengan opsi default **"Semua Hari" (All Days)** yang merata-ratakan prediksi 3 hari ke depan secara dinamis.
- **Mitigasi Rule-Based Bahasa Lokal** — Panduan aksi mitigasi darurat/peringatan biologis dengan bahasa yang lazim dan mudah dicerna oleh petani (misal: menggunakan istilah "sedot lumpur/sisa pakan" alih-alih istilah teknis "siphon"). Mendukung alih bahasa instan Indonesia & Inggris.

---

### 📡 Monitoring Telemetri (Kolam Bioflok)
- **Integrasi Google Spreadsheet Proksi** — Hubungkan link spreadsheet sensor langsung; backend secara aman memproksi permintaan ekspor CSV untuk menghindari pemblokiran CORS browser.
- **Prapemrosesan Data Otomatis** — Penanganan data kosong (*forward/backward fill*), interpolasi linier derau sensor (TDS <= 0), IQR Outlier Capping, dan pembatasan TDS maksimum 1000 ppm.
- **Downsampling Pintar** — Merampingkan interval data ke rata-rata 15 menit jika berkas CSV sangat besar (mendukung riwayat data hingga 6 bulan / 100.000 baris terbaru).
- **Visualisasi Chart.js** — Grafik historis terpisah untuk **Suhu (°C)**, **pH**, dan **TDS (ppm)** dengan sumbu X adaptif rapi (tanpa label bertumpuk) dan sumbu Y suhu presisi desimal 0.5.

---

### 🤖 Prediksi & Insight AI
- **LSTM Forecast & Ketidakpastian** — Grafik prediksi 3 hari ke depan menggunakan model LSTM dengan visualisasi pita area ketidakpastian (*confidence interval area*).
- **Rekomendasi Reaktif AI** — Analisis otomatis tren air dan saran tindakan pencegahan harian (dolomite liming, penyesuaian pakan, aerasi tambahan).
- **Modal Evaluasi Model** — Menampilkan metrik performa ilmiah LSTM secara *real-time* (R² Score, RMSE, MAE) dari database log pelatihan model.

---

### ⏰ Scheduler Model & Terminal Console
- **Daemon Scheduler** — Pelatihan ulang model LSTM otomatis di latar belakang backend Python setiap 24 jam (pukul 00.00).
- **Konsol Log Terminal Interaktif** — Menampilkan progress bar riil (0-100%) dan baris log eksekusi pelatihan ulang model (FastAPI background thread) secara non-blocking dengan sistem notifikasi toast.

---

## 🧮 Penentuan Nilai AWQI & Sistem Mitigasi Rule-Based

Sistem ini mengevaluasi kelayakan kualitas air kolam bioflok secara terintegrasi menggunakan parameter fisik-kimia utama dan memberikan rekomendasi tindakan mitigasi preventif/korektif secara otomatis kepada petambak.

### 1. Metodologi Penentuan Nilai AWQI (Arithmetic Water Quality Index)

Arithmetic Water Quality Index (AWQI) adalah indeks terbobot yang menghitung tingkat kebersihan dan kesehatan air kolam berdasarkan tiga parameter utama: **pH**, **Suhu (Temperature)**, dan **TDS (Total Dissolved Solids)**.

#### A. Pembobotan Parameter (Unit Weights)
Setiap parameter diberikan bobot kepentingan ($w_i$) berdasarkan pengaruhnya terhadap kesehatan biota kolam bioflok:
* **pH Air ($w_{\text{pH}}$)** = `0.4` (Pengaruh paling krusial terhadap toksisitas amonia dan homeostasis ikan)
* **Suhu Air ($w_{\text{Suhu}}$)** = `0.3` (Mempengaruhi laju metabolisme dan kelarutan oksigen)
* **TDS ($w_{\text{TDS}}$)** = `0.3` (Indikator konsentrasi bahan organik terlarut dan kestabilan bioflok)

Total bobot ($\sum w_i$) adalah $1.0$.

#### B. Rentang Ideal dan Batas Kritis Parameter
Skor sub-indeks masing-masing parameter dihitung menggunakan batas ideal dan batas absolut (kritis):

| Parameter | Satuan | Rentang Ideal ($minIdeal - maxIdeal$) | Batas Minimum Kritis ($minLimit$) | Batas Maksimum Kritis ($maxLimit$) |
|---|---|---|---|---|
| **Suhu** | °C | 26.0 - 30.0 | 20.0 | 36.0 |
| **pH** | - | 6.5 - 8.0 | 5.0 | 9.5 |
| **TDS** | ppm | 200 - 700 | 50 | 1000 |

#### C. Rumus Perhitungan Skor Parameter
Skor sub-indeks ($Score_i$) untuk setiap parameter dihitung secara linier berdasarkan posisinya terhadap batas ideal dan batas kritis:

1. **Jika berada dalam rentang ideal ($minIdeal \le x \le maxIdeal$):**
   $$Score = 100$$

2. **Jika berada di bawah rentang ideal ($x < minIdeal$):**
   * Jika $x \le minLimit$, maka $Score = 0$
   * Jika $minLimit < x < minIdeal$, maka dihitung secara interpolasi linier:
     $$Score = \frac{x - minLimit}{minIdeal - minLimit} \times 100$$

3. **Jika berada di atas rentang ideal ($x > maxIdeal$):**
   * Jika $x \ge maxLimit$, maka $Score = 0$
   * Jika $maxIdeal < x < maxLimit$, maka dihitung secara interpolasi linier:
     $$Score = \frac{maxLimit - x}{maxLimit - maxIdeal} \times 100$$

#### D. Rumus Agregasi AWQI
Setelah skor masing-masing parameter diperoleh, nilai AWQI akhir dihitung menggunakan rata-rata terbobot:
$$\text{AWQI} = (Score_{\text{Suhu}} \times 0.3) + (Score_{\text{pH}} \times 0.4) + (Score_{\text{TDS}} \times 0.3)$$
*Hasil akhir AWQI dibulatkan ke bilangan bulat terdekat.*

#### E. Klasifikasi Kategori Kualitas Air
Nilai AWQI (0 - 100%) dikelompokkan ke dalam empat kategori kualitas:
* **$\ge 90\%$**: **Sangat Baik (Excellent)** — Semua parameter ideal, kondisi air sangat aman.
* **$75\% - 89\%$**: **Baik (Good)** — Mayoritas parameter ideal, aman untuk pertumbuhan ikan.
* **$50\% - 74\%$**: **Cukup / Sedang (Fair)** — Terjadi penyimpangan ringan pada parameter, memerlukan pemantauan intensif.
* **$< 50\%$**: **Buruk / Kritis (Poor / Critical)** — Penyimpangan parah pada parameter, memerlukan tindakan korektif segera untuk mencegah kematian massal.

---

### 2. Konsep Rule-Based untuk Rekomendasi Tindakan Mitigasi

Sistem secara otomatis mengevaluasi status masing-masing parameter berdasarkan batas nilai tertentu untuk menghasilkan peringatan (*alert*) dan rekomendasi aksi mitigasi taktis bagi petambak.

Klasifikasi status parameter ditentukan sebagai berikut:
* **Ideal**: Parameter berada pada rentang optimal pertumbuhan ikan.
* **Peringatan (Warning)**: Parameter mulai menjauhi rentang ideal, perlu kesiapsiagaan mitigasi.
* **Kritis (Critical)**: Parameter berada pada batas berbahaya, membutuhkan aksi penanganan darurat segera.

#### Tabel Aturan (Rules) dan Tindakan Mitigasi

Berikut adalah logika berbasis aturan (*rule-based*) beserta pesan rekomendasi dwi-bahasa (Indonesia & Inggris) yang ditampilkan di dasbor:

##### A. Parameter: Suhu Air

| Kondisi Nilai | Status | Rekomendasi Tindakan (Bahasa Indonesia) | Action Recommended (English) |
|---|---|---|---|
| **$< 25.0$ °C** | Kritis Rendah | Suhu air terlalu dingin (di bawah 25°C). Kurangi pemberian pakan sebanyak 20-30% agar pakan tidak bersisa di dasar kolam. Tunda menambah air baru jika airnya juga dingin. | Water temperature is too cold (below 25°C). Reduce feeding by 20-30% to prevent leftover feed on the bottom. Avoid adding cold fresh water. |
| **$25.0 - 25.9$ °C** | Peringatan Rendah | Suhu air agak dingin (25.0-25.9°C). Kurangi pemberian pakan sebanyak 10-15% karena nafsu makan dan pencernaan ikan sedang lambat. | Water temperature is slightly cold (25.0-25.9°C). Reduce feed by 10-15% as fish appetite and digestion slow down. |
| **$26.0 - 30.0$ °C** | Ideal | Semua parameter kualitas air kolam berada dalam batas ideal. Kondisi air sangat aman dan menunjang pertumbuhan ikan. Lanjutkan pemantauan berkala. | All water quality parameters are within ideal limits. Water conditions are fully secure for fish growth. Maintain routine monitoring. |
| **$30.1 - 31.0$ °C** | Peringatan Tinggi | Suhu air agak hangat (30.1-31.0°C). Nyalakan kincir/aerator tambahan. Kurangi porsi pakan jika ikan terlihat diam di permukaan air. | Water temperature is slightly warm (30.1-31.0°C). Turn on extra aerators. Reduce feed if fish hang around the surface. |
| **$> 31.0$ °C** | Kritis Tinggi | Suhu air terlalu panas (di atas 31°C). Nyalakan kincir/aerator secara maksimal. Kurangi porsi pakan sebanyak 20% agar ikan tidak stres kekurangan oksigen akibat air yang panas. | Water temperature is too hot (above 31°C). Run aerators at maximum capacity. Cut daily feed by 20% to prevent fish oxygen stress from hot water. |

##### B. Parameter: pH Air

| Kondisi Nilai | Status | Rekomendasi Tindakan (Bahasa Indonesia) | Action Recommended (English) |
|---|---|---|---|
| **$< 6.0$** | Kritis Rendah | **BAHAYA!** Air kolam terlalu asam (pH di bawah 6.0). Stop memberi pakan sementara. Segera taburkan kapur dolomit sebanyak 15-20 gram untuk setiap 1 meter kubik air kolam, lalu sedot dan buang kotoran di dasar kolam. | **DANGER!** Water is too acidic (pH below 6.0). Temporarily stop feeding. Immediately apply dolomite lime at 15-20 grams per cubic meter of water, then siphon and clean bottom waste. |
| **$6.0 - 6.4$** | Peringatan Rendah | Air kolam agak asam (pH 6.0-6.4). Taburkan kapur dolomit sebanyak 10 gram untuk setiap 1 meter kubik air kolam secara merata di sore hari agar keasaman air stabil. | Water is slightly acidic (pH 6.0-6.4). Apply dolomite lime at 10 grams per cubic meter of water evenly in the afternoon to stabilize acidity. |
| **$6.5 - 8.0$** | Ideal | Semua parameter kualitas air kolam berada dalam batas ideal. Kondisi air sangat aman dan menunjang pertumbuhan ikan. Lanjutkan pemantauan berkala. | All water quality parameters are within ideal limits. Water conditions are fully secure for fish growth. Maintain routine monitoring. |
| **$8.1 - 8.5$** | Peringatan Tinggi | Air kolam agak basa (pH 8.1-8.5). Tambahkan molase (tetes tebu) sebanyak 5 ml untuk setiap 1 meter kubik air kolam guna menurunkan pH secara alami. | Water is slightly alkaline (pH 8.1-8.5). Add molasses at 5 ml per cubic meter of water to lower pH naturally. |
| **$> 8.5$** | Kritis Tinggi | Air kolam terlalu basa (pH di atas 8.5). Stop memberi pakan sementara. Tambahkan molase (tetes tebu) sebanyak 10-15 ml untuk setiap 1 meter kubik air kolam dan ganti sebagian (sekitar 15%) air kolam untuk membuang racun amonia. | Water is too alkaline (pH above 8.5). Stop feeding. Add molasses at 10-15 ml per cubic meter of water and replace 15% of pond water to remove toxic ammonia. |

##### C. Parameter: TDS (Total Dissolved Solids)

| Kondisi Nilai | Status | Rekomendasi Tindakan (Bahasa Indonesia) | Action Recommended (English) |
|---|---|---|---|
| **$< 100$ ppm** | Kritis Rendah | Mineral air kolam terlalu encer/sedikit (TDS di bawah 100 ppm). Tambahkan garam krosok (garam ikan) sebanyak 100 gram dan kapur dolomit sebanyak 10 gram untuk setiap 1 meter kubik air kolam agar kandungan mineral air kembali seimbang. | Water minerals are too low (TDS below 100 ppm). Add crude salt at 100 grams and dolomite lime at 10 grams per cubic meter of water to balance minerals. |
| **$100 - 199$ ppm** | Peringatan Rendah | Mineral air kolam agak kurang (TDS 100-199 ppm). Tambahkan garam krosok (garam ikan) sebanyak 50 gram untuk setiap 1 meter kubik air kolam guna menjaga daya tahan tubuh ikan. | Water minerals are slightly low (TDS 100-199 ppm). Add crude salt at 50 grams per cubic meter of water to support fish strength. |
| **$200 - 700$ ppm** | Ideal | Semua parameter kualitas air kolam berada dalam batas ideal. Kondisi air sangat aman dan menunjang pertumbuhan ikan. Lanjutkan pemantauan berkala. | All water quality parameters are within ideal limits. Water conditions are fully secure for fish growth. Maintain routine monitoring. |
| **$701 - 800$ ppm** | Peringatan Tinggi | Zat kotoran terlarut agak tinggi (TDS 701-800 ppm). Sedot dan buang sisa pakan/lumpur di dasar kolam secara tipis-tipis, lalu kurangi porsi pakan harian sebanyak 10%. | Dissolved waste is slightly high (TDS 701-800 ppm). Siphon and clean leftover feed/mud from the bottom lightly, and cut daily feed by 10%. |
| **$> 800$ ppm** | Kritis Tinggi | Zat kotoran terlarut terlalu pekat/kotor (TDS di atas 800 ppm). Segera sedot dan buang kotoran di dasar kolam secara menyeluruh. Ganti sekitar 20% air kolam dengan air bersih baru, dan puasakan ikan (jangan diberi pakan) selama 1 hari agar beban air berkurang. | Dissolved waste is too thick/dirty (TDS above 800 ppm). Siphon and clean bottom sludge thoroughly. Replace 20% of water with fresh water, and fast the fish for 1 day to reduce waste load. |

---

## 🛠️ Tech Stack (Alat yang Digunakan)

### 💻 Frontend (Client-side)
- **React JS** — Library utama pembuatan UI komponen.
- **Vite** — Build-tool modern berkinerja tinggi untuk *module bundling*.
- **Chart.js & React-Chartjs-2** — Visualisasi grafik telemetri dan prediksi.
- **Lucide React** — Paket ikon antarmuka modern.
- **Vanilla CSS** — Custom styling, glassmorphism, responsive grid layouts, keyframe animations.
- **Terser** — Minifikasi dan kompresi bundle produksi (menghapus log konsol).

### ⚙️ Backend (Server-side)
- **FastAPI** — Python web framework modular (REST API).
- **Uvicorn** — Server ASGI berkinerja tinggi untuk menjalankan aplikasi web Python.
- **SQLAlchemy & SQLite** — ORM relasional untuk menyimpan konfigurasi URL spreadsheet, riwayat log scheduler, dan metrik akurasi model LSTM.
- **Keras 3.x & TensorFlow** — Pemuatan, pelatihan ulang, dan inferensi model Deep Learning LSTM.
- **Pandas & NumPy** — Manipulasi larik numerik, prapemrosesan data, pembersihan derau, IQR outlier capping, dan penyiapan sekuens LSTM.
- **Requests & StringIO** — Pengunduhan CSV dan pengolahan data string memori dari Google Sheets.

---

## 🚀 Menjalankan Aplikasi Secara Lokal

### Prasyarat
- Pastikan [Node.js](https://nodejs.org/) (versi 18+) terinstal.
- Pastikan [Python](https://www.python.org/) (versi 3.10+) terinstal.

---

### 1. Menjalankan Backend (FastAPI)

```bash
# Masuk ke folder backend
cd backend

# Buat virtual environment python
python -m venv venv

# Aktifkan virtual environment
# Di Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Di Linux/macOS:
source venv/bin/activate

# Install dependensi backend
pip install fastapi uvicorn sqlalchemy requests pandas numpy keras tensorflow

# Jalankan server FastAPI backend (default port: 8000)
python main.py
```

Server backend akan berjalan di **`http://127.0.0.1:8000`**. Dokumentasi interaktif Swagger API dapat diakses di `http://127.0.0.1:8000/docs`.

---

### 2. Menjalankan Frontend (React)

```bash
# Kembali ke direktori root proyek
cd ..

# Install dependensi node frontend
npm install

# Jalankan server pengembangan Vite
npm run dev
```

Buka tautan lokal yang tertera di terminal — biasanya **`http://localhost:5173`**.

---

## 📊 Menghubungkan Google Sheets

Agar data sensor real-time dapat tervisualisasi di dasbor, ikuti langkah berikut:

1. Buka spreadsheet sensor Anda. Pastikan kolom menggunakan format/header: **`Waktu`** (atau time/tanggal), **`Suhu`**, **`pH`**, **`TDS`**.
2. Klik tombol **Bagikan (Share)** di kanan atas spreadsheet.
3. Pada *Akses Umum*, ubah dari *Dibatasi* menjadi **"Siapa saja yang memiliki link dapat melihat"**.
4. Salin tautan spreadsheet dari address bar browser.
5. Login ke Portal Dasbor menggunakan akun yang sudah diberikan oleh administrator
6. Buka tab **Telemetri Kolam** → klik **Ubah Link Sheet** → tempel tautan → tekan **Sinkronkan Data**.
7. Grafik dan dasbor akan secara dinamis memproksi, membersihkan data, dan menyajikan peramalan baru dari server backend!

---

## 🧪 Menjalankan Pengujian Otomatis (TDD)

Sistem ini dilengkapi dengan suite pengujian otomatis lengkap untuk menguji frontend dan backend secara independen guna mencegah regresi sistem:

### 1. Menjalankan Semua Tes Sekaligus
Gunakan skrip pembantu di direktori root proyek (Windows):
```bash
.\run_tests.bat
```
Skrip ini akan otomatis berpindah folder, menjalankan pengujian backend (`pytest`), lalu menjalankan pengujian frontend (`vitest`).

### 2. Menjalankan Pengujian Frontend Saja
Dari root folder proyek, jalankan:
```bash
# Menjalankan tes sekali (Single Run)
npm run test

# Menjalankan tes dalam mode pengamatan (Watch Mode untuk TDD)
npm run test:watch
```

### 3. Menjalankan Pengujian Backend Saja
Dari root folder proyek, jalankan:
```bash
pytest tests/backend
```
*Catatan: Tes backend otomatis menggunakan database pengujian terpisah (`test_livinglab.db`) dan melakukan mocking jaringan serta model ML agar eksekusi tes berjalan sangat cepat (dalam milidetik).*