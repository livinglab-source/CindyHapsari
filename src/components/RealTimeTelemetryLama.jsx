import React, { useState, useEffect, useRef } from 'react';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { RefreshCw, FileSpreadsheet, Thermometer, Droplet, Layers, AlertCircle, Download, AlertTriangle } from 'lucide-react';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

// Pre-loaded mockup data representing their friend's spreadsheet (Kolam Bioflok)
const DEFAULT_SHEET_DATA = [
    { time: '2026-05-29 00:00', suhu: 26.2, ph: 7.2, tds: 320 },
    { time: '2026-05-29 01:00', suhu: 25.9, ph: 7.1, tds: 322 },
    { time: '2026-05-29 02:00', suhu: 25.5, ph: 7.0, tds: 318 },
    { time: '2026-05-29 03:00', suhu: 25.2, ph: 7.0, tds: 325 },
    { time: '2026-05-29 04:00', suhu: 25.0, ph: 7.1, tds: 324 },
    { time: '2026-05-29 05:00', suhu: 25.3, ph: 7.2, tds: 330 },
    { time: '2026-05-29 06:00', suhu: 25.8, ph: 7.3, tds: 328 },
    { time: '2026-05-29 07:00', suhu: 26.5, ph: 7.4, tds: 335 },
    { time: '2026-05-29 08:00', suhu: 27.2, ph: 7.5, tds: 338 },
    { time: '2026-05-29 09:00', suhu: 28.1, ph: 7.6, tds: 342 },
    { time: '2026-05-29 10:00', suhu: 28.8, ph: 7.8, tds: 340 },
    { time: '2026-05-29 11:00', suhu: 29.4, ph: 7.9, tds: 345 },
    { time: '2026-05-29 12:00', suhu: 29.8, ph: 8.1, tds: 348 },
    { time: '2026-05-29 13:00', suhu: 29.7, ph: 8.0, tds: 350 },
    { time: '2026-05-29 14:00', suhu: 29.5, ph: 7.8, tds: 352 },
    { time: '2026-05-29 15:00', suhu: 29.0, ph: 7.7, tds: 355 }
];

// Global detected format fallback
let globalDetectedFormat = 'DD-MM-YYYY';

export const detectSheetDateFormat = (timeStrings) => {
    for (const timeStr of timeStrings) {
        if (!timeStr) continue;
        const cleanStr = String(timeStr).replace(/\//g, '-').replace(/\./g, '-').trim();
        const datePart = cleanStr.split(' ')[0];
        const dateParts = datePart.split('-');
        if (dateParts.length === 3 && dateParts[0].length !== 4) {
            const p0 = parseInt(dateParts[0], 10);
            const p1 = parseInt(dateParts[1], 10);
            if (!isNaN(p0) && !isNaN(p1)) {
                if (p0 > 12) return 'DD-MM-YYYY';
                if (p1 > 12) return 'MM-DD-YYYY';
            }
        }
    }
    return 'DD-MM-YYYY'; // default fallback
};

// Robust date parser to prevent browser locale bugs and handle trailing characters safely
export const parseDateSafe = (timeStr, detectedFormat = globalDetectedFormat) => {
    if (!timeStr) return null;
    try {
        const cleanStr = String(timeStr).trim();
        const parts = cleanStr.split(/\s+/);
        const datePart = parts[0] || '';
        const timePart = parts[1] || '00:00';

        const dateParts = datePart.replace(/\//g, '-').replace(/\./g, '-').split('-');
        const timeParts = timePart.replace(/\./g, ':').split(':');

        if (dateParts.length < 3) return null;

        let day, monthIndex, year;
        if (dateParts[0].length === 4) {
            // YYYY-MM-DD
            year = parseInt(dateParts[0], 10);
            monthIndex = parseInt(dateParts[1], 10) - 1;
            day = parseInt(dateParts[2], 10);
        } else {
            const p0 = parseInt(dateParts[0], 10);
            const p1 = parseInt(dateParts[1], 10);
            const p2 = parseInt(dateParts[2], 10);

            if (p0 > 12) {
                day = p0;
                monthIndex = p1 - 1;
                year = p2;
            } else if (p1 > 12) {
                day = p1;
                monthIndex = p0 - 1;
                year = p2;
            } else if (detectedFormat === 'MM-DD-YYYY') {
                day = p1;
                monthIndex = p0 - 1;
                year = p2;
            } else {
                day = p0;
                monthIndex = p1 - 1;
                year = p2;
            }
        }

        const hour = parseInt(timeParts[0] || '00', 10);
        const minute = parseInt(timeParts[1] || '00', 10);

        const dateObj = new Date(year, monthIndex, day, hour, minute);
        return isNaN(dateObj.getTime()) ? null : dateObj;
    } catch (e) {
        return null;
    }
};

// Downsample data array to prevent heavy canvas rendering and cursor lag
export const downsampleData = (data, maxPoints) => {
    if (data.length <= maxPoints) return data;
    const step = Math.ceil(data.length / maxPoints);
    const sampled = [];
    for (let i = 0; i < data.length; i += step) {
        sampled.push(data[i]);
    }
    // Always append the latest entry so the real-time point is shown
    if (sampled.length > 0 && sampled[sampled.length - 1].time !== data[data.length - 1].time) {
        sampled.push(data[data.length - 1]);
    }
    return sampled;
};

// Downsample telemetry rows to 15-minute intervals (max 4 points per hour)
export const downsampleTo15Min = (rows, detectedFmt) => {
    if (!rows || rows.length <= 100) return rows;

    const grouped = {};
    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!row || !row.time) continue;

        const dateObj = parseDateSafe(row.time, detectedFmt);
        if (!dateObj) continue;

        const year = dateObj.getFullYear();
        const month = dateObj.getMonth();
        const day = dateObj.getDate();
        const hour = dateObj.getHours();
        const minute = dateObj.getMinutes();

        // Group into 15-minute slots (0, 15, 30, 45)
        const slot = Math.floor(minute / 15) * 15;
        const key = `${year}-${month}-${day} ${hour}:${slot}`;

        if (!grouped[key]) {
            grouped[key] = {
                row: row,
                diff: 999
            };
        }

        const currentDiff = Math.abs(minute - slot);
        if (currentDiff < grouped[key].diff) {
            grouped[key].row = row;
            grouped[key].diff = currentDiff;
        }
    }

    // Convert back to array and sort chronologically by actual parsed date
    return Object.keys(grouped)
        .map(key => grouped[key].row)
        .sort((a, b) => {
            const dA = parseDateSafe(a.time, detectedFmt) || new Date(0);
            const dB = parseDateSafe(b.time, detectedFmt) || new Date(0);
            return dA - dB;
        });
};


const isDataStale = (timeStr, detectedFormat) => {
    if (!timeStr || timeStr === '-') return false;
    const dateObj = parseDateSafe(timeStr, detectedFormat);
    if (!dateObj) return false;
    const diffMs = Date.now() - dateObj.getTime();
    return diffMs > 30 * 60 * 1000; // > 30 minutes
};

const getTimeAgo = (timeStr, lang, detectedFormat) => {
    const dateObj = parseDateSafe(timeStr, detectedFormat);
    if (!dateObj) return '-';

    const diffMs = Date.now() - dateObj.getTime();
    const diffMins = Math.max(0, Math.floor(diffMs / 60000));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) {
        return lang === 'id' ? 'baru saja' : 'just now';
    }
    if (diffMins < 60) {
        return lang === 'id' ? `${diffMins} menit lalu` : `${diffMins} minutes ago`;
    }
    if (diffHours < 24) {
        return lang === 'id' ? `${diffHours} jam lalu` : `${diffHours} hours ago`;
    }
    if (diffDays < 30) {
        return lang === 'id' ? `${diffDays} hari lalu` : `${diffDays} days ago`;
    }
    return timeStr;
};

// Generate X-axis labels sequentially from data timestamps
const getLabelsForTelemetry = (data, range, language, detectedFormat) => {
    if (!data || data.length === 0) return [];
    const labels = [];
    let lastSeenDateStr = null;
    let lastSeenMonthStr = null;

    for (let i = 0; i < data.length; i++) {
        const item = data[i];
        const dateObj = parseDateSafe(item.time, detectedFormat);
        if (!dateObj) {
            labels.push('');
            continue;
        }

        const hour = String(dateObj.getHours()).padStart(2, '0');
        const minute = String(dateObj.getMinutes()).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');

        const monthNamesId = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const monthNamesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthNames = language === 'id' ? monthNamesId : monthNamesEn;
        const monthStr = monthNames[dateObj.getMonth()];
        const yearNum = dateObj.getFullYear();

        const dateStr = `${day} ${monthStr} ${yearNum}`;

        if (range === '12h') {
            labels.push(`${hour}.${minute}`);
        }
        else if (range === '3d') {
            if (dateStr !== lastSeenDateStr) {
                lastSeenDateStr = dateStr;
                labels.push([`${hour}.${minute}`, dateStr]);
            } else {
                labels.push(`${hour}.${minute}`);
            }
        }
        else { // 'all'
            const monthNamesIdFull = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
            const monthNamesEnFull = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const monthNamesFull = language === 'id' ? monthNamesIdFull : monthNamesEnFull;
            const monthNameFull = monthNamesFull[dateObj.getMonth()];
            const monthKey = `${monthNameFull} ${yearNum}`;

            if (monthKey !== lastSeenMonthStr) {
                lastSeenMonthStr = monthKey;
                labels.push([monthNameFull, String(yearNum)]);
            } else {
                labels.push('');
            }
        }
    }

    return labels;
};

export default function RealTimeTelemetry({ language, triggerRefresh }) {
    const suhuChartRef = useRef(null);
    const phChartRef = useRef(null);
    const tdsChartRef = useRef(null);

    const handleExportChart = (chartRef, filename) => {
        const chart = chartRef.current;
        if (!chart) return;
        const base64Image = chart.toBase64Image();
        const link = document.createElement('a');
        link.download = filename;
        link.href = base64Image;
        link.click();
    };

    const [spreadsheetUrl, setSpreadsheetUrl] = useState('');

    // Persistent state: Load parsed data from localStorage safely, fallback to DEFAULT
    const [rawParsedData, setRawParsedData] = useState(() => {
        try {
            const savedData = localStorage.getItem('livinglab_parsed_data');
            if (savedData) {
                const parsed = JSON.parse(savedData);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    // Strict row-level verification to filter out corrupt or partial objects
                    const valid = parsed.filter(row =>
                        row &&
                        typeof row === 'object' &&
                        'time' in row &&
                        'suhu' in row &&
                        'ph' in row &&
                        'tds' in row
                    );
                    if (valid.length > 0) {
                        const fmt = detectSheetDateFormat(valid.map(d => d.time));
                        return valid.sort((a, b) => {
                            const dA = parseDateSafe(a.time, fmt) || new Date(0);
                            const dB = parseDateSafe(b.time, fmt) || new Date(0);
                            return dA.getTime() - dB.getTime();
                        });
                    }
                }
            }
        } catch (e) {
            console.error("Error reading telemetry cache:", e);
        }
        return DEFAULT_SHEET_DATA;
    });

    const [timeRange, setTimeRange] = useState('all'); // all, 12h, 3d
    const [selectedPeriod, setSelectedPeriod] = useState('all');
    const [isSyncing, setIsSyncing] = useState(false);
    const [showConfig, setShowConfig] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [detectedFormat, setDetectedFormat] = useState('DD-MM-YYYY');
    const [syncLogs, setSyncLogs] = useState(() => {
        const lastRow = rawParsedData.length > 0 ? rawParsedData[rawParsedData.length - 1] : null;
        const lastRowStr = lastRow
            ? `Last entry: ${lastRow.time} | Suhu: ${lastRow.suhu}°C | pH: ${lastRow.ph} | TDS: ${lastRow.tds} ppm`
            : 'No previous entry found.';
        return [
            'System initialized with preloaded spreadsheet template.',
            lastRowStr
        ];
    });

    // Load URL on Mount and auto-sync with backend database
    useEffect(() => {
        const loadSpreadsheetUrl = async () => {
            try {
                const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
                // Fetch current spreadsheet URL from backend DB
                const response = await fetch(`${API_URL}/api/telemetri/config`);
                if (response.ok) {
                    const data = await response.json();
                    if (data && data.spreadsheet_url) {
                        setSpreadsheetUrl(data.spreadsheet_url);
                        localStorage.setItem('livinglab_sheet_url', data.spreadsheet_url);
                        return;
                    }
                }
            } catch (err) {
                console.warn("Failed to fetch spreadsheet URL from backend on mount:", err);
            }

            // Fallback to localStorage if backend config is unavailable
            const savedUrl = localStorage.getItem('livinglab_sheet_url');
            if (savedUrl) {
                setSpreadsheetUrl(savedUrl);
            }
        };

        loadSpreadsheetUrl();
    }, []);

    // Auto-detect format on rawParsedData changes
    useEffect(() => {
        if (rawParsedData && rawParsedData.length > 0) {
            const fmt = detectSheetDateFormat(rawParsedData.map(d => d.time));
            setDetectedFormat(fmt);
        }
    }, [rawParsedData]);

    // Reset selected period dropdown to 'all' when dataset changes (e.g. after config URL change or sync)
    useEffect(() => {
        setSelectedPeriod('all');
    }, [rawParsedData]);

    const addLog = (message) => {
        const timeStr = new Date().toLocaleTimeString();
        setSyncLogs(prev => [`[${timeStr}] ${message}`, ...prev.slice(0, 19)]);
    };

    const fetchAndParseSpreadsheet = async (pastedUrl) => {
        setIsSyncing(true);
        setStatusMessage('');
        addLog(language === 'id' ? 'Memulai sinkronisasi spreadsheet...' : 'Initiating spreadsheet synchronization...');

        if (!pastedUrl) {
            // Offline/Default simulation sync
            setTimeout(() => {
                const lastEntry = rawParsedData[rawParsedData.length - 1];
                const newTime = new Date(new Date(lastEntry.time).getTime() + 60 * 60 * 1000)
                    .toISOString()
                    .replace('T', ' ')
                    .substring(0, 16);

                const newSuhu = parseFloat((lastEntry.suhu + (Math.random() - 0.5) * 0.4).toFixed(1));
                const newPh = parseFloat((lastEntry.ph + (Math.random() - 0.5) * 0.15).toFixed(2));
                const newTds = parseInt(lastEntry.tds + (Math.random() - 0.5) * 10);

                const newRow = { time: newTime, suhu: newSuhu, ph: newPh, tds: newTds };
                const updatedData = [...rawParsedData.slice(1), newRow];

                setRawParsedData(updatedData);
                localStorage.setItem('livinglab_parsed_data', JSON.stringify(updatedData));
                setIsSyncing(false);
                addLog(language === 'id'
                    ? `Sinkronisasi sukses (Mock): Baris baru ditambahkan pada ${newTime} (Suhu: ${newSuhu}°C, pH: ${newPh}, TDS: ${newTds} ppm)`
                    : `Sync success (Mock): New row added at ${newTime} (Temp: ${newSuhu}°C, pH: ${newPh}, TDS: ${newTds} ppm)`
                );
                if (triggerRefresh) {
                    triggerRefresh();
                }
            }, 1000);
            return;
        }

        try {
            const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
            let loadedFromBackend = false;
            let parsedRows = [];

            try {
                if (pastedUrl) {
                    const sessionPayloadStr = localStorage.getItem('livinglab_session');
                    let token = "";
                    if (sessionPayloadStr) {
                        const payload = JSON.parse(sessionPayloadStr);
                        if (payload && payload.data) {
                            const session = JSON.parse(payload.data);
                            token = session.token || "";
                        }
                    }

                    await fetch(`${API_URL}/api/telemetri/config`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({ spreadsheet_url: pastedUrl })
                    });
                }

                const response = await fetch(`${API_URL}/api/telemetri`);
                if (response.ok) {
                    parsedRows = await response.json();
                    loadedFromBackend = true;
                    addLog(language === 'id'
                        ? 'Sinkronisasi sukses via Backend API.'
                        : 'Synchronization succeeded via Backend API.'
                    );
                }
            } catch (backendErr) {
                console.warn("Backend API telemetry fetch failed, falling back to direct spreadsheet fetch:", backendErr);
            }

            if (!loadedFromBackend) {
                let fetchUrl = pastedUrl.trim().substring(0, 500);

                if (!fetchUrl.startsWith('https://docs.google.com/spreadsheets')) {
                    throw new Error(language === 'id'
                        ? 'Hanya link HTTPS Google Sheets resmi yang diizinkan untuk alasan keamanan.'
                        : 'Only official HTTPS Google Sheets links are allowed for security reasons.'
                    );
                }

                const parsedUrl = new URL(fetchUrl);
                if (parsedUrl.hostname !== 'docs.google.com') {
                    throw new Error(language === 'id'
                        ? 'Domain harus docs.google.com'
                        : 'Domain must be docs.google.com'
                    );
                }

                const sheetIdMatch = parsedUrl.pathname.match(/\/d\/([a-zA-Z0-9-_]+)/);
                if (sheetIdMatch && sheetIdMatch[1]) {
                    const sheetId = sheetIdMatch[1];
                    if (!/^[a-zA-Z0-9-_]+$/.test(sheetId)) {
                        throw new Error('Invalid Sheet ID characters detected.');
                    }
                    // Extract gid parameter if present in search or hash
                    const gidMatch = parsedUrl.search.match(/[?&]gid=([0-9]+)/) || parsedUrl.hash.match(/[#?&]gid=([0-9]+)/);
                    const gid = gidMatch ? gidMatch[1] : '';
                    fetchUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gid ? `&gid=${gid}` : ''}`;
                } else {
                    throw new Error(language === 'id'
                        ? 'ID Spreadsheet tidak ditemukan. Pastikan menyalin link dengan benar.'
                        : 'Spreadsheet ID not found. Make sure the link is copied correctly.'
                    );
                }

                addLog(language === 'id'
                    ? `Mengunduh CSV dari endpoint ekspor: ${fetchUrl.substring(0, 50)}...`
                    : `Fetching CSV from export endpoint: ${fetchUrl.substring(0, 50)}...`
                );

                const response = await fetch(fetchUrl);
                if (!response.ok) {
                    throw new Error(language === 'id'
                        ? 'Gagal mengunduh spreadsheet. Pastikan setelan berbagi diatur ke: "Siapa saja yang memiliki link dapat melihat" (Anyone with the link can view).'
                        : 'Failed to fetch spreadsheet. Ensure sharing is set to: "Anyone with the link can view".'
                    );
                }

                const csvText = await response.text();
                const lines = csvText.split('\n').map(line => line.split(','));
                if (lines.length < 2) {
                    throw new Error(language === 'id'
                        ? 'Spreadsheet tidak memiliki baris data yang cukup.'
                        : 'Spreadsheet does not contain enough data rows.'
                    );
                }

                const headers = lines[0].map(h => h.trim().replace(/^["']|["']$/g, '').toLowerCase());

                const timeIdx = headers.findIndex(h => h.includes('time') || h.includes('tanggal') || h.includes('stamp') || h.includes('waktu'));
                const suhuIdx = headers.findIndex(h => h.includes('suhu') || h.includes('temp') || h.includes('celcius') || h.includes('temperatur'));
                const phIdx = headers.findIndex(h => h.includes('ph') || h.includes('keasaman'));
                const tdsIdx = headers.findIndex(h => h.includes('tds') || h.includes('ppm') || h.includes('salinitas'));

                if (suhuIdx === -1 || phIdx === -1 || tdsIdx === -1) {
                    throw new Error(language === 'id'
                        ? 'Kolom wajib (suhu, ph, tds) tidak ditemukan di baris pertama sheet.'
                        : 'Required columns (suhu/temp, ph, tds) not found in sheet headers.'
                    );
                }

                for (let i = 1; i < lines.length; i++) {
                    const row = lines[i];
                    if (row.length < headers.length) continue;

                    const rawTime = timeIdx !== -1 && row[timeIdx] ? String(row[timeIdx]) : '';
                    const timeVal = rawTime
                        ? rawTime.replace(/['"\\<>]/g, '').trim().substring(0, 30)
                        : `Baris ${i}`;
                    const suhuVal = parseFloat(row[suhuIdx]);
                    const phVal = parseFloat(row[phIdx]);
                    const tdsVal = parseFloat(row[tdsIdx]);

                    if (!isNaN(suhuVal) && !isNaN(phVal) && !isNaN(tdsVal)) {
                        parsedRows.push({
                            time: timeVal,
                            suhu: suhuVal,
                            ph: phVal,
                            tds: tdsVal
                        });
                    }
                }
            }

            const currentFormat = detectSheetDateFormat(parsedRows.map(d => d.time));
            // Downsample to 15-minute intervals if we have high-frequency data
            const downsampledRows = downsampleTo15Min(parsedRows, currentFormat);
            // Sort downsampledRows chronologically to prevent out-of-order date calculations
            downsampledRows.sort((a, b) => {
                const dA = parseDateSafe(a.time, currentFormat) || new Date(0);
                const dB = parseDateSafe(b.time, currentFormat) || new Date(0);
                return dA.getTime() - dB.getTime();
            });
            const limitedRows = downsampledRows.slice(-30000); // 30,000 rows max fits comfortably in localStorage (~2.4MB)

            setRawParsedData(limitedRows);
            localStorage.setItem('livinglab_sheet_url', pastedUrl);
            localStorage.setItem('livinglab_parsed_data', JSON.stringify(limitedRows));

            setStatusMessage(language === 'id'
                ? 'Spreadsheet berhasil disinkronkan dan disimpan!'
                : 'Spreadsheet successfully synced and saved!'
            );
            addLog(language === 'id'
                ? `Sinkronisasi sukses: Membaca ${parsedRows.length} baris (menyimpan ${limitedRows.length} baris terbaru).`
                : `Sync success: Parsed ${parsedRows.length} rows (retained latest ${limitedRows.length} rows).`
            );
            if (triggerRefresh) {
                triggerRefresh();
            }
        } catch (err) {
            console.error(err);
            setStatusMessage(language === 'id' ? `Gagal Sinkronisasi: ${err.message}` : `Sync Failed: ${err.message}`);
            addLog(`Sync failed: ${err.message}`);
        } finally {
            setIsSyncing(false);
        }
    };

    const handleSyncClick = () => {
        fetchAndParseSpreadsheet(spreadsheetUrl);
    };



    // Get date range of the dataset
    const getDatasetRange = () => {
        if (!rawParsedData || rawParsedData.length === 0) return null;
        const dates = rawParsedData.map(d => parseDateSafe(d.time, detectedFormat)).filter(d => d !== null);
        if (dates.length === 0) return null;

        let minDate = dates[0];
        let maxDate = dates[0];
        for (let i = 1; i < dates.length; i++) {
            if (dates[i] < minDate) minDate = dates[i];
            if (dates[i] > maxDate) maxDate = dates[i];
        }
        return { minDate, maxDate };
    };

    // Generate 6-month periods starting from the earliest month
    const get6MonthPeriods = () => {
        const range = getDatasetRange();
        if (!range) return [];

        const { minDate, maxDate } = range;
        const diffMs = maxDate.getTime() - minDate.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        // If the data spans less than 365 days (1 year), do not provide 6-month options
        if (diffDays < 365) return [];

        const periods = [];

        // Start from the 1st of the earliest month
        let currentStart = new Date(minDate.getFullYear(), minDate.getMonth(), 1);

        const monthNamesId = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const monthNamesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthNames = language === 'id' ? monthNamesId : monthNamesEn;

        while (currentStart <= maxDate) {
            const currentEnd = new Date(currentStart.getFullYear(), currentStart.getMonth() + 5, 28); // end of 6th month

            const startLabel = `${monthNames[currentStart.getMonth()]} ${currentStart.getFullYear()}`;
            const endLabel = `${monthNames[currentEnd.getMonth()]} ${currentEnd.getFullYear()}`;

            periods.push({
                start: new Date(currentStart),
                end: new Date(currentStart.getFullYear(), currentStart.getMonth() + 6, 1), // exclusive end boundary
                label: `${startLabel} - ${endLabel}`
            });

            currentStart.setMonth(currentStart.getMonth() + 6);
        }
        return periods;
    };

    const periods = get6MonthPeriods();
    const showPeriodDropdown = periods.length > 1;

    const getPeriodFilteredData = () => {
        if (!showPeriodDropdown || selectedPeriod === 'all') return rawParsedData;

        let periodIndex = parseInt(selectedPeriod, 10);
        if (isNaN(periodIndex) || periodIndex < 0 || periodIndex >= periods.length) {
            // Default to latest period (the last one)
            if (periods.length > 0) {
                const latest = periods[periods.length - 1];
                return rawParsedData.filter(row => {
                    const d = parseDateSafe(row.time, detectedFormat);
                    return d && d >= latest.start && d < latest.end;
                });
            }
            return rawParsedData;
        }

        const period = periods[periodIndex];
        return rawParsedData.filter(row => {
            const d = parseDateSafe(row.time, detectedFormat);
            return d && d >= period.start && d < period.end;
        });
    };

    const periodData = getPeriodFilteredData();

    // Get filtered data based on Time Range Selector (12h, 3d, all) using real timestamps
    const getFilteredData = () => {
        if (periodData.length === 0) return [];

        // Dynamically calculate latestDate as the absolute maximum timestamp of all parsed dates in periodData
        const parsedDates = periodData.map(row => parseDateSafe(row.time, detectedFormat)).filter(d => d !== null);
        const latestDate = parsedDates.length > 0 ? new Date(Math.max(...parsedDates.map(d => d.getTime()))) : new Date();

        let filtered = [];
        if (timeRange === '12h') {
            const twelveHoursAgo = new Date(latestDate.getTime() - 12 * 60 * 60 * 1000);
            filtered = periodData.filter(row => {
                const rowDate = parseDateSafe(row.time, detectedFormat);
                return rowDate && rowDate >= twelveHoursAgo && rowDate <= latestDate;
            });
            filtered = downsampleData(filtered, 36);
        } else if (timeRange === '3d') {
            const threeDaysAgo = new Date(latestDate.getTime() - 3 * 24 * 60 * 60 * 1000);
            filtered = periodData.filter(row => {
                const rowDate = parseDateSafe(row.time, detectedFormat);
                return rowDate && rowDate >= threeDaysAgo && rowDate <= latestDate;
            });
            filtered = downsampleData(filtered, 144);
        } else {
            filtered = downsampleData(periodData, 120);
        }

        // Always return sorted chronologically by actual parsed date to prevent any timeline zigzag/scramble
        return filtered.sort((a, b) => {
            const dA = parseDateSafe(a.time, detectedFormat) || new Date(0);
            const dB = parseDateSafe(b.time, detectedFormat) || new Date(0);
            return dA.getTime() - dB.getTime();
        });
    };

    const activeData = getFilteredData();
    const latestRow = (periodData.length > 0 && periodData[periodData.length - 1]) || { time: '-', suhu: 0, ph: 0, tds: 0 };

    // Status limits check
    const getSuhuStatus = (val) => {
        if (val < 25.0 || val > 31.0) return { label: language === 'id' ? 'KRITIS' : 'CRITICAL', class: 'status-critical' };
        if (val < 26.0 || val > 30.0) return { label: language === 'id' ? 'PERINGATAN' : 'WARNING', class: 'status-warning' };
        return { label: 'NORMAL', class: 'status-normal' };
    };

    const getPhStatus = (val) => {
        if (val < 6.5 || val > 8.5) return { label: language === 'id' ? 'KRITIS' : 'CRITICAL', class: 'status-critical' };
        if (val < 7.0 || val > 8.0) return { label: language === 'id' ? 'PERINGATAN' : 'WARNING', class: 'status-warning' };
        return { label: 'NORMAL', class: 'status-normal' };
    };

    const getTdsStatus = (val) => {
        if (val < 150 || val > 500) return { label: language === 'id' ? 'KRITIS' : 'CRITICAL', class: 'status-critical' };
        if (val < 250 || val > 450) return { label: language === 'id' ? 'PERINGATAN' : 'WARNING', class: 'status-warning' };
        return { label: 'NORMAL', class: 'status-normal' };
    };



    // Helper to format date range label at the top of the chart (DD Month Name YYYY)
    const getActiveDateRangeLabel = () => {
        if (!activeData || activeData.length === 0) return '';

        const formatDate = (timeStr) => {
            const dateObj = parseDateSafe(timeStr, detectedFormat);
            if (!dateObj) return timeStr;

            const dateNum = dateObj.getDate();
            const monthNamesId = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
            const monthNamesEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            const monthNames = language === 'id' ? monthNamesId : monthNamesEn;
            const monthName = monthNames[dateObj.getMonth()];
            const yearNum = dateObj.getFullYear();

            return `${dateNum} ${monthName} ${yearNum}`;
        };

        const firstDate = formatDate(activeData[0].time);
        const lastDate = formatDate(activeData[activeData.length - 1].time);

        if (firstDate === lastDate) {
            return firstDate;
        }
        return `${firstDate} - ${lastDate}`;
    };



    // Chart config generator
    const getChartConfig = (label, dataPoints, color, bgColor) => {
        const labels = getLabelsForTelemetry(activeData, timeRange, language, detectedFormat);

        // Anomaly Highlight: color and resize point if parameter is outside normal range
        const pointBackgroundColors = dataPoints.map((val, idx) => {
            const item = activeData[idx];
            if (!item) return color;
            let isAnomaly = false;
            if (label === t.suhuLabel) {
                isAnomaly = item.suhu < 26.0 || item.suhu > 30.0;
            } else if (label === 'pH') {
                isAnomaly = item.ph < 7.0 || item.ph > 8.0;
            } else if (label === 'TDS') {
                isAnomaly = item.tds < 250 || item.tds > 450;
            }
            return isAnomaly ? '#ff1744' : color;
        });

        const pointRadii = dataPoints.map((val, idx) => {
            const item = activeData[idx];
            if (!item) return 3;
            let isAnomaly = false;
            if (label === t.suhuLabel) {
                isAnomaly = item.suhu < 26.0 || item.suhu > 30.0;
            } else if (label === 'pH') {
                isAnomaly = item.ph < 7.0 || item.ph > 8.0;
            } else if (label === 'TDS') {
                isAnomaly = item.tds < 250 || item.tds > 450;
            }
            return isAnomaly ? 6 : 3;
        });

        const pointHoverRadii = dataPoints.map((val, idx) => {
            const item = activeData[idx];
            if (!item) return 6;
            let isAnomaly = false;
            if (label === t.suhuLabel) {
                isAnomaly = item.suhu < 26.0 || item.suhu > 30.0;
            } else if (label === 'pH') {
                isAnomaly = item.ph < 7.0 || item.ph > 8.0;
            } else if (label === 'TDS') {
                isAnomaly = item.tds < 250 || item.tds > 450;
            }
            return isAnomaly ? 8 : 6;
        });

        return {
            labels,
            datasets: [
                {
                    label,
                    data: dataPoints,
                    borderColor: color,
                    backgroundColor: bgColor,
                    borderWidth: 2.5,
                    tension: 0.35,
                    fill: true,
                    pointBackgroundColor: pointBackgroundColors,
                    pointBorderColor: pointBackgroundColors,
                    pointRadius: pointRadii,
                    pointHoverRadius: pointHoverRadii,
                }
            ]
        };
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#0a0f1d',
                titleFont: { family: 'Outfit', size: 12 },
                bodyFont: { family: 'Inter', size: 11 },
                borderColor: 'rgba(0, 242, 254, 0.12)',
                borderWidth: 1,
                padding: 8,
                usePointStyle: true,
            }
        },
        scales: {
            x: {
                grid: {
                    color: (context) => {
                        if (context && typeof context.index === 'number' && context.chart && context.chart.data) {
                            const label = context.chart.data.labels[context.index];
                            if (label && label !== '') {
                                return 'rgba(255, 255, 255, 0.06)';
                            }
                        }
                        return 'transparent';
                    }
                },
                ticks: {
                    color: '#64748b',
                    font: { family: 'Inter', size: 9 },
                    autoSkip: timeRange !== 'all'
                }
            },
            y: {
                grid: { color: 'rgba(255, 255, 255, 0.02)' },
                ticks: { color: '#64748b', font: { family: 'Inter', size: 9 } }
            }
        }
    };

    const suhuChartOptions = {
        ...chartOptions,
        scales: {
            ...chartOptions.scales,
            y: {
                ...chartOptions.scales.y,
                ticks: {
                    ...chartOptions.scales.y.ticks,
                    stepSize: 0.5
                }
            }
        }
    };

    // Translations Map
    const t = {
        pondHeader: language === 'id' ? 'Kolam Bioflok' : 'Biofloc Pond',
        lastUpdated: language === 'id' ? 'Pembaruan Terakhir' : 'Last Updated',
        sheetTitle: language === 'id' ? 'Integrasi Google Spreadsheet' : 'Google Spreadsheet Integration',
        sheetDesc: language === 'id'
            ? 'Hubungkan dan visualisasikan data sensor kolam Anda secara real-time dari Google Sheets.'
            : 'Connect and visualize your pond sensor data in real-time from Google Sheets.',
        btnChange: language === 'id' ? 'Ubah Link Sheet' : 'Change Sheet Link',
        btnSync: language === 'id' ? 'Sinkronkan Data' : 'Sync Data',
        inputLabel: language === 'id' ? 'Link Google Sheets' : 'Google Sheets Link',
        guideTitle: language === 'id' ? 'Cara Menghubungkan Google Sheets:' : 'How to Connect Google Sheets:',
        guideStep1: language === 'id' ? 'Buka Spreadsheet sensor Anda.' : 'Open your sensor spreadsheet.',
        guideStep2: language === 'id' ? 'Klik tombol Bagikan (Share) di kanan atas.' : 'Click Share in the top right.',
        guideStep3: language === 'id' ? 'Ubah akses menjadi "Siapa saja yang memiliki link dapat melihat".' : 'Change general access to "Anyone with the link can view".',
        guideStep4: language === 'id' ? 'Salin link spreadsheet dan tempel pada kolom di atas.' : 'Copy the spreadsheet link and paste it into the column above.',
        guideStep5: language === 'id' ? 'Sistem merelasikan ID secara otomatis guna menghindari CORS.' : 'System binds the ID automatically to bypass CORS checks.',

        // Cards Suhu
        suhuLabel: language === 'id' ? 'Temperatur Air' : 'Temperature',
        suhuTooltip: language === 'id'
            ? 'Normal: 26°C - 30°C. Suhu air memengaruhi laju respirasi, metabolisme, dan nafsu makan ikan di Kolam Bioflok.'
            : 'Normal: 26°C - 30°C. Temperature affects respiration, metabolism, and fish appetite in Biofloc Pond.',

        // Cards pH
        phLabel: language === 'id' ? 'Kadar pH' : 'pH Level',
        phTooltip: language === 'id'
            ? 'Normal: 7.0 - 8.0. Stabilitas keasaman (pH) mencegah kerusakan jaringan insang dan stres toksisitas air.'
            : 'Normal: 7.0 - 8.0. Acidity (pH) stability prevents gill tissue damage and water toxicity stress.',

        // Cards TDS
        tdsLabel: language === 'id' ? 'TDS (Zat Padat Terlarut)' : 'TDS (Total Dissolved Solids)',
        tdsTooltip: language === 'id'
            ? 'Normal: 250 - 450 ppm. Mengukur konsentrasi senyawa terlarut (mineral dan garam). TDS tinggi menghambat oksigen kolam.'
            : 'Normal: 250 - 450 ppm. Measures concentration of dissolved compounds (minerals and salts). High TDS hinders pond oxygen.',

        recordedAt: language === 'id' ? 'Terekam' : 'Recorded',
        chartHeader: language === 'id' ? 'Histori Data Sensor Kolam Bioflok' : 'Biofloc Pond Sensor Data History',
        chartSub: language === 'id' ? 'Grafik sensor pH, suhu, dan TDS terpisah dari spreadsheet' : 'Separate sensor graphs for pH, temp, and TDS from spreadsheet',
        rangeAll: language === 'id' ? 'Semua Data' : 'All Data',
        range3d: language === 'id' ? '3 Hari Terakhir' : 'Last 3 Days',
        range12: language === 'id' ? '12 Jam Terakhir' : 'Last 12 Hours',
        logHeader: language === 'id' ? 'Live Log Sinkronisasi Spreadsheet' : 'Spreadsheet Sync Live Logs',
        logSub: language === 'id' ? 'Aktivitas parser data sensor harian kolam' : 'Daily pond sensor data parser activities',

        // Graph titles
        graphTemp: language === 'id' ? 'Temperatur Air Kolam (°C)' : 'Pond Temperature (°C)',
        graphPh: language === 'id' ? 'Kadar Derajat Keasaman (pH)' : 'Acidity Level (pH)',
        graphTds: language === 'id' ? 'TDS - Total Zat Padat Terlarut (ppm)' : 'TDS - Total Dissolved Solids (ppm)'
    };

    return (
        <div className="telemetry-grid">
            {/* Kolam Bioflok Title Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h2 style={{ color: 'white', fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 700 }}>
                    {t.pondHeader}
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                    <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                        {t.lastUpdated}: {latestRow.time}
                    </span>
                    {(() => {
                        const stale = isDataStale(latestRow.time, detectedFormat);
                        return (
                            <span
                                className={`status-badge ${stale ? 'status-critical' : 'updating'}`}
                                style={{
                                    fontSize: '0.75rem',
                                    padding: '0.25rem 0.75rem',
                                    background: stale ? 'rgba(255, 23, 68, 0.08)' : 'rgba(0, 242, 254, 0.08)',
                                    border: stale ? '1px solid var(--accent-red)' : '1px solid rgba(0, 242, 254, 0.2)',
                                    color: stale ? '#ff4a4a' : 'var(--accent-cyan)'
                                }}
                            >
                                <span className="status-pulse" style={{ backgroundColor: stale ? 'var(--accent-red)' : 'currentColor' }}></span>
                                {stale
                                    ? (language === 'id' ? 'Data Terlambat' : 'Stale Data')
                                    : (language === 'id' ? 'Data Terbaru: ' : 'Latest data: ') + getTimeAgo(latestRow.time, language, detectedFormat)
                                }
                            </span>
                        );
                    })()}
                </div>
            </div>

            {/* Threshold Warning Banner */}
            {(() => {
                const isSuhuOut = latestRow.suhu < 26.0 || latestRow.suhu > 30.0;
                const isPhOut = latestRow.ph < 7.0 || latestRow.ph > 8.0;
                const isTdsOut = latestRow.tds < 250 || latestRow.tds > 450;
                const hasAlert = isSuhuOut || isPhOut || isTdsOut;
                if (!hasAlert) return null;
                return (
                    <div className="glass-panel" style={{
                        background: 'rgba(255, 23, 68, 0.08)',
                        border: '1px solid var(--accent-red)',
                        borderRadius: '12px',
                        padding: '1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        color: '#ff4a4a',
                        position: 'relative',
                        zIndex: 10
                    }}>
                        <AlertTriangle size={24} style={{ flexShrink: 0 }} />
                        <div>
                            <h4 style={{ margin: 0, fontWeight: '700', fontSize: '1rem' }}>
                                {language === 'id' ? 'PERINGATAN: Kualitas Air Kolam Bioflok Tidak Normal!' : 'WARNING: Biofloc Pond Water Quality Abnormal!'}
                            </h4>
                            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: '#cbd5e1', lineHeight: '1.4' }}>
                                {language === 'id' ? 'Parameter terdeteksi di luar batas aman:' : 'Parameters detected outside safe limits:'}{' '}
                                {[
                                    isSuhuOut && `${language === 'id' ? 'Suhu' : 'Temperature'} (${latestRow.suhu}°C)`,
                                    isPhOut && `pH (${latestRow.ph})`,
                                    isTdsOut && `TDS (${latestRow.tds} ppm)`
                                ].filter(Boolean).join(', ')}.
                            </p>
                        </div>
                    </div>
                );
            })()}

            {/* Spreadsheet Integration Setup Panel */}
            <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <FileSpreadsheet className="console-success" size={24} />
                        <div>
                            <h3 style={{ fontSize: '1.15rem', color: 'white' }}>{t.sheetTitle}</h3>
                            <p style={{ fontSize: '0.85rem', color: '#64748b' }}>{t.sheetDesc}</p>
                        </div>
                    </div>
                    <div className="telemetry-actions" style={{ display: 'flex', gap: '0.75rem' }}>
                        <button
                            className="btn-secondary"
                            style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem' }}
                            onClick={() => setShowConfig(!showConfig)}
                        >
                            {t.btnChange}
                        </button>
                        <button
                            className="btn-primary"
                            style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem' }}
                            onClick={handleSyncClick}
                            disabled={isSyncing}
                        >
                            <RefreshCw size={16} className={isSyncing ? 'spin-slow' : ''} style={{ animation: isSyncing ? 'spin-slow 2s infinite linear' : '' }} />
                            {t.btnSync}
                        </button>
                    </div>
                </div>

                {showConfig && (
                    <div style={{
                        marginTop: '0.5rem',
                        background: 'rgba(255, 255, 255, 0.01)',
                        padding: '1.25rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem'
                    }}>
                        <div className="input-group">
                            <label>{t.inputLabel}</label>
                            <input
                                type="text"
                                value={spreadsheetUrl}
                                onChange={(e) => setSpreadsheetUrl(e.target.value.substring(0, 500))}
                                placeholder="https://docs.google.com/spreadsheets/d/.../edit?usp=sharing"
                                style={{ width: '100%' }}
                            />
                        </div>

                        <div style={{ fontSize: '0.8rem', color: '#64748b', lineHeight: '1.5' }}>
                            <span style={{ color: 'white', fontWeight: '600' }}>{t.guideTitle}</span>
                            <ol style={{ paddingLeft: '1.25rem', marginTop: '0.25rem' }}>
                                <li>{t.guideStep1}</li>
                                <li>{t.guideStep2}</li>
                                <li>{t.guideStep3}</li>
                                <li>{t.guideStep4}</li>
                                <li>{t.guideStep5}</li>
                            </ol>
                        </div>

                        {statusMessage && (
                            <div style={{
                                padding: '0.5rem 0.75rem',
                                borderRadius: '6px',
                                background: statusMessage.includes('Gagal') || statusMessage.includes('Failed') ? 'rgba(255, 23, 68, 0.05)' : 'rgba(0, 230, 118, 0.05)',
                                border: `1px solid ${statusMessage.includes('Gagal') || statusMessage.includes('Failed') ? 'var(--accent-red)' : 'var(--accent-green)'}`,
                                color: statusMessage.includes('Gagal') || statusMessage.includes('Failed') ? '#ff4a4a' : 'var(--accent-green)',
                                fontSize: '0.85rem'
                            }}>
                                {statusMessage}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Metrics Cards with Hover Tooltips */}
            <div className="metrics-row">
                {/* Card 1: Suhu */}
                <div className="metric-card glass-panel">
                    <div className="metric-info">
                        <span className="metric-label">{t.suhuLabel}</span>
                        <div className="metric-value">
                            {latestRow.suhu}
                            <span className="metric-unit">°C</span>
                        </div>
                        <span className={`metric-status ${getSuhuStatus(latestRow.suhu).class}`}>
                            {getSuhuStatus(latestRow.suhu).label}
                        </span>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.35rem' }}>
                            {t.recordedAt}: {latestRow.time}
                        </div>
                    </div>
                    <div className="metric-icon-wrap" style={{ color: 'var(--accent-cyan)' }}>
                        <Thermometer size={24} />
                    </div>
                    <div className="card-tooltip">
                        {t.suhuTooltip}
                    </div>
                </div>

                {/* Card 2: pH */}
                <div className="metric-card glass-panel">
                    <div className="metric-info">
                        <span className="metric-label">{t.phLabel}</span>
                        <div className="metric-value">
                            {latestRow.ph}
                        </div>
                        <span className={`metric-status ${getPhStatus(latestRow.ph).class}`}>
                            {getPhStatus(latestRow.ph).label}
                        </span>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.35rem' }}>
                            {t.recordedAt}: {latestRow.time}
                        </div>
                    </div>
                    <div className="metric-icon-wrap" style={{ color: 'var(--accent-green)' }}>
                        <Droplet size={24} />
                    </div>
                    <div className="card-tooltip">
                        {t.phTooltip}
                    </div>
                </div>

                {/* Card 3: TDS */}
                <div className="metric-card glass-panel">
                    <div className="metric-info">
                        <span className="metric-label">{t.tdsLabel}</span>
                        <div className="metric-value">
                            {latestRow.tds}
                            <span className="metric-unit">ppm</span>
                        </div>
                        <span className={`metric-status ${getTdsStatus(latestRow.tds).class}`}>
                            {getTdsStatus(latestRow.tds).label}
                        </span>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.35rem' }}>
                            {t.recordedAt}: {latestRow.time}
                        </div>
                    </div>
                    <div className="metric-icon-wrap" style={{ color: 'var(--accent-orange)' }}>
                        <Layers size={24} />
                    </div>
                    <div className="card-tooltip">
                        {t.tdsTooltip}
                    </div>
                </div>
            </div>

            {/* Time Range Selector & 3 Separate Charts */}
            <div className="charts-grid">
                <div className="chart-card glass-panel" style={{ paddingBottom: '2.5rem' }}>
                    <div className="chart-header" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                        <div className="chart-title">
                            <h3>{t.chartHeader}</h3>
                            <p>{t.chartSub}</p>
                            <div style={{ fontSize: '0.9rem', color: 'var(--accent-cyan)', fontWeight: '600', marginTop: '0.35rem' }}>
                                {getActiveDateRangeLabel()}
                            </div>
                        </div>
                        <div className="chart-header-controls" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                            {showPeriodDropdown && (
                                <div className="period-selector-wrap">
                                    <span className="period-label">
                                        {language === 'id' ? 'Periode:' : 'Period:'}
                                    </span>
                                    <select
                                        className="period-select"
                                        value={selectedPeriod}
                                        onChange={(e) => setSelectedPeriod(e.target.value)}
                                    >
                                        <option value="latest">{language === 'id' ? 'Terbaru (6 Bln)' : 'Latest (6 Mos)'}</option>
                                        {periods.map((p, idx) => (
                                            <option key={idx} value={idx}>{p.label}</option>
                                        ))}
                                        <option value="all">{language === 'id' ? 'Semua Riwayat' : 'All History'}</option>
                                    </select>
                                </div>
                            )}
                            <div className="range-selector">
                                <button
                                    className={`range-btn ${timeRange === 'all' ? 'active' : ''}`}
                                    onClick={() => setTimeRange('all')}
                                >
                                    {t.rangeAll}
                                </button>
                                <button
                                    className={`range-btn ${timeRange === '3d' ? 'active' : ''}`}
                                    onClick={() => setTimeRange('3d')}
                                >
                                    {t.range3d}
                                </button>
                                <button
                                    className={`range-btn ${timeRange === '12h' ? 'active' : ''}`}
                                    onClick={() => setTimeRange('12h')}
                                >
                                    {t.range12}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="charts-stack">
                        {/* Chart 1: Suhu */}
                        <div className="chart-row" style={{ height: '220px', width: '100%', marginBottom: '2.5rem' }}>
                            <div className="chart-row-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                <h4 style={{ color: 'var(--accent-cyan)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                                    <span className="status-pulse" style={{ backgroundColor: 'var(--accent-cyan)', width: '6px', height: '6px' }}></span>
                                    {t.graphTemp}
                                </h4>
                                <button
                                    className="btn-secondary"
                                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', borderRadius: '4px' }}
                                    onClick={() => handleExportChart(suhuChartRef, 'suhu_telemetry.png')}
                                >
                                    <Download size={12} /> {language === 'id' ? 'Unduh PNG' : 'Download PNG'}
                                </button>
                            </div>
                            <div style={{ height: '190px', position: 'relative', width: '100%', maxWidth: '100%' }}>
                                {isSyncing ? (
                                    <div className="skeleton skeleton-chart" />
                                ) : (
                                    <Line
                                        ref={suhuChartRef}
                                        data={getChartConfig(t.suhuLabel, activeData.map(d => d.suhu), '#00f2fe', 'rgba(0, 242, 254, 0.02)')}
                                        options={suhuChartOptions}
                                    />
                                )}
                            </div>
                        </div>

                        {/* Chart 2: pH */}
                        <div className="chart-row" style={{ height: '220px', width: '100%', marginBottom: '2.5rem' }}>
                            <div className="chart-row-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                <h4 style={{ color: 'var(--accent-green)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                                    <span className="status-pulse" style={{ backgroundColor: 'var(--accent-green)', width: '6px', height: '6px' }}></span>
                                    {t.graphPh}
                                </h4>
                                <button
                                    className="btn-secondary"
                                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', borderRadius: '4px' }}
                                    onClick={() => handleExportChart(phChartRef, 'ph_telemetry.png')}
                                >
                                    <Download size={12} /> {language === 'id' ? 'Unduh PNG' : 'Download PNG'}
                                </button>
                            </div>
                            <div style={{ height: '190px', position: 'relative', width: '100%', maxWidth: '100%' }}>
                                {isSyncing ? (
                                    <div className="skeleton skeleton-chart" />
                                ) : (
                                    <Line
                                        ref={phChartRef}
                                        data={getChartConfig('pH', activeData.map(d => d.ph), '#00e676', 'rgba(0, 230, 118, 0.02)')}
                                        options={chartOptions}
                                    />
                                )}
                            </div>
                        </div>

                        {/* Chart 3: TDS */}
                        <div className="chart-row" style={{ height: '220px', width: '100%' }}>
                            <div className="chart-row-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                <h4 style={{ color: 'var(--accent-orange)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                                    <span className="status-pulse" style={{ backgroundColor: 'var(--accent-orange)', width: '6px', height: '6px' }}></span>
                                    {t.graphTds}
                                </h4>
                                <button
                                    className="btn-secondary"
                                    style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', borderRadius: '4px' }}
                                    onClick={() => handleExportChart(tdsChartRef, 'tds_telemetry.png')}
                                >
                                    <Download size={12} /> {language === 'id' ? 'Unduh PNG' : 'Download PNG'}
                                </button>
                            </div>
                            <div style={{ height: '190px', position: 'relative', width: '100%', maxWidth: '100%' }}>
                                {isSyncing ? (
                                    <div className="skeleton skeleton-chart" />
                                ) : (
                                    <Line
                                        ref={tdsChartRef}
                                        data={getChartConfig('TDS', activeData.map(d => d.tds), '#ff9100', 'rgba(255, 145, 0, 0.02)')}
                                        options={chartOptions}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sync Logger Console */}
                <div className="feed-card glass-panel" style={{ maxHeight: '350px', marginTop: '1.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <AlertCircle size={18} style={{ color: 'var(--accent-cyan)' }} />
                        <h3 style={{ fontSize: '1.1rem', color: 'white' }}>{t.logHeader}</h3>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#64748b' }}>{t.logSub}</p>

                    <div className="feed-stream" style={{ maxHeight: '250px' }}>
                        {syncLogs.map((log, index) => (
                            <div key={index} className="feed-item">
                                <span className="feed-msg" style={{ width: '100%', textAlign: 'left', fontFamily: 'monospace', fontSize: '0.8rem', color: log.includes('success') || log.includes('sukses') ? 'var(--accent-green)' : log.includes('failed') || log.includes('Gagal') ? '#ff4a4a' : '#cbd5e1' }}>
                                    {log}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
