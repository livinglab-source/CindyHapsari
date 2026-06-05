# Living Lab - Fisheries - Application Architecture

Dokumen ini menjelaskan struktur arsitektur sistem, aliran data (data flow), model keamanan, dan hierarki komponen dari aplikasi **Living Lab - Fisheries**.

---

## 🏗️ Gambaran Umum Arsitektur

Aplikasi Living Lab - Fisheries dibangun menggunakan arsitektur **Client-Server** dengan aliran data **6-Node Terintegrasi** sebagai berikut:
1. **Sensor Fisik IoT**: Sensor suhu, pH, dan TDS mengumpulkan parameter fisik air kolam secara periodik.
2. **Mikrokontroler ESP32 & Gateway WiFi**: Memproses pembacaan data transduser sensor dan mentransmisikannya ke cloud cache.
3. **Google Sheets Cloud Cache**: Bertindak sebagai tempat penyimpanan data cache mentah awal yang mudah diakses dan diamankan secara online.
4. **FastAPI Backend API Router**: Bertindak sebagai engine backend (FastAPI + Python Uvicorn) yang menarik data spreadsheet, melakukan sanitasi outlier (IQR capping, noise removal), verifikasi JWT sesi admin, serta memproksi request secara aman.
5. **Model Prediksi LSTM Server**: Mesin AI (Keras/TensorFlow) yang memproses data historis harian dan menjalankan inferensi peramalan kualitas air 3 hari ke depan secara non-blocking.
6. **Dashboard Mitigasi Real-Time (React JS)**: Frontend Single Page Application (SPA) responsif yang memvisualisasikan grafik telemetri, grafik prediksi lengkap dengan confidence interval area, serta rekomendasi insight mitigasi biologis.

```mermaid
graph TD
    User([Pengguna / Administrator])
    
    subgraph Client_Side [Aplikasi Frontend - React & Vite]
        App[App.jsx - Root Router & Session Lifecycle]
        Landing[LandingPage.jsx - Public Info & Slideshow]
        About[AboutPage.jsx - Profil Riset & Lab Members]
        Login[LoginModal.jsx - Gerbang Masuk & JWT Storage]
        Dash[Dashboard.jsx - Main Dashboard Layout]
        
        subgraph Views [Dashboard View Modules]
            Over[WaterQualityOverview.jsx - Water Quality Evaluation AWQI & Mitigation]
            Tele[RealTimeTelemetry.jsx - Chart & Config Manager]
            Fore[ForecastInsights.jsx - Deep Prediction & Uncertainty Visualizer]
            Sched[ModelScheduler.jsx - Real-time Logs Console & Progress Bar]
        end
    end

    subgraph Client_Storage [Browser Local Storage]
        LS_Token[(livinglab_session - JWT & Checksum)]
    end

    subgraph Backend_Server [Aplikasi Backend - FastAPI & Python]
        Main[main.py - FastAPI Application Entrypoint]
        Database[(SQLite DB - livinglab.db)]
        
        subgraph Routers [API Routers]
            R_Auth[auth.py - JWT Auth & SHA-256 Verification]
            R_Tele[telemetri.py - CSV Fetcher & Preprocessing]
            R_Pred[prediksi.py - LSTM Prediction cache & controller]
            R_Sched[scheduler.py - Threading scheduler & status API]
        end
        
        subgraph ML_Engine [AI / Machine Learning Engine]
            LSTM[lstm_pred.py - Keras/TensorFlow LSTM Inference & Training]
            Models[[Saved Models - beta_b_suhu, alpha_b_ph, beta_b_tds]]
        end
    end
    
    subgraph External_APIs [External Data Sources]
        GSheets[Google Sheets Server - CSV Export Endpoint]
    end

    User -->|Akses Web| App
    App -->|Renders| Landing
    App -->|Renders| About
    Landing -->|Buka Login| Login
    Login -->|Input Kredensial| R_Auth
    
    %% Session management
    App <-->|Verify Sesi| LS_Token
    Login -->|Save JWT Token| LS_Token
    
    %% Authenticated Access
    App -->|Render if Auth| Dash
    Dash -->|Embed Views| Over
    Dash -->|Embed Views| Tele
    Dash -->|Embed Views| Fore
    Dash -->|Embed Views| Sched

    %% Frontend API requests
    Over -->|GET telemetri| R_Tele
    Over -->|GET prediksi| R_Pred
    Tele -->|GET/POST config| R_Tele
    Fore -->|GET predictions| R_Pred
    Sched -->|GET history / POST run| R_Sched
    
    %% Backend internal flows
    R_Tele -->|Read/Write AppSettings| Database
    R_Tele -->|Fetch CSV| GSheets
    R_Pred -->|Query ModelLog| Database
    R_Pred -->|Load Models & Run Forecast| LSTM
    R_Sched -->|Background thread run| LSTM
    R_Sched -->|Read/Write History & Logs| Database
    
    LSTM -->|Load/Save weights| Models
    GSheets -->|Return CSV text| R_Tele
```

---

## 📂 Struktur Komponen dan Modul

Aplikasi diorganisasikan ke dalam direktori modular untuk menjaga modularitas dan pemeliharaan kode:

```text
fisheries_web/
├── backend/                           # Server-side Python FastAPI Application
│   ├── ml/                            # Machine Learning Engine
│   │   ├── __init__.py
│   │   └── lstm_pred.py               # Preprocessing data & pipeline peramalan LSTM
│   ├── models/
│   │   └── schemas.py                 # Pydantic schemas untuk request/response
│   ├── routers/                       # Endpoint API Modular
│   │   ├── __init__.py
│   │   ├── auth.py                    # Otentikasi JWT & hashing sandi
│   │   ├── telemetri.py               # Penanganan CSV spreadsheet & cache
│   │   ├── prediksi.py                # Visualisasi metrik & penyiapan hasil prediksi
│   │   └── scheduler.py               # Threading scheduler & log console API
│   ├── deploy/                        # Berkas konfigurasi deployment
│   │   └── livinglab-backend.service  # Systemd service unit untuk Linux
│   ├── database.py                    # Model ORM SQLAlchemy & inisialisasi SQLite
│   ├── livinglab.db                   # Database SQLite lokal (relasional)
│   ├── main.py                        # Entrypoint FastAPI & CORS setup
│   └── scheduler.py                   # Daemon scheduler latar belakang harian
├── models_lstm/                       # Bobot model terlatih Keras (.keras)
│   ├── alpha_b_final.keras            # Model pH (Multivariate LSTM)
│   ├── beta_b_suhu_final.keras        # Model Suhu (Univariate LSTM)
│   └── beta_b_tds_final.keras         # Model TDS (Univariate LSTM)
├── public/
│   ├── assets/
│   │   └── logo/
│   │       └── Logo Transparent.png   # Favicon dan identitas utama web
│   └── images/
│       ├── lab_member/                # Foto WebP anggota lab (lama)
│       └── member/                    # 23 Foto WebP anggota riset (WebP optimized)
├── src/
│   ├── assets/                        # Logo dan berkas statis
│   ├── components/                    # Komponen tampilan utama (React)
│   │   ├── AboutPage.jsx              # Profil riset, metodologi AI, & anggota lab
│   │   ├── Dashboard.jsx              # Tata letak dashboard internal
│   │   ├── ForecastInsights.jsx       # Tab Prediksi, AI Insights & pita ketidakpastian
│   │   ├── LandingPage.jsx            # Landing page publik & slideshow
│   │   ├── LoginModal.jsx             # Gerbang masuk terproteksi dengan SHA-256
│   │   ├── ModelScheduler.jsx         # Konsol log scheduler real-time & progress bar
│   │   ├── RealTimeTelemetry.jsx      # Visualisasi telemetri & konfigurasi sheet
│   │   └── WaterQualityOverview.jsx   # Halaman Evaluasi Kualitas Air (AWQI) & Mitigasi
│   ├── App.css                        # Style pendukung root
│   ├── App.jsx                        # Komponen root, router hash & halaman fallback 404
│   ├── index.css                      # Design system (CSS Variables, keyframe animations, dark mode)
│   └── main.jsx                       # Entrypoint React DOM mounting
├── tests/                             # Rangkaian Pengujian Otomatis (TDD)
│   ├── backend/                       # Pengujian API Backend (Pytest)
│   │   ├── conftest.py                # Konfigurasi database test & client fixture
│   │   ├── test_auth.py               # Pengujian JWT & validasi login
│   │   ├── test_prediction.py         # Uji model prediction API & cache
│   │   ├── test_scheduler.py          # Uji asinkron scheduler thread & status API
│   │   └── test_telemetry.py          # Uji parser CSV & fetcher Google Sheets
│   └── frontend/                      # Pengujian UI/React Frontend (Vitest)
│       ├── App.test.jsx               # Uji route rendering & sync local session
│       ├── ForecastInsights.test.jsx  # Uji chart visualizer & fallback prediction
│       ├── LandingPage.test.jsx       # Uji UI landing page & slideshow controller
│       ├── RealTimeTelemetry.test.jsx # Uji parser, scheduler UI & downsampling
│       ├── setup.js                   # Mocking headless DOM environment
│       └── WaterQualityOverview.test.jsx # Uji WQI, status, mitigasi & range selector
├── Architecture.md                    # Dokumen Arsitektur Sistem (Dokumen ini)
├── README.md                          # Panduan instalasi dan penggunaan
├── eslint.config.js                   # Konfigurasi linting ESLint
├── package.json                       # Konfigurasi dependensi project frontend
├── package-lock.json                  # Catatan versi eksak dependensi frontend
├── progress.md                        # Catatan perkembangan fase proyek
├── run_tests.bat                      # Script batch pembantu eksekusi seluruh pengujian (pytest & vitest)
├── vite.config.js                     # Konfigurasi build tool Vite
└── vitest.config.js                   # Konfigurasi Vitest untuk frontend testing
```

---

## 🔄 Aliran Data Utama (Main Data Flows)

### 1. Proksi dan Caching Telemetri Google Spreadsheet
1. Administrator mengatur URL spreadsheet melalui frontend, disimpan secara persisten di database `SQLite` (`app_settings` table) oleh backend.
2. Saat data diminta, backend FastAPI mengirimkan HTTP GET request ke Google Sheets export CSV endpoint.
3. Spreadsheet mengembalikan CSV mentah. Backend melakukan parsing baris demi baris, mengekstrak parameter `suhu`, `ph`, `tds`, dan `time`.
4. Data dilewatkan ke pipeline prapemrosesan (`preprocess_telemetry_data` di `lstm_pred.py`) yang melakukan:
   - Pengisian nilai hilang (*forward-fill* & *backward-fill*).
   - Penanganan derau sensor (TDS <= 0 dianulir & diinterpolasi linier).
   - Batasan rentang parameter (TDS maksimal 1000 ppm).
   - Penyaringan anomali menggunakan IQR (Interquartile Range) Outlier Capping.
   - Downsampling cerdas ke interval 15 menit jika dataset sangat besar untuk menghemat ruang memori.
5. Data telemetri bersih dikembalikan ke frontend (maksimal 100.000 baris terbaru untuk kinerja cepat) dan ditampilkan dalam grafik Chart.js.

### 2. Pipeline Prediksi LSTM
1. Backend membaca data telemetri yang telah dide-noise.
2. Data diagregasikan menjadi rata-rata harian (5 hari terakhir). Jika data riwayat kurang dari 5 hari, backend melakukan padding dinamis berdasarkan tanggal mundur.
3. Nilai input diskalakan dengan *MinMaxScaler bounds* sebelum dilewatkan ke model LSTM Keras.
4. Model LSTM memprediksi tren 3 hari ke depan (H+1, H+2, H+3) secara multivariate (model pH) dan univariate (Suhu & TDS).
5. Hasil prediksi dikonversi kembali (descaling) dan dikembalikan ke frontend bersama area ketidakpastian (*confidence interval area*) untuk digambar.
6. Rekomendasi tindakan biologis preventif (AI Insights) dihasilkan secara reaktif berdasarkan tren nilai prediksi ini.

### 3. Background Scheduler Non-Blocking
1. Daemon scheduler berjalan di latar belakang backend Python (threading loop).
2. Secara harian (setiap tengah malam), scheduler melakukan penarikan data baru dari spreadsheet, melatih ulang ketiga model LSTM selama 3 epoch dengan data terbaru, menyimpan bobot baru, dan menghitung peramalan baru.
3. Admin juga dapat memicu scheduler secara manual via tab **Scheduler Model** di frontend.
4. Pemicuan manual meluncurkan thread latar belakang non-blocking. Progres (0-100%) dan baris log eksekusi terminal disajikan real-time ke frontend via API `/api/scheduler/status` dengan teknik polling.

### 4. Perhitungan Arithmetic Water Quality Index (AWQI) & Sistem Mitigasi Dwi-Bahasa
1. Frontend memicu pemrosesan WQI secara real-time berdasarkan data sensor terbaru atau data prediksi harian (H+1, H+2, H+3) yang dipilih pengguna.
2. Setiap parameter (Suhu, pH, TDS) dikonversi menjadi sub-indeks kualitas (skala 0-100) menggunakan batas ideal dan batas kritis berikut:
   - **Suhu**: Ideal 26.0–30.0°C (Batas kritis <=20.0°C atau >=36.0°C).
   - **pH**: Ideal 6.5–8.0 (Batas kritis <=5.0 atau >=9.5).
   - **TDS**: Ideal 200–700 ppm (Batas kritis <=50 ppm atau >=1000 ppm).
3. Indeks Kualitas Air Keseluruhan (AWQI) dihitung menggunakan pembobotan terbobot aritmatika:
   $$\text{AWQI} = (\text{Score}_{\text{Suhu}} \times 0.3) + (\text{Score}_{\text{pH}} \times 0.4) + (\text{Score}_{\text{TDS}} \times 0.3)$$
4. Nilai AWQI divisualisasikan menggunakan dua dial setengah lingkaran kustom SVG (menyerupai meteran bensin kendaraan) dengan jarum yang digambar secara presisi menggunakan kalkulasi trigonometri JavaScript agar kompatibel di seluruh browser tanpa kegagalan pivot origin CSS.
5. Jika parameter air berada dalam kondisi buruk atau peringatan, sistem akan menampilkan rekomendasi aksi mitigasi taktis berbasis aturan (*rule-based*) yang ditulis dengan bahasa yang disederhanakan dan lazim bagi petani untuk memudahkan pemahaman aksi di lapangan. Dokumen ini mendukung Bahasa Indonesia & Inggris.

---

## 🔒 Model Keamanan Aplikasi (Security Model)

Aplikasi menerapkan model keamanan client-server:

### 1. Keamanan Akses (Otentikasi JWT & SHA-256)
- Kredensial tidak disimpan dalam berkas bundel frontend. Verifikasi login dilakukan di sisi backend.
- Password administrator (`LivingLab2026'`) dan email (`livinglab@undiksha.ac.id`) di-hash menggunakan SHA-256 dan diverifikasi terhadap variabel lingkungan/konfigurasi backend (`ADMIN_PASS_HASH` dan `ADMIN_USER_HASH`).
- Sesi sukses ditandai dengan pembuatan token JWT (HS256) berdurasi kedaluwarsa **2 jam (7200 detik)**.
- Token JWT disimpan di `localStorage` frontend (`livinglab_session`) beserta checksum tanda tangan sederhana untuk mencegah manipulasi data sesi secara lokal.
- Upaya masuk salah dibatasi maksimal 5 kali sebelum lockout 30 detik untuk mencegah serangan brute force.

### 2. Validasi Input & Proteksi SSRF
- Isian URL Google Sheets divalidasi ketat di sisi backend: harus diawali dengan domain resmi HTTPS `docs.google.com/spreadsheets` dan ID dokumen disaring menggunakan regex `/^[a-zA-Z0-9-_]+$/` untuk menghentikan serangan SSRF (Server-Side Request Forgery) dan pembacaan berkas lokal server.
- Seluruh isian input form (email, password) dibatasi panjang karakternya (maksimal 50 untuk email, 30 untuk password) dan difilter dari payload SQL Injection dan tag XSS HTML (`<script`).
- Nilai stempel waktu CSV disanitasi dari tanda kutip, backslash (`\`), dan tanda kurung siku HTML (`<`, `>`) guna menolak eksploitasi XSS tersimpan melalui manipulasi berkas spreadsheet eksternal.

---

## 🧪 Sistem Pengujian dan Metodologi TDD (Test-Driven Development)

Sistem ini menerapkan TDD secara komprehensif untuk memastikan bahwa pembaruan fitur baru tidak merusak (*regression*) fungsionalitas yang sudah ada sebelumnya. Pengujian dipisahkan secara modular antara sisi backend dan frontend:

```mermaid
graph TD
    subgraph Test_Runner [Rangkaian Pengujian - run_tests.bat]
        Pytest[pytest - Pengujian Backend API]
        Vitest[vitest - Pengujian Frontend React]
    end

    subgraph Backend_Tests [Komponen Test Backend]
        T_Conf[conftest.py - SQLite Test DB & Client Fixtures]
        T_Auth[test_auth.py - Pengujian JWT & Validasi Login]
        T_Tele[test_telemetry.py - Mocking Fetch CSV & Parser Sheets]
        T_Pred[test_prediction.py - Verifikasi Format Respon & Cache]
        T_Sched[test_scheduler.py - Thread Latar Belakang & Status API]
    end

    subgraph Frontend_Tests [Komponen Test Frontend]
        T_Setup[setup.js - Mocking Window.matchMedia & Canvas]
        T_App[App.test.jsx - Validasi Rute & Sync Sesi Lokal]
        T_Tele_F[RealTimeTelemetry.test.jsx - Uji Date-Parser & Downsampler]
    end

    Pytest --> T_Conf
    T_Conf --> T_Auth & T_Tele & T_Pred & T_Sched
    
    Vitest --> T_Setup
    T_Setup --> T_App & T_Tele_F
```

### 1. Arsitektur Pengujian Backend (Python FastAPI & Pytest)
* **Isolasi Database**: Pengujian backend menggunakan database SQLite temporer khusus (`test_livinglab.db`) yang dikonfigurasi melalui [conftest.py](file:///d:/Kampus/Smart%20Fisheries/fisheries_web/tests/backend/conftest.py). Menggunakan mekanisme *fixture* Pytest, skema database dibuat di awal sesi pengujian dan dihapus setelah seluruh pengujian selesai.
* **Transaksi Rollback per Test Case**: Setiap fungsi tes dijalankan dalam transaksi database sendiri yang otomatis di-rollback setelah tes selesai (`db_session` fixture). Hal ini memastikan bahwa data yang dimasukkan dalam satu tes tidak meracuni tes lainnya.
* **Mocking Pipeline ML & Jaringan**: Karena model LSTM Keras/TensorFlow memakan waktu lama untuk dimuat dan dilatih, fungsi peramalan (`predict_all`) dan pelatihan ulang (`retrain_all`) di-mock menggunakan modul `unittest.mock` dari Python. HTTP Request ke Google Sheets juga di-mock untuk mengembalikan string CSV statis tanpa bergantung pada konektivitas internet.
* **Isolasi Global State**: Variabel status scheduler global (`scheduler_status`) direset ke nilai awal (`running = False`) secara eksplisit sebelum pengetesan manual dilakukan guna menghindari kegagalan asinkron akibat jalannya thread latar belakang dari tes sebelumnya.

### 2. Arsitektur Pengujian Frontend (React & Vitest)
* **Lingkungan Headless Terisolasi**: Pengujian frontend berjalan di atas **Vitest** dengan emulator DOM **Happy DOM** yang ringan dan cepat, serta sepenuhnya kompatibel dengan eksekusi Node.js versi lama (Node v18+).
* **Ekstensi Matchers & Mocking Canvas**: Menggunakan `@testing-library/jest-dom` untuk asersi elemen visual. Operasi penggambaran kanvas partikel dan gradien latar belakang yang biasanya memicu *crash* di lingkungan headless di-mock secara aman melalui modul `setup.js`.
* **Pengujian Parser & Downsampler**: Fungsi pembersihan tanggal (`parseDateSafe`), deteksi format tanggal (`detectSheetDateFormat`), dan perampingan data ke interval 15 menit (`downsampleTo15Min`) diuji secara unit menggunakan beragam variasi input (nilai anomali, string rusak, zona waktu berbeda) untuk memastikan algoritma pembersihan data di klien sangat andal.
* **Verifikasi Router & Siklus Sesi**: Pengujian integrasi mensimulasikan penyimpanan sesi `localStorage` yang terenkripsi tanda tangan SHA-256 untuk memverifikasi kebenaran logika perutean root (`App.jsx`) dan memastikan admin tidak diarahkan secara salah (*flash-redirect*) ke halaman beranda saat melakukan penyegaran halaman.

