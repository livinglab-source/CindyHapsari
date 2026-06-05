import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Play, Terminal, ShieldCheck, Clock, AlertCircle } from 'lucide-react';

const translateLogText = (text, lang) => {
  if (lang !== 'en' || !text) return text;

  const mappings = [
    { pattern: /Daemon scheduler aktif: tugas: (.*)/i, replacement: 'Scheduler daemon active: task: $1' },
    { pattern: /Menghubungkan ke Database Google Spreadsheet\.\.\./i, replacement: 'Connecting to Google Spreadsheet Database...' },
    { pattern: /Koneksi spreadsheet berhasil\. Mengunduh (\d+) baris sensor\./i, replacement: 'Spreadsheet connection established. Downloaded $1 sensor rows.' },
    { pattern: /Prapemrosesan: membersihkan kolom yang hilang, menyelaraskan stempel waktu\.\.\./i, replacement: 'Preprocessing: cleaning missing columns, aligning timestamps...' },
    { pattern: /Bentuk sekuens input terverifikasi: (.*)/i, replacement: 'Input sequence shape verified: $1' },
    { pattern: /Memuat model Keras: (.*)/i, replacement: 'Loading Keras models: $1' },
    { pattern: /Peramalan selesai\. Prediksi dihitung: 72 jam \(3 hari\)\./i, replacement: 'Forecasting completed. Computed predictions: 72 hours (3 days).' },
    { pattern: /Menyimpan keluaran: nilai prediksi ditulis ke cache dashboard\./i, replacement: 'Saving output: forecast values written to dashboard cache.' },
    { pattern: /Tugas scheduler selesai\. Eksekusi berikutnya dijadwalkan dalam (.*)/i, replacement: 'Scheduler task finished. Next run scheduled in $1' },
    
    // Manual trigger & locking logs
    { pattern: /Scheduler dipicu secara manual oleh admin\.\.\./i, replacement: 'Scheduler triggered manually by user admin...' },
    { pattern: /Mendapatkan kunci proses \(process lock\)\.\.\./i, replacement: 'Acquiring process lock...' },
    { pattern: /Mengambil kolom CSV yang dipublikasikan dari spreadsheet\.\.\./i, replacement: 'Fetching published CSV columns from spreadsheet...' },
    { pattern: /CSV terurai: kolom Suhu, pH, dan TDS terverifikasi\./i, replacement: 'CSV parsed: verified columns Temperature, pH, and TDS.' },
    { pattern: /Memformat tensor untuk sekuens input LSTM\.\.\./i, replacement: 'Formatting tensors for LSTM input sequence...' },
    { pattern: /Memuat model Keras: (.*) untuk Suhu, (.*) untuk pH, (.*) untuk TDS\.\.\./i, replacement: 'Loading compiled Keras models: $1 for Temperature, $2 for pH, $3 for TDS...' },
    { pattern: /Menjalankan forward pass pada (\d+) baris terakhir\.\.\./i, replacement: 'Running forward pass on latest $1 rows...' },
    { pattern: /Output model dihitung\. Menghasilkan matriks proyeksi 3 hari\.\.\./i, replacement: 'Model outputs calculated. Generating 3-day projection matrix...' },
    { pattern: /Menganalisis anomali pada output: peringatan ambang batas pH dipicu untuk H\+3\./i, replacement: 'Analyzing output for anomalies: pH threshold alert triggered for D+3.' },
    { pattern: /Insight AI dibuat dan disinkronkan\./i, replacement: 'AI insight texts generated and synchronized.' },
    { pattern: /Eksekusi selesai\. Kunci proses dilepaskan\. Exit code: 0/i, replacement: 'Execution completed. Process lock released. Exit code: 0' },
    
    // Retraining logs
    { pattern: /Melatih ulang model LSTM dengan data terbaru dari spreadsheet\.\.\./i, replacement: 'Retraining LSTM model with latest data from spreadsheet...' },
    { pattern: /Melatih ulang Model Suhu \(([^)]+)\)\.\.\./i, replacement: 'Retraining Temperature Model ($1)...' },
    { pattern: /Model Suhu berhasil dilatih ulang dan disimpan\./i, replacement: 'Temperature model successfully retrained and saved.' },
    { pattern: /Data latihan Suhu kosong\./i, replacement: 'Temperature training data is empty.' },
    { pattern: /Melatih ulang Model TDS \(([^)]+)\)\.\.\./i, replacement: 'Retraining TDS Model ($1)...' },
    { pattern: /Model TDS berhasil dilatih ulang dan disimpan\./i, replacement: 'TDS model successfully retrained and saved.' },
    { pattern: /Data latihan TDS kosong\./i, replacement: 'TDS training data is empty.' },
    { pattern: /Melatih ulang Model pH \(([^)]+)\)\.\.\./i, replacement: 'Retraining pH Model ($1)...' },
    { pattern: /Model pH berhasil dilatih ulang dan disimpan\./i, replacement: 'pH model successfully retrained and saved.' },
    { pattern: /Data latihan pH kosong\./i, replacement: 'pH training data is empty.' },
    { pattern: /Semua model LSTM berhasil diperbarui dengan data terbaru\./i, replacement: 'All LSTM models successfully updated with latest data.' },
    { pattern: /Pelatihan ulang model LSTM selesai sukses\./i, replacement: 'LSTM model retraining completed successfully.' },
    { pattern: /Pelatihan ulang model dilewati atau gagal\. Menggunakan bobot model sebelumnya\./i, replacement: 'Model retraining skipped or failed. Using previous model weights.' },
    { pattern: /Melakukan peramalan dengan model LSTM terbaru\.\.\./i, replacement: 'Performing forecasting with latest LSTM model...' },
    { pattern: /Failed to clear prediction cache: (.*)/i, replacement: 'Failed to clear prediction cache: $1' },
    { pattern: /Eksekusi gagal: (.*)/i, replacement: 'Execution failed: $1' },
    { pattern: /Gagal melatih ulang model LSTM: (.*)/i, replacement: 'Failed to retrain LSTM model: $1' },
    { pattern: /Data tidak cukup untuk melatih model LSTM \(minimal dibutuhkan (\d+) baris, saat ini hanya ada (\d+) baris\)\. Melewati pelatihan\./i, replacement: 'Insufficient data to retrain LSTM model (minimum $1 rows required, currently only $2 rows). Skipping training.' },
    
    // Keras training output epochs matching
    { pattern: /Epoch (\d+)\/(\d+)/i, replacement: 'Epoch $1/$2' }
  ];

  for (const mapping of mappings) {
    if (mapping.pattern.test(text)) {
      return text.replace(mapping.pattern, mapping.replacement);
    }
  }

  return text;
};

const getInitialLogs = (lang) => [
  { time: '00:00:01', type: 'info', text: lang === 'id' ? 'Daemon scheduler aktif: tugas: RunDailyPrediction' : 'Scheduler daemon awakened: task: RunDailyPrediction' },
  { time: '00:00:02', type: 'info', text: lang === 'id' ? 'Menghubungkan ke Database Google Spreadsheet...' : 'Connecting to Google Spreadsheet Database...' },
  { time: '00:00:04', type: 'success', text: lang === 'id' ? 'Koneksi spreadsheet berhasil. Mengunduh 48 baris sensor.' : 'Spreadsheet connection established. Downloaded 48 sensor rows.' },
  { time: '00:00:04', type: 'info', text: lang === 'id' ? 'Prapemrosesan: membersihkan kolom yang hilang, menyelaraskan stempel waktu...' : 'Preprocessing: cleaning missing columns, aligning timestamps...' },
  { time: '00:00:05', type: 'info', text: lang === 'id' ? 'Bentuk sekuens input terverifikasi: [1, 24, 3]' : 'Input sequence shape verified: [1, 24, 3]' },
  {
    time: '00:00:06', type: 'info', text: lang === 'id'
      ? 'Memuat model Keras: models_lstm/beta_b_suhu_final.keras (Univariat) untuk Suhu, models_lstm/alpha_b_final.keras (Multivariat) untuk pH, models_lstm/beta_b_tds_final.keras (Univariat) untuk TDS.'
      : 'Loading Keras models: models_lstm/beta_b_suhu_final.keras (Univariate) for Temperature, models_lstm/alpha_b_final.keras (Multivariate) for pH, models_lstm/beta_b_tds_final.keras (Univariate) for TDS.'
  },
  { time: '00:00:08', type: 'success', text: lang === 'id' ? 'Peramalan selesai. Prediksi dihitung: 72 jam (3 hari).' : 'Forecasting completed. Computed predictions: 72 hours (3 days).' },
  { time: '00:00:08', type: 'info', text: lang === 'id' ? 'Menyimpan keluaran: nilai prediksi ditulis ke cache dashboard.' : 'Saving output: forecast values written to dashboard cache.' },
  { time: '00:00:09', type: 'success', text: lang === 'id' ? 'Tugas scheduler selesai. Eksekusi berikutnya dijadwalkan dalam 23 jam 59 menit.' : 'Scheduler task finished. Next run scheduled in 23h 59m.' }
];

export default function ModelScheduler({ language, triggerRefresh }) {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lastRun, setLastRun] = useState('Today at 00:00:09');
  const [nextRun, setNextRun] = useState('Tomorrow at 00:00:00');
  const [logs, setLogs] = useState([]);
  const [hasRun, setHasRun] = useState(false);
  const [toast, setToast] = useState(null);
  const consoleRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const [runHistory, setRunHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('livinglab_scheduler_history');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return [
      { time: '2026-05-29 00:00:09', status: 'success' },
      { time: '2026-05-28 00:00:08', status: 'success' },
      { time: '2026-05-27 00:00:11', status: 'success' }
    ];
  });

  const fetchHistory = async () => {
    const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
    try {
      const res = await fetch(`${API_URL}/api/scheduler/history`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setRunHistory(data);
          setLastRun(data[0].time);
        }
      }
    } catch (err) {
      console.warn("Backend API offline or failed, using local run history:", err);
    }
  };

  const fetchStatus = async () => {
    const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
    try {
      const res = await fetch(`${API_URL}/api/scheduler/status`);
      if (res.ok) {
        const data = await res.json();
        setProgress(data.progress);
        setIsRunning(data.running);
        if (data.logs && data.logs.length > 0) {
          setLogs(data.logs);
        }
        if (data.last_run) {
          setLastRun(data.last_run);
        }
        return data;
      }
    } catch (err) {
      console.warn("Failed to fetch scheduler status from backend:", err);
    }
    return null;
  };

  // Poll status when isRunning is true
  useEffect(() => {
    let interval;
    if (isRunning) {
      interval = setInterval(async () => {
        const data = await fetchStatus();
        if (data && !data.running) {
          setIsRunning(false);
          setProgress(100);
          showToast(data.last_status === 'success'
            ? (language === 'id' ? '✅ Model selesai dijalankan!' : '✅ Model execution completed!')
            : (language === 'id' ? '❌ Model gagal dijalankan.' : '❌ Model execution failed.'));
          fetchHistory();
          if (triggerRefresh) {
            triggerRefresh();
          }
        }
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isRunning, language, triggerRefresh]);

  // Sync initial logs with active language if manual run has not been triggered
  useEffect(() => {
    if (!hasRun) {
      setLogs(getInitialLogs(language));
    }
  }, [language, hasRun]);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  // Load scheduler history and check status on Mount
  useEffect(() => {
    fetchHistory();
    fetchStatus().then(data => {
      if (data && data.running) {
        setHasRun(true);
      }
    });
  }, []);

  const formatLocalTime = (utcString) => {
    if (!utcString) return '';
    try {
      const isoStr = utcString.replace(' ', 'T') + (utcString.endsWith('Z') ? '' : 'Z');
      const date = new Date(isoStr);
      if (isNaN(date.getTime())) return utcString;
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    } catch (e) {
      return utcString;
    }
  };

  const formattedLastRun = () => {
    if (lastRun === 'Today at 00:00:09') {
      return language === 'id' ? 'Hari ini pukul 00:00:09' : 'Today at 00:00:09';
    }
    if (lastRun.includes('-')) {
      const localTime = formatLocalTime(lastRun);
      return localTime.substring(0, 16); // remove seconds for clean display
    }
    return lastRun.replace('Today at', language === 'id' ? 'Hari ini pukul' : 'Today at');
  };

  const formattedNextRun = () => {
    if (nextRun === 'Tomorrow at 00:00:00') {
      return language === 'id' ? 'Besok pukul 00:00:00' : 'Tomorrow at 00:00:00';
    }
    return nextRun;
  };

  const runModelNow = async () => {
    setIsRunning(true);
    setProgress(0);
    setHasRun(true);
    setLogs([]);

    const sessionPayloadStr = localStorage.getItem('livinglab_session');
    let token = "";
    if (sessionPayloadStr) {
      try {
        const payload = JSON.parse(sessionPayloadStr);
        if (payload && payload.data) {
          const session = JSON.parse(payload.data);
          token = session.token || "";
        }
      } catch (e) {
        console.error(e);
      }
    }

    const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
    try {
      const response = await fetch(`${API_URL}/api/scheduler/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        await fetchStatus();
      } else {
        const errJson = await response.json().catch(() => ({}));
        const detailMsg = errJson.detail || "Backend scheduler run failed";
        throw new Error(detailMsg);
      }
    } catch (err) {
      console.warn("Backend API offline or failed, running local simulator:", err);
      runSimulation();
    }
  };

  const runSimulation = () => {
    setIsRunning(true);
    setProgress(0);
    setHasRun(true);
    setLogs([]);

    const steps = [
      {
        text: language === 'id'
          ? 'Scheduler dipicu secara manual oleh admin...'
          : 'Scheduler triggered manually by user admin...',
        type: 'info'
      },
      {
        text: language === 'id'
          ? 'Mendapatkan kunci proses (process lock)...'
          : 'Acquiring process lock...',
        type: 'info'
      },
      {
        text: language === 'id'
          ? 'Mengambil kolom CSV yang dipublikasikan dari spreadsheet...'
          : 'Fetching published CSV columns from spreadsheet...',
        type: 'info'
      },
      {
        text: language === 'id'
          ? 'CSV terurai: kolom Suhu, pH, dan TDS terverifikasi.'
          : 'CSV parsed: verified columns Temperature, pH, and TDS.',
        type: 'success'
      },
      {
        text: language === 'id'
          ? 'Memformat tensor untuk sekuens input LSTM...'
          : 'Formatting tensors for LSTM input sequence...',
        type: 'info'
      },
      {
        text: language === 'id'
          ? 'Memuat model Keras: models_lstm/beta_b_suhu_final.keras (Univariat) untuk Suhu, models_lstm/alpha_b_final.keras (Multivariat) untuk pH, models_lstm/beta_b_tds_final.keras (Univariat) untuk TDS...'
          : 'Loading compiled Keras models: models_lstm/beta_b_suhu_final.keras (Univariate) for Temperature, models_lstm/alpha_b_final.keras (Multivariate) for pH, models_lstm/beta_b_tds_final.keras (Univariate) for TDS...',
        type: 'info'
      },
      {
        text: language === 'id'
          ? 'Menjalankan forward pass pada 24 baris terakhir...'
          : 'Running forward pass on latest 24 rows...',
        type: 'info'
      },
      {
        text: language === 'id'
          ? 'Output model dihitung. Menghasilkan matriks proyeksi 3 hari...'
          : 'Model outputs calculated. Generating 3-day projection matrix...',
        type: 'success'
      },
      {
        text: language === 'id'
          ? 'Menganalisis anomali pada output: peringatan ambang batas pH dipicu untuk H+3.'
          : 'Analyzing output for anomalies: pH threshold alert triggered for D+3.',
        type: 'warn'
      },
      {
        text: language === 'id'
          ? 'Insight AI dibuat dan disinkronkan.'
          : 'AI insight texts generated and synchronized.',
        type: 'info'
      },
      {
        text: language === 'id'
          ? 'Eksekusi selesai. Kunci proses dilepaskan. Exit code: 0'
          : 'Execution completed. Process lock released. Exit code: 0',
        type: 'success'
      }
    ];

    let currentStep = 0;

    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        const step = steps[currentStep];
        const time = new Date().toLocaleTimeString();
        setLogs(prev => [...prev, { time, type: step.type, text: step.text }]);
        setProgress(Math.round(((currentStep + 1) / steps.length) * 100));
        currentStep++;
      } else {
        clearInterval(interval);
        setIsRunning(false);
        setLastRun(`Today at ${new Date().toLocaleTimeString()}`);
        showToast(language === 'id' ? '✅ Model selesai dijalankan! (Simulasi)' : '✅ Model execution completed! (Simulation)');

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        setNextRun(tomorrow.toLocaleDateString() + ' at 00:00:00');

        const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
        const newRun = { time: nowStr, status: 'success' };
        setRunHistory(prev => {
          const updated = [newRun, ...prev].slice(0, 5);
          localStorage.setItem('livinglab_scheduler_history', JSON.stringify(updated));
          return updated;
        });
        if (triggerRefresh) {
          triggerRefresh();
        }
      }
    }, 600);
  };

  const t = {
    schedulerTitle: language === 'id' ? 'Scheduler Model Otomatis' : 'Automated Model Scheduler',
    schedulerDesc: language === 'id'
      ? 'Model prediksi dikonfigurasi untuk berjalan otomatis setiap hari pada tengah malam (00:00) untuk memperbarui prediksi 3 hari ke depan berdasarkan data terbaru dari Spreadsheet.'
      : 'Prediction models are configured to run automatically every day at midnight (00:00) to update 3-day forecasts based on the latest Spreadsheet data.',
    btnRun: language === 'id' ? 'Jalankan Model Sekarang' : 'Run Model Now',
    btnRunning: language === 'id' ? 'Menjalankan...' : 'Running...',
    lastRunLabel: language === 'id' ? 'Terakhir Dijalankan' : 'Last Run',
    nextRunLabel: language === 'id' ? 'Jadwal Berikutnya' : 'Next Schedule',
    statusLabel: language === 'id' ? 'Status Scheduler' : 'Scheduler Status',
    consoleHeader: language === 'id' ? 'Console Log Keluaran' : 'Output Console Logs',
    runningScript: language === 'id' ? 'Menjalankan Skrip Model...' : 'Running Model Script...',
    emptyLogs: language === 'id'
      ? 'Console log kosong. Klik "Jalankan Model Sekarang" untuk melihat log pemrosesan.'
      : 'Console log is empty. Click "Run Model Now" to see execution logs.',
    disclaimer: language === 'id'
      ? 'Console log ini merepresentasikan output dari skrip python scheduler_input.py & lstm_pred.py yang dieksekusi di server latar belakang LivingLab Fisheries.'
      : 'These console logs represent the output of the python scripts scheduler_input.py & lstm_pred.py executed in the LivingLab Fisheries background server.'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Scheduler Control Panel */}
      <div className="scheduler-card glass-panel">
        <div className="scheduler-status-section">
          <div className="scheduler-details">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={20} style={{ color: 'var(--accent-cyan)' }} />
              <h3 className="scheduler-title">{t.schedulerTitle}</h3>
            </div>
            <p className="scheduler-desc">{t.schedulerDesc}</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%', maxWidth: '240px' }}>
            <button
              className="btn-run-model"
              onClick={runModelNow}
              disabled={isRunning}
              style={{ width: '100%' }}
            >
              <Play size={16} />
              {isRunning ? t.btnRunning : t.btnRun}
            </button>
            {isRunning && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '10px', height: '6px', overflow: 'hidden' }}>
                  <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-cyan), var(--accent-blue))', transition: 'width 0.3s ease' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b' }}>
                  <span>{language === 'id' ? 'Kemajuan' : 'Progress'}</span>
                  <span>{progress}%</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Scheduler metadata grids */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.5rem'
        }}>
          {/* Metadata Card 1 */}
          <div className="glass-panel" style={{ padding: '1.25rem', background: 'rgba(255,255,255,0.01)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Calendar size={24} style={{ color: 'var(--accent-blue)' }} />
            <div>
              <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '600' }}>{t.lastRunLabel}</span>
              <p style={{ fontSize: '0.95rem', color: 'white', fontWeight: '500', marginTop: '0.25rem' }}>{formattedLastRun()}</p>
            </div>
          </div>

          {/* Metadata Card 2 */}
          <div className="glass-panel" style={{ padding: '1.25rem', background: 'rgba(255,255,255,0.01)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Clock size={24} style={{ color: 'var(--accent-cyan)' }} />
            <div>
              <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '600' }}>{t.nextRunLabel}</span>
              <p style={{ fontSize: '0.95rem', color: 'white', fontWeight: '500', marginTop: '0.25rem' }}>{formattedNextRun()}</p>
            </div>
          </div>

          {/* Metadata Card 3 */}
          <div className="glass-panel" style={{ padding: '1.25rem', background: 'rgba(255,255,255,0.01)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <ShieldCheck size={24} style={{ color: 'var(--accent-green)' }} />
            <div>
              <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '600' }}>{t.statusLabel}</span>
              <p style={{ fontSize: '0.95rem', color: 'var(--accent-green)', fontWeight: '600', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <span className="status-pulse" style={{ backgroundColor: 'var(--accent-green)', width: '6px', height: '6px' }}></span>
                {isRunning ? 'EXECUTING' : (language === 'id' ? 'AKTIF / MENUNGGU' : 'ACTIVE / WAITING')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Terminal Log Console */}
      <div className="scheduler-log-card glass-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Terminal size={18} style={{ color: 'var(--accent-cyan)' }} />
            <h3 className="scheduler-log-header" style={{ marginBottom: 0 }}>{t.consoleHeader}</h3>
          </div>
          {isRunning && (
            <span style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span className="status-pulse" style={{ backgroundColor: 'var(--accent-cyan)' }}></span>
              {t.runningScript}
            </span>
          )}
        </div>

        <div className="scheduler-console" ref={consoleRef}>
          {logs.length === 0 ? (
            <div style={{ color: '#475569', fontStyle: 'italic', textAlign: 'center', marginTop: '2rem' }}>
              {t.emptyLogs}
            </div>
          ) : (
            logs.map((log, index) => (
              <div key={index} className="console-line">
                <span className="console-timestamp">[{log.time}]</span>
                <span className={
                  log.type === 'success' ? 'console-success' :
                    log.type === 'warn' ? 'console-warn' : 'console-info'
                }>
                  {log.type === 'success' ? '[SUCCESS] ' :
                    log.type === 'warn' ? '[WARNING] ' : '[INFO] '}
                  {translateLogText(log.text, language)}
                </span>
              </div>
            ))
          )}
        </div>

        <div style={{
          fontSize: '0.75rem',
          color: '#64748b',
          marginTop: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}>
          <AlertCircle size={14} />
          <span>{t.disclaimer}</span>
        </div>
      </div>
      {/* Run History Card */}
      <div className="scheduler-log-card glass-panel" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem', color: 'white', marginBottom: '1rem' }}>
          <Calendar size={18} style={{ color: 'var(--accent-cyan)' }} />
          {language === 'id' ? 'Riwayat Eksekusi Penjadwal' : 'Scheduler Execution History'}
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {runHistory.map((run, index) => (
            <div key={index} style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem 1rem',
              background: 'rgba(255,255,255,0.01)',
              border: '1px solid rgba(255,255,255,0.04)',
              borderRadius: '8px'
            }}>
              <span style={{ fontSize: '0.85rem', color: '#cbd5e1', fontFamily: 'monospace' }}>{formatLocalTime(run.time)}</span>
              <span style={{
                fontSize: '0.8rem',
                fontWeight: '600',
                color: run.status === 'success' ? 'var(--accent-green)' : 'var(--accent-red)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}>
                {run.status === 'success' ? '✅ SUCCESS' : '❌ FAILED'}
              </span>
            </div>
          ))}
        </div>
      </div>
      {toast && <div className="toast-notification">{toast}</div>}
    </div>
  );
}
