import React, { useState, useEffect } from 'react';
import { Activity, Thermometer, Droplet, Layers, AlertTriangle, ShieldCheck, HelpCircle, Loader2 } from 'lucide-react';

// Unit Weights: pH (0.4), Suhu (0.3), TDS (0.3)
const wSuhu = 0.3;
const wPh = 0.4;
const wTds = 0.3;

// Ideal Ranges and Limits
// Suhu: ideal 26-30, limits [20, 36]
// pH: ideal 6.5-8.0, limits [5.0, 9.5]
// TDS: ideal 200-700, limits [50, 1000]
const calculateParameterScore = (val, minIdeal, maxIdeal, minLimit, maxLimit) => {
  if (val >= minIdeal && val <= maxIdeal) return 100;
  if (val < minIdeal) {
    if (val <= minLimit) return 0;
    return ((val - minLimit) / (minIdeal - minLimit)) * 100;
  } else {
    if (val >= maxLimit) return 0;
    return ((maxLimit - val) / (maxLimit - maxIdeal)) * 100;
  }
};

const calculateWQI = (suhu, ph, tds) => {
  const valSuhu = (suhu != null && !isNaN(suhu)) ? suhu : 28.0;
  const valPh = (ph != null && !isNaN(ph)) ? ph : 7.2;
  const valTds = (tds != null && !isNaN(tds)) ? tds : 350;

  const scoreSuhu = calculateParameterScore(valSuhu, 26.0, 30.0, 20.0, 36.0);
  const scorePh = calculateParameterScore(valPh, 6.5, 8.0, 5.0, 9.5);
  const scoreTds = calculateParameterScore(valTds, 200, 700, 50, 1000);

  const wqiVal = (scoreSuhu * wSuhu) + (scorePh * wPh) + (scoreTds * wTds);
  return Math.round(wqiVal);
};

const getWQIStatus = (wqi, lang) => {
  if (wqi >= 90) return { label: lang === 'id' ? 'Sangat Baik' : 'Excellent', color: '#00e676', class: 'status-normal' };
  if (wqi >= 75) return { label: lang === 'id' ? 'Baik' : 'Good', color: '#00f2fe', class: 'updating' };
  if (wqi >= 50) return { label: lang === 'id' ? 'Cukup / Sedang' : 'Fair', color: '#ff9100', class: 'status-warning' };
  return { label: lang === 'id' ? 'Buruk / Kritis' : 'Poor / Critical', color: '#ff1744', class: 'status-critical' };
};

const getParameterStatus = (param, val, lang) => {
  if (param === 'suhu') {
    if (val >= 26.0 && val <= 30.0) return { label: lang === 'id' ? 'Ideal' : 'Ideal', class: 'status-normal' };
    if (val < 25.0 || val > 31.0) return { label: lang === 'id' ? 'Kritis' : 'Critical', class: 'status-critical' };
    return { label: lang === 'id' ? 'Peringatan' : 'Warning', class: 'status-warning' };
  }
  if (param === 'ph') {
    if (val >= 6.5 && val <= 8.0) return { label: lang === 'id' ? 'Ideal' : 'Ideal', class: 'status-normal' };
    if (val < 6.0 || val > 8.5) return { label: lang === 'id' ? 'Kritis' : 'Critical', class: 'status-critical' };
    return { label: lang === 'id' ? 'Peringatan' : 'Warning', class: 'status-warning' };
  }
  if (param === 'tds') {
    if (val >= 200 && val <= 700) return { label: lang === 'id' ? 'Ideal' : 'Ideal', class: 'status-normal' };
    if (val < 100 || val > 800) return { label: lang === 'id' ? 'Kritis' : 'Critical', class: 'status-critical' };
    return { label: lang === 'id' ? 'Peringatan' : 'Warning', class: 'status-warning' };
  }
  return { label: '', class: '' };
};

// Bilingual action recommendations mapping
const t = {
  id: {
    title: "Ringkasan Kualitas Air (AWQI)",
    subtitle: "Analisis kualitas air kolam bioflok secara keseluruhan menggunakan Arithmetic Water Quality Index",
    realTimeCard: "Indeks Kualitas Air Saat Ini",
    realTimeDesc: "Berdasarkan data sensor real-time terbaru",
    predCard: "Indeks Kualitas Air Prediksi",
    predDesc: "Estimasi kualitas air kolam berdasarkan peramalan AI",
    lastUpdated: "Pembaruan Terakhir",
    recordedAt: "Terekam",
    allDays: "Semua Hari (Rata-rata 3 Hari)",
    dayH1: "Hari H+1",
    dayH2: "Hari H+2",
    dayH3: "Hari H+3",
    suhuLabel: "Suhu Air",
    phLabel: "pH Air",
    tdsLabel: "Zat Terlarut (TDS)",
    excellent: "Sangat Baik",
    good: "Baik",
    fair: "Cukup / Sedang",
    poor: "Buruk / Kritis",
    idealText: "Semua parameter kualitas air kolam berada dalam batas ideal. Kondisi air sangat aman dan menunjang pertumbuhan ikan. Lanjutkan pemantauan berkala.",
    recommendationsHeader: "Rekomendasi Tindakan Mitigasi",
    recommendationsDesc: "Panduan aksi taktis berbasis aturan untuk penanganan kondisi air kolam Anda",
    paramNormal: "Normal",
    paramWarning: "Peringatan",
    paramCritical: "Kritis",
    noTelemetry: "Belum ada data sensor yang terekam. Silakan periksa kembali konfigurasi spreadsheet Anda di tab Telemetri.",
    loadingData: "Menganalisis indeks kualitas air kolam...",
    offlineWarning: "Server offline. Menggunakan cadangan data sensor lokal.",
    // Rule based action guidelines:
    suhu_kritis_rendah: "Suhu air terlalu dingin (di bawah 25°C). Kurangi pemberian pakan sebanyak 20-30% agar pakan tidak bersisa di dasar kolam. Tunda menambah air baru jika airnya juga dingin.",
    suhu_peringatan_rendah: "Suhu air agak dingin (25.0-25.9°C). Kurangi pemberian pakan sebanyak 10-15% karena nafsu makan dan pencernaan ikan sedang lambat.",
    suhu_peringatan_tinggi: "Suhu air agak hangat (30.1-31.0°C). Nyalakan kincir/aerator tambahan. Kurangi porsi pakan jika ikan terlihat diam di permukaan air.",
    suhu_kritis_tinggi: "Suhu air terlalu panas (di atas 31°C). Nyalakan kincir/aerator secara maksimal. Kurangi porsi pakan sebanyak 20% agar ikan tidak stres kekurangan oksigen akibat air yang panas.",
    ph_kritis_rendah: "BAHAYA! Air kolam terlalu asam (pH di bawah 6.0). Stop memberi pakan sementara. Segera taburkan kapur dolomit sebanyak 15-20 gram untuk setiap 1 meter kubik air kolam, lalu sedot dan buang kotoran di dasar kolam.",
    ph_peringatan_rendah: "Air kolam agak asam (pH 6.0-6.4). Taburkan kapur dolomit sebanyak 10 gram untuk setiap 1 meter kubik air kolam secara merata di sore hari agar keasaman air stabil.",
    ph_peringatan_basa: "Air kolam agak basa (pH 8.1-8.5). Tambahkan molase (tetes tebu) sebanyak 5 ml untuk setiap 1 meter kubik air kolam guna menurunkan pH secara alami.",
    ph_kritis_basa: "Air kolam terlalu basa (pH di atas 8.5). Stop memberi pakan sementara. Tambahkan molase (tetes tebu) sebanyak 10-15 ml untuk setiap 1 meter kubik air kolam dan ganti sebagian (sekitar 15%) air kolam untuk membuang racun amonia.",
    tds_kritis_rendah: "Mineral air kolam terlalu encer/sedikit (TDS di bawah 100 ppm). Tambahkan garam krosok (garam ikan) sebanyak 100 gram dan kapur dolomit sebanyak 10 gram untuk setiap 1 meter kubik air kolam agar kandungan mineral air kembali seimbang.",
    tds_peringatan_rendah: "Mineral air kolam agak kurang (TDS 100-199 ppm). Tambahkan garam krosok (garam ikan) sebanyak 50 gram untuk setiap 1 meter kubik air kolam guna menjaga daya tahan tubuh ikan.",
    tds_peringatan_tinggi: "Zat kotoran terlarut agak tinggi (TDS 701-800 ppm). Sedot dan buang sisa pakan/lumpur di dasar kolam secara tipis-tipis, lalu kurangi porsi pakan harian sebanyak 10%.",
    tds_kritis_tinggi: "Zat kotoran terlarut terlalu pekat/kotor (TDS di atas 800 ppm). Segera sedot dan buang kotoran di dasar kolam secara menyeluruh. Ganti sekitar 20% air kolam dengan air bersih baru, dan puasakan ikan (jangan diberi pakan) selama 1 hari agar beban air berkurang."
  },
  en: {
    title: "Water Quality Evaluation",
    subtitle: "Overall biofloc pond water quality analysis using the Arithmetic Water Quality Index",
    realTimeCard: "Current Water Quality Index",
    realTimeDesc: "Based on the latest real-time sensor data",
    predCard: "Predicted Water Quality Index",
    predDesc: "Estimated water quality based on AI model forecasting",
    lastUpdated: "Last Updated",
    recordedAt: "Recorded",
    allDays: "All Days (3-Day Average)",
    dayH1: "Day D+1",
    dayH2: "Day D+2",
    dayH3: "Day D+3",
    suhuLabel: "Temperature",
    phLabel: "pH Level",
    tdsLabel: "Dissolved Solids (TDS)",
    excellent: "Excellent",
    good: "Good",
    fair: "Fair / Medium",
    poor: "Poor / Critical",
    idealText: "All water quality parameters are within ideal limits. Water conditions are fully secure for fish growth. Maintain routine monitoring.",
    recommendationsHeader: "Mitigation Action Recommendations",
    recommendationsDesc: "Practical rule-based action guides to manage your pond water condition stability",
    paramNormal: "Normal",
    paramWarning: "Warning",
    paramCritical: "Critical",
    noTelemetry: "No telemetry data recorded yet. Please double check your spreadsheet configuration in the Telemetry tab.",
    loadingData: "Analyzing pond water quality index...",
    offlineWarning: "Server offline. Using local sensor data backup.",
    // Rule based action guidelines:
    suhu_kritis_rendah: "Water temperature is too cold (below 25°C). Reduce feeding by 20-30% to prevent leftover feed on the bottom. Avoid adding cold fresh water.",
    suhu_peringatan_rendah: "Water temperature is slightly cold (25.0-25.9°C). Reduce feed by 10-15% as fish appetite and digestion slow down.",
    suhu_peringatan_tinggi: "Water temperature is slightly warm (30.1-31.0°C). Turn on extra aerators. Reduce feed if fish hang around the surface.",
    suhu_kritis_tinggi: "Water temperature is too hot (above 31°C). Run aerators at maximum capacity. Cut daily feed by 20% to prevent fish oxygen stress from hot water.",
    ph_kritis_rendah: "DANGER! Water is too acidic (pH below 6.0). Temporarily stop feeding. Immediately apply dolomite lime at 15-20 grams per cubic meter of water, then siphon and clean bottom waste.",
    ph_peringatan_rendah: "Water is slightly acidic (pH 6.0-6.4). Apply dolomite lime at 10 grams per cubic meter of water evenly in the afternoon to stabilize acidity.",
    ph_peringatan_basa: "Water is slightly alkaline (pH 8.1-8.5). Add molasses at 5 ml per cubic meter of water to lower pH naturally.",
    ph_kritis_basa: "Water is too alkaline (pH above 8.5). Stop feeding. Add molasses at 10-15 ml per cubic meter of water and replace 15% of pond water to remove toxic ammonia.",
    tds_kritis_rendah: "Water minerals are too low (TDS below 100 ppm). Add crude salt at 100 grams and dolomite lime at 10 grams per cubic meter of water to balance minerals.",
    tds_peringatan_rendah: "Water minerals are slightly low (TDS 100-199 ppm). Add crude salt at 50 grams per cubic meter of water to support fish strength.",
    tds_peringatan_tinggi: "Dissolved waste is slightly high (TDS 701-800 ppm). Siphon and clean leftover feed/mud from the bottom lightly, and cut daily feed by 10%.",
    tds_kritis_tinggi: "Dissolved waste is too thick/dirty (TDS above 8000 ppm). Siphon and clean bottom sludge thoroughly. Replace 20% of water with fresh water, and fast the fish for 1 day to reduce waste load."
  }
};

function GaugeMeter({ percentage, label, color }) {
  const safePercent = (percentage != null && !isNaN(percentage)) ? percentage : 0;
  
  const cx = 85;
  const cy = 80;
  const radius = 48; // length of needle
  
  // Calculate end point of needle using trigonometry
  // 0% is pointing left (angle = Math.PI)
  // 100% is pointing right (angle = 2 * Math.PI)
  const angle = Math.PI + (safePercent / 100) * Math.PI;
  const x2 = cx + radius * Math.cos(angle);
  const y2 = cy + radius * Math.sin(angle);
  
  const strokeDash = 204.2; // Pi * R = 3.14159 * 65
  const strokeOffset = strokeDash - (safePercent / 100) * strokeDash;

  return (
    <div className="gauge-meter-wrapper" style={{ position: 'relative', width: '100%', maxWidth: '240px', margin: '0 auto', textAlign: 'center', paddingBottom: '0.5rem' }}>
      <svg viewBox="0 0 170 100" width="100%" height="100%">
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--accent-red)" />
            <stop offset="40%" stopColor="var(--accent-orange)" />
            <stop offset="70%" stopColor="var(--accent-yellow)" />
            <stop offset="100%" stopColor="var(--accent-green)" />
          </linearGradient>
        </defs>

        {/* Outer Background Arc */}
        <path
          d="M 20 80 A 65 65 0 0 1 150 80"
          fill="none"
          stroke="rgba(255, 255, 255, 0.05)"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Filled Arc */}
        <path
          d="M 20 80 A 65 65 0 0 1 150 80"
          fill="none"
          stroke="url(#gaugeGradient)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={strokeDash}
          strokeDashoffset={strokeOffset}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />

        {/* Gauge Ticks */}
        <line x1="20" y1="80" x2="14" y2="80" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
        <line x1="85" y1="15" x2="85" y2="9" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
        <line x1="150" y1="80" x2="156" y2="80" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />

        {/* Needle Line (calculated dynamically in JavaScript for maximum cross-browser reliability) */}
        <line
          x1={cx}
          y1={cy}
          x2={x2}
          y2={y2}
          stroke="#ffffff"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Center Hub */}
        <circle cx={cx} cy={cy} r="8" fill="var(--bg-secondary)" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx={cx} cy={cy} r="3" fill="var(--accent-cyan)" />
      </svg>
      
      <div style={{ marginTop: '-28px', marginBottom: '1.25rem', zIndex: 10, position: 'relative' }}>
        <h3 style={{ fontSize: '2.2rem', fontWeight: '800', color: 'white', margin: 0, fontFamily: 'var(--font-display)', textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
          {percentage}%
        </h3>
        <span style={{
          fontSize: '0.8rem',
          fontWeight: '700',
          padding: '0.25rem 0.75rem',
          borderRadius: '50px',
          backgroundColor: `${color}15`,
          border: `1px solid ${color}`,
          color: color,
          display: 'inline-block',
          marginTop: '6px',
          letterSpacing: '0.03em',
          textTransform: 'uppercase',
          boxShadow: `0 2px 10px ${color}10`
        }}>
          {label}
        </span>
      </div>
    </div>
  );
}

export default function WaterQualityOverview({ language }) {
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [realtimeData, setRealtimeData] = useState({ suhu: 28.0, ph: 7.2, tds: 350, time: '-' });
  
  // Forecast selector states: 'all' (All Days average), 'H1', 'H2', 'H3'
  const [forecastSelector, setForecastSelector] = useState('all');
  const [forecastAllDays, setForecastAllDays] = useState({ suhu: 28.0, ph: 7.2, tds: 350 });
  const [forecastH1, setForecastH1] = useState({ suhu: 28.0, ph: 7.2, tds: 350 });
  const [forecastH2, setForecastH2] = useState({ suhu: 28.0, ph: 7.2, tds: 350 });
  const [forecastH3, setForecastH3] = useState({ suhu: 28.0, ph: 7.2, tds: 350 });
  const [rawForecastResponse, setRawForecastResponse] = useState(null);

  const activeLang = language === 'en' ? 'en' : 'id';
  const labels = t[activeLang];

  const fetchWaterQualityData = async () => {
    setLoading(true);
    const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

    // 1. Fetch Telemetry
    let latestTelemetry = null;
    try {
      const telemetryRes = await fetch(`${API_URL}/api/telemetri`);
      if (telemetryRes.ok) {
        const rows = await telemetryRes.json();
        if (rows && rows.length > 0) {
          latestTelemetry = rows[rows.length - 1];
          setRealtimeData(latestTelemetry);
        }
      }
    } catch (err) {
      console.warn("Failed to fetch live telemetry API, trying cache fallback...", err);
    }

    // 2. Fetch Predictions
    let forecastDataObj = null;
    try {
      const predictRes = await fetch(`${API_URL}/api/prediksi`);
      if (predictRes.ok) {
        forecastDataObj = await predictRes.json();
        setRawForecastResponse(forecastDataObj);
        setOffline(false);
      }
    } catch (err) {
      console.warn("Failed to fetch live prediction API, using local mock/cache fallback...", err);
      setOffline(true);
    }

    // Cache Fallback Logic (if either endpoint failed)
    if (!latestTelemetry || !forecastDataObj) {
      let cachedRows = [];
      try {
        const localData = localStorage.getItem('livinglab_parsed_data');
        if (localData) {
          const parsed = JSON.parse(localData);
          if (Array.isArray(parsed) && parsed.length > 0) {
            cachedRows = parsed.filter(r => r && 'suhu' in r && 'ph' in r && 'tds' in r);
          }
        }
      } catch (e) {
        console.error("Local storage error:", e);
      }

      if (cachedRows.length > 0) {
        if (!latestTelemetry) {
          latestTelemetry = cachedRows[cachedRows.length - 1];
          setRealtimeData(latestTelemetry);
        }

        // Build fallback forecast averages & 3-day projection if forecast API was offline
        if (!forecastDataObj) {
          // Average the last 5 days as baseline
          const dailyData = {};
          cachedRows.forEach(row => {
            if (!row.time || row.suhu === undefined) return;
            const datePart = String(row.time).split(' ')[0];
            if (!dailyData[datePart]) {
              dailyData[datePart] = { suhuSum: 0, phSum: 0, tdsSum: 0, count: 0 };
            }
            dailyData[datePart].suhuSum += Number(row.suhu);
            dailyData[datePart].phSum += Number(row.ph);
            dailyData[datePart].tdsSum += Number(row.tds);
            dailyData[datePart].count += 1;
          });

          const sortedDates = Object.keys(dailyData).sort();
          let baseTemp = latestTelemetry.suhu;
          let basePh = latestTelemetry.ph;
          let baseTds = latestTelemetry.tds;

          if (sortedDates.length > 0) {
            const lastDate = sortedDates[sortedDates.length - 1];
            const lastDay = dailyData[lastDate];
            baseTemp = Number((lastDay.suhuSum / lastDay.count).toFixed(1));
            basePh = Number((lastDay.phSum / lastDay.count).toFixed(2));
            baseTds = Math.round(lastDay.tdsSum / lastDay.count);
          }

          // Projection fallbacks identical to ForecastInsights
          const h1 = { suhu: Number((baseTemp - 0.4).toFixed(1)), ph: Number((basePh - 0.3).toFixed(2)), tds: Math.round(baseTds + 8) };
          const h2 = { suhu: Number((baseTemp - 1.1).toFixed(1)), ph: Number((basePh - 0.7).toFixed(2)), tds: Math.round(baseTds + 15) };
          const h3 = { suhu: Number((baseTemp - 1.8).toFixed(1)), ph: Number((basePh - 1.0).toFixed(2)), tds: Math.round(baseTds + 22) };

          setForecastH1(h1);
          setForecastH2(h2);
          setForecastH3(h3);

          const avgSuhu = Number(((h1.suhu + h2.suhu + h3.suhu) / 3).toFixed(1));
          const avgPh = Number(((h1.ph + h2.ph + h3.ph) / 3).toFixed(2));
          const avgTds = Math.round((h1.tds + h2.tds + h3.tds) / 3);
          setForecastAllDays({ suhu: avgSuhu, ph: avgPh, tds: avgTds });
        }
      } else {
        // Absolute default mock values if no cache exists
        const baseTemp = latestTelemetry ? latestTelemetry.suhu : 29.0;
        const basePh = latestTelemetry ? latestTelemetry.ph : 7.7;
        const baseTds = latestTelemetry ? latestTelemetry.tds : 350;

        const h1 = { suhu: baseTemp - 0.4, ph: basePh - 0.3, tds: baseTds + 8 };
        const h2 = { suhu: baseTemp - 1.1, ph: basePh - 0.7, tds: baseTds + 15 };
        const h3 = { suhu: baseTemp - 1.8, ph: basePh - 1.0, tds: baseTds + 22 };

        setForecastH1(h1);
        setForecastH2(h2);
        setForecastH3(h3);

        const avgSuhu = Number(((h1.suhu + h2.suhu + h3.suhu) / 3).toFixed(1));
        const avgPh = Number(((h1.ph + h2.ph + h3.ph) / 3).toFixed(2));
        const avgTds = Math.round((h1.tds + h2.tds + h3.tds) / 3);
        setForecastAllDays({ suhu: avgSuhu, ph: avgPh, tds: avgTds });
      }
    }

    // Process Forecast Responses from live API
    if (forecastDataObj && forecastDataObj.forecastSuhu) {
      const idx = forecastDataObj.boundaryIdx || 4; // Boundary where prediction starts (H+1)
      const fsSuhu = forecastDataObj.forecastSuhu;
      const fsPh = forecastDataObj.forecastPh;
      const fsTds = forecastDataObj.forecastTds;

      const h1 = { suhu: fsSuhu[idx + 1], ph: fsPh[idx + 1], tds: fsTds[idx + 1] };
      const h2 = { suhu: fsSuhu[idx + 2], ph: fsPh[idx + 2], tds: fsTds[idx + 2] };
      const h3 = { suhu: fsSuhu[idx + 3], ph: fsPh[idx + 3], tds: fsTds[idx + 3] };

      // Make sure values exist and are numbers, otherwise use fallback calculation
      const safeH1 = {
        suhu: (h1.suhu != null && !isNaN(h1.suhu)) ? h1.suhu : realtimeData.suhu - 0.4,
        ph: (h1.ph != null && !isNaN(h1.ph)) ? h1.ph : realtimeData.ph - 0.3,
        tds: (h1.tds != null && !isNaN(h1.tds)) ? h1.tds : realtimeData.tds + 8
      };
      const safeH2 = {
        suhu: (h2.suhu != null && !isNaN(h2.suhu)) ? h2.suhu : safeH1.suhu - 0.7,
        ph: (h2.ph != null && !isNaN(h2.ph)) ? h2.ph : safeH1.ph - 0.4,
        tds: (h2.tds != null && !isNaN(h2.tds)) ? h2.tds : safeH1.tds + 7
      };
      const safeH3 = {
        suhu: (h3.suhu != null && !isNaN(h3.suhu)) ? h3.suhu : safeH2.suhu - 0.7,
        ph: (h3.ph != null && !isNaN(h3.ph)) ? h3.ph : safeH2.ph - 0.3,
        tds: (h3.tds != null && !isNaN(h3.tds)) ? h3.tds : safeH2.tds + 7
      };

      setForecastH1(safeH1);
      setForecastH2(safeH2);
      setForecastH3(safeH3);

      const avgSuhu = Number(((safeH1.suhu + safeH2.suhu + safeH3.suhu) / 3).toFixed(1));
      const avgPh = Number(((safeH1.ph + safeH2.ph + safeH3.ph) / 3).toFixed(2));
      const avgTds = Math.round((safeH1.tds + safeH2.tds + safeH3.tds) / 3);
      setForecastAllDays({ suhu: avgSuhu, ph: avgPh, tds: avgTds });
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchWaterQualityData();
  }, [language]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '350px', color: '#64748b', gap: '1rem' }}>
        <Loader2 size={32} style={{ animation: 'spin-slow 2s infinite linear', color: 'var(--accent-cyan)' }} />
        <span>{labels.loadingData}</span>
      </div>
    );
  }

  // Real-time AWQI calculations
  const rtAWQI = calculateWQI(realtimeData.suhu, realtimeData.ph, realtimeData.tds);
  const rtStatus = getWQIStatus(rtAWQI, activeLang);

  // Active Forecast Data selection
  let activeForecast = forecastAllDays;
  if (forecastSelector === 'H1') activeForecast = forecastH1;
  else if (forecastSelector === 'H2') activeForecast = forecastH2;
  else if (forecastSelector === 'H3') activeForecast = forecastH3;

  const fcAWQI = calculateWQI(activeForecast.suhu, activeForecast.ph, activeForecast.tds);
  const fcStatus = getWQIStatus(fcAWQI, activeLang);

  // Diagnostics Rules logic to extract specific recommendation lists
  const getRuleBasedAlerts = (suhu, ph, tds) => {
    const list = [];

    // Suhu rules
    if (suhu < 25.0) {
      list.push({ key: 'suhu', type: 'critical', text: labels.suhu_kritis_rendah, label: labels.suhuLabel, val: `${suhu}°C` });
    } else if (suhu < 26.0) {
      list.push({ key: 'suhu', type: 'warning', text: labels.suhu_peringatan_rendah, label: labels.suhuLabel, val: `${suhu}°C` });
    } else if (suhu > 31.0) {
      list.push({ key: 'suhu', type: 'critical', text: labels.suhu_kritis_tinggi, label: labels.suhuLabel, val: `${suhu}°C` });
    } else if (suhu > 30.0) {
      list.push({ key: 'suhu', type: 'warning', text: labels.suhu_peringatan_tinggi, label: labels.suhuLabel, val: `${suhu}°C` });
    }

    // pH rules
    if (ph < 6.0) {
      list.push({ key: 'ph', type: 'critical', text: labels.ph_kritis_rendah, label: labels.phLabel, val: ph });
    } else if (ph < 6.5) {
      list.push({ key: 'ph', type: 'warning', text: labels.ph_peringatan_rendah, label: labels.phLabel, val: ph });
    } else if (ph > 8.5) {
      list.push({ key: 'ph', type: 'critical', text: labels.ph_kritis_basa, label: labels.phLabel, val: ph });
    } else if (ph > 8.0) {
      list.push({ key: 'ph', type: 'warning', text: labels.ph_peringatan_basa, label: labels.phLabel, val: ph });
    }

    // TDS rules
    if (tds < 100) {
      list.push({ key: 'tds', type: 'critical', text: labels.tds_kritis_rendah, label: labels.tdsLabel, val: `${tds} ppm` });
    } else if (tds < 200) {
      list.push({ key: 'tds', type: 'warning', text: labels.tds_peringatan_rendah, label: labels.tdsLabel, val: `${tds} ppm` });
    } else if (tds > 800) {
      list.push({ key: 'tds', type: 'critical', text: labels.tds_kritis_tinggi, label: labels.tdsLabel, val: `${tds} ppm` });
    } else if (tds > 700) {
      list.push({ key: 'tds', type: 'warning', text: labels.tds_peringatan_tinggi, label: labels.tdsLabel, val: `${tds} ppm` });
    }

    return list;
  };

  const rtAlerts = getRuleBasedAlerts(realtimeData.suhu, realtimeData.ph, realtimeData.tds);

  // Forecast Recommendations Accumulation (All Days gathers alerts from any of the 3 days)
  let fcAlerts = [];
  if (forecastSelector === 'all') {
    const alertsH1 = getRuleBasedAlerts(forecastH1.suhu, forecastH1.ph, forecastH1.tds).map(a => ({ ...a, daySuffix: ' (H+1)' }));
    const alertsH2 = getRuleBasedAlerts(forecastH2.suhu, forecastH2.ph, forecastH2.tds).map(a => ({ ...a, daySuffix: ' (H+2)' }));
    const alertsH3 = getRuleBasedAlerts(forecastH3.suhu, forecastH3.ph, forecastH3.tds).map(a => ({ ...a, daySuffix: ' (H+3)' }));
    
    // De-duplicate same alerts by prioritizing the earliest day they trigger
    const alertMap = new Map();
    [...alertsH1, ...alertsH2, ...alertsH3].forEach(alert => {
      const id = `${alert.key}_${alert.type}`;
      if (!alertMap.has(id)) {
        alertMap.set(id, alert);
      }
    });
    fcAlerts = Array.from(alertMap.values());
  } else {
    let targetData = forecastH1;
    let suffix = ' (H+1)';
    if (forecastSelector === 'H2') { targetData = forecastH2; suffix = ' (H+2)'; }
    if (forecastSelector === 'H3') { targetData = forecastH3; suffix = ' (H+3)'; }
    fcAlerts = getRuleBasedAlerts(targetData.suhu, targetData.ph, targetData.tds).map(a => ({ ...a, daySuffix: suffix }));
  }

  return (
    <div className="telemetry-grid" style={{ animation: 'pulse-glow 0.5s ease-out' }}>
      
      {/* Top Status Bar (Only Metadata, removing duplicate title/subtitle) */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', width: '100%', marginBottom: '0.5rem' }}>
        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
          {labels.lastUpdated}: <strong>{realtimeData.time}</strong>
        </span>
      </div>

      {/* Two Main Cards Grid */}
      <div className="metrics-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        
        {/* CARD KIRI: Real-time Water Quality Index */}
        <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 4vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '1.5rem', minHeight: '380px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ color: 'white', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} style={{ color: rtStatus.color }} />
                {labels.realTimeCard}
              </h3>
              <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>{labels.realTimeDesc}</p>
            </div>
            <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
              {labels.recordedAt}: {realtimeData.time.split(' ')[1] || realtimeData.time}
            </span>
          </div>

          <GaugeMeter percentage={rtAWQI} label={rtStatus.label} color={rtStatus.color} />

          {/* Parameter Badges */}
          <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.04)', marginTop: '2rem' }}>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <p style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>{labels.suhuLabel}</p>
              <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                <Thermometer size={14} style={{ color: 'var(--accent-cyan)' }} />
                {realtimeData.suhu}°C
              </p>
              <span className={`metric-status ${getParameterStatus('suhu', realtimeData.suhu, activeLang).class}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem', display: 'inline-block', marginTop: '4px' }}>
                {getParameterStatus('suhu', realtimeData.suhu, activeLang).label}
              </span>
            </div>

            <div style={{ flex: 1, textAlign: 'center', borderLeft: '1px solid rgba(255,255,255,0.08)', borderRight: '1px solid rgba(255,255,255,0.08)', padding: '0 0.25rem' }}>
              <p style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>{labels.phLabel}</p>
              <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                <Droplet size={14} style={{ color: 'var(--accent-green)' }} />
                {realtimeData.ph}
              </p>
              <span className={`metric-status ${getParameterStatus('ph', realtimeData.ph, activeLang).class}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem', display: 'inline-block', marginTop: '4px' }}>
                {getParameterStatus('ph', realtimeData.ph, activeLang).label}
              </span>
            </div>

            <div style={{ flex: 1, textAlign: 'center' }}>
              <p style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>{labels.tdsLabel}</p>
              <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                <Layers size={14} style={{ color: 'var(--accent-orange)' }} />
                {realtimeData.tds} <span style={{ fontSize: '0.65rem', color: '#64748b' }}>ppm</span>
              </p>
              <span className={`metric-status ${getParameterStatus('tds', realtimeData.tds, activeLang).class}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem', display: 'inline-block', marginTop: '4px' }}>
                {getParameterStatus('tds', realtimeData.tds, activeLang).label}
              </span>
            </div>
          </div>
        </div>

        {/* CARD KANAN: Forecast Water Quality Index */}
        <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 4vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '1.5rem', minHeight: '380px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 style={{ color: 'white', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={18} style={{ color: fcStatus.color }} />
                {labels.predCard}
              </h3>
              <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>{labels.predDesc}</p>
            </div>
            
            {/* Forecast Selector Tab */}
            <div className="range-selector" style={{ background: 'rgba(255,255,255,0.03)', padding: '2px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
              <button
                className={`range-btn ${forecastSelector === 'all' ? 'active' : ''}`}
                onClick={() => setForecastSelector('all')}
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', borderRadius: '6px' }}
              >
                {activeLang === 'id' ? 'Semua Hari' : 'All Days'}
              </button>
              <button
                className={`range-btn ${forecastSelector === 'H1' ? 'active' : ''}`}
                onClick={() => setForecastSelector('H1')}
                style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem', borderRadius: '6px' }}
              >
                H+1
              </button>
              <button
                className={`range-btn ${forecastSelector === 'H2' ? 'active' : ''}`}
                onClick={() => setForecastSelector('H2')}
                style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem', borderRadius: '6px' }}
              >
                H+2
              </button>
              <button
                className={`range-btn ${forecastSelector === 'H3' ? 'active' : ''}`}
                onClick={() => setForecastSelector('H3')}
                style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem', borderRadius: '6px' }}
              >
                H+3
              </button>
            </div>
          </div>

          <GaugeMeter percentage={fcAWQI} label={fcStatus.label} color={fcStatus.color} />

          {/* Forecast Parameter Badges */}
          <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.04)', marginTop: '2rem' }}>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <p style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>{labels.suhuLabel}</p>
              <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                <Thermometer size={14} style={{ color: 'var(--accent-cyan)' }} />
                {activeForecast.suhu}°C
              </p>
              <span className={`metric-status ${getParameterStatus('suhu', activeForecast.suhu, activeLang).class}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem', display: 'inline-block', marginTop: '4px' }}>
                {getParameterStatus('suhu', activeForecast.suhu, activeLang).label}
              </span>
            </div>

            <div style={{ flex: 1, textAlign: 'center', borderLeft: '1px solid rgba(255,255,255,0.08)', borderRight: '1px solid rgba(255,255,255,0.08)', padding: '0 0.25rem' }}>
              <p style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>{labels.phLabel}</p>
              <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                <Droplet size={14} style={{ color: 'var(--accent-green)' }} />
                {activeForecast.ph}
              </p>
              <span className={`metric-status ${getParameterStatus('ph', activeForecast.ph, activeLang).class}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem', display: 'inline-block', marginTop: '4px' }}>
                {getParameterStatus('ph', activeForecast.ph, activeLang).label}
              </span>
            </div>

            <div style={{ flex: 1, textAlign: 'center' }}>
              <p style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>{labels.tdsLabel}</p>
              <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'white', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                <Layers size={14} style={{ color: 'var(--accent-orange)' }} />
                {activeForecast.tds} <span style={{ fontSize: '0.65rem', color: '#64748b' }}>ppm</span>
              </p>
              <span className={`metric-status ${getParameterStatus('tds', activeForecast.tds, activeLang).class}`} style={{ fontSize: '0.65rem', padding: '0.1rem 0.35rem', display: 'inline-block', marginTop: '4px' }}>
                {getParameterStatus('tds', activeForecast.tds, activeLang).label}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* RULE-BASED RECOMMENDATIONS SYSTEM SECTION */}
      <div className="glass-panel" style={{ padding: 'clamp(1.25rem, 4vw, 2rem)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <AlertTriangle size={24} style={{ color: rtAlerts.length > 0 || fcAlerts.length > 0 ? 'var(--accent-yellow)' : 'var(--accent-green)' }} />
          <div>
            <h3 style={{ color: 'white', fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>
              {labels.recommendationsHeader}
            </h3>
            <p style={{ color: '#64748b', fontSize: '0.85rem' }}>{labels.recommendationsDesc}</p>
          </div>
        </div>

        <div className="recommendations-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '2rem', marginTop: '0.5rem' }}>
          
          {/* REKOMENDASI CARD KIRI (REAL-TIME DATA ACTION) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h4 style={{ color: '#ffffff', fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent-cyan)' }}></span>
              {labels.realTimeCard} (Real-time)
            </h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {rtAlerts.length === 0 ? (
                <div style={{
                  padding: '1.25rem',
                  borderRadius: '12px',
                  background: 'rgba(0, 230, 118, 0.05)',
                  border: '1px solid rgba(0, 230, 118, 0.15)',
                  color: '#e2e8f0',
                  fontSize: '0.85rem',
                  lineHeight: '1.5',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem'
                }}>
                  <ShieldCheck size={20} style={{ color: 'var(--accent-green)', flexShrink: 0, marginTop: '2px' }} />
                  <span>{labels.idealText}</span>
                </div>
              ) : (
                rtAlerts.map((alert, i) => (
                  <div key={i} style={{
                    padding: '1.25rem',
                    borderRadius: '12px',
                    background: alert.type === 'critical' ? 'rgba(255, 23, 68, 0.05)' : 'rgba(255, 145, 0, 0.05)',
                    border: alert.type === 'critical' ? '1px solid rgba(255, 23, 68, 0.2)' : '1px solid rgba(255, 145, 0, 0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        color: alert.type === 'critical' ? 'var(--accent-red)' : 'var(--accent-orange)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        ⚠️ {alert.label}: {alert.val} ({alert.type === 'critical' ? labels.paramCritical : labels.paramWarning})
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: '1.5' }}>
                      <strong>{activeLang === 'id' ? 'Rekomendasi Aksi:' : 'Action Recommended:'}</strong> {alert.text}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* REKOMENDASI CARD KANAN (PREDICTED DATA MITIGATION ACTION) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h4 style={{ color: '#ffffff', fontSize: '0.95rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent-green)' }}></span>
              {labels.predCard}{' '}
              {forecastSelector === 'all' 
                ? `(${activeLang === 'id' ? 'Mitigasi 3 Hari Ke Depan' : 'Mitigation for Next 3 Days'})`
                : `(${activeLang === 'id' ? 'Mitigasi Hari' : 'Mitigation Day'} ${forecastSelector.replace('H', 'H+')})`
              }
            </h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {fcAlerts.length === 0 ? (
                <div style={{
                  padding: '1.25rem',
                  borderRadius: '12px',
                  background: 'rgba(0, 230, 118, 0.05)',
                  border: '1px solid rgba(0, 230, 118, 0.15)',
                  color: '#e2e8f0',
                  fontSize: '0.85rem',
                  lineHeight: '1.5',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem'
                }}>
                  <ShieldCheck size={20} style={{ color: 'var(--accent-green)', flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    {forecastSelector === 'all' 
                      ? (activeLang === 'id' 
                          ? 'Seluruh parameter kualitas air diprediksi stabil dalam batas ideal selama 3 hari ke depan. Tidak ada anomali terdeteksi.' 
                          : 'All water parameters are predicted to remain stable within ideal limits for the next 3 days. No anomalies detected.')
                      : labels.idealText
                    }
                  </span>
                </div>
              ) : (
                fcAlerts.map((alert, i) => (
                  <div key={i} style={{
                    padding: '1.25rem',
                    borderRadius: '12px',
                    background: alert.type === 'critical' ? 'rgba(255, 23, 68, 0.05)' : 'rgba(255, 145, 0, 0.05)',
                    border: alert.type === 'critical' ? '1px solid rgba(255, 23, 68, 0.2)' : '1px solid rgba(255, 145, 0, 0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        color: alert.type === 'critical' ? 'var(--accent-red)' : 'var(--accent-orange)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        🔮 {alert.label}: {alert.val} {alert.daySuffix || ''} ({alert.type === 'critical' ? labels.paramCritical : labels.paramWarning})
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: '1.5' }}>
                      <strong>{activeLang === 'id' ? 'Persiapan Aksi Mitigasi:' : 'Preventive Mitigation Action:'}</strong> {alert.text}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>
      
    </div>
  );
}
