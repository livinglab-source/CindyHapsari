import React, { useState } from 'react';
import { Activity, FileSpreadsheet, Sparkles, Clock, LogOut, User, Menu, X } from 'lucide-react';
import WaterQualityOverview from './WaterQualityOverview';
import RealTimeTelemetry from './RealTimeTelemetry';
import ForecastInsights from './ForecastInsights';
import ModelScheduler from './ModelScheduler';

export default function Dashboard({ onLogout, language, setLanguage }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const triggerRefresh = () => setRefreshTrigger(prev => prev + 1);

  const getTabTitle = () => {
    if (activeTab === 'overview') {
      return language === 'id' ? 'Evaluasi Kualitas Air' : 'Water Quality Evaluation';
    } else if (activeTab === 'telemetry') {
      return language === 'id' ? 'Monitoring Telemetri' : 'Telemetry Monitoring';
    } else if (activeTab === 'forecast') {
      return language === 'id' ? 'Prediksi & Insight AI' : 'AI Forecast & Insights';
    } else if (activeTab === 'scheduler') {
      return language === 'id' ? 'Scheduler Model Harian' : 'Daily Model Scheduler';
    }
    return 'Dashboard';
  };

  const getTabSubtitle = () => {
    if (activeTab === 'overview') {
      return language === 'id'
        ? 'Indeks kualitas air (AWQI) kolam saat ini dan peramalan AI 3 hari ke depan'
        : 'Pond water quality index (AWQI) currently and AI forecasting for 3 days ahead';
    } else if (activeTab === 'telemetry') {
      return language === 'id'
        ? 'Visualisasi data kualitas air kolam langsung dari Google Spreadsheet'
        : 'Visualization of pond water quality data directly from Google Spreadsheet';
    } else if (activeTab === 'forecast') {
      return language === 'id'
        ? 'Prediksi kondisi air 3 hari ke depan berdasarkan model Deep Learning'
        : 'Water conditions prediction for 3 days ahead based on Deep Learning models';
    } else if (activeTab === 'scheduler') {
      return language === 'id'
        ? 'Pengaturan jadwal eksekusi model pelatihan dan peramalan berkala'
        : 'Configuration of training and prediction scheduler models';
    }
    return '';
  };

  // Translations
  const t = {
    overviewTab: language === 'id' ? 'Evaluasi Kualitas Air' : 'Water Quality Overview',
    telemetryTab: language === 'id' ? 'Monitoring Real-Time' : 'Real-Time Monitoring',
    forecastTab: language === 'id' ? 'Prediksi & Insight' : 'Prediction & Insight',
    schedulerTab: language === 'id' ? 'Scheduler Model' : 'Model Scheduler',
    accessLevel: language === 'id' ? 'Level Akses: Full' : 'Access Level: Full',
    logoutBtn: language === 'id' ? 'Log Out Portal' : 'Log Out Portal',
    connectionStable: language === 'id' ? 'Koneksi Spreadsheets Stabil' : 'Spreadsheet Connection Stable'
  };

  return (
    <div className="dashboard-container">
      {/* Background Orbs */}
      <div className="bg-orbs">
        <div className="orb orb-1" style={{ width: '400px', height: '400px', opacity: 0.15 }}></div>
        <div className="orb orb-2" style={{ width: '500px', height: '500px', opacity: 0.15 }}></div>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${isMobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img src="/assets/logo/Logo Transparent.webp" alt="LivingLab Fisheries Logo" style={{ height: '32px', objectFit: 'contain' }} />
          <span>LivingLab Fisheries</span>
        </div>

        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => { setActiveTab('overview'); setIsMobileMenuOpen(false); }}
          >
            <Activity size={18} />
            <span>{t.overviewTab}</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'telemetry' ? 'active' : ''}`}
            onClick={() => { setActiveTab('telemetry'); setIsMobileMenuOpen(false); }}
          >
            <FileSpreadsheet size={18} />
            <span>{t.telemetryTab}</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'forecast' ? 'active' : ''}`}
            onClick={() => { setActiveTab('forecast'); setIsMobileMenuOpen(false); }}
          >
            <Sparkles size={18} />
            <span>{t.forecastTab}</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'scheduler' ? 'active' : ''}`}
            onClick={() => { setActiveTab('scheduler'); setIsMobileMenuOpen(false); }}
          >
            <Clock size={18} />
            <span>{t.schedulerTab}</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', padding: '0.5rem' }}>
            <div style={{
              background: 'rgba(255,255,255,0.05)',
              borderRadius: '50%',
              padding: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-cyan)'
            }}>
              <User size={18} />
            </div>
            <div>
              <p style={{ fontSize: '0.9rem', color: 'white', fontWeight: '600' }}>Administrator</p>
              <p style={{ fontSize: '0.75rem', color: '#64748b' }}>{t.accessLevel}</p>
            </div>
          </div>
          <button className="btn-logout" onClick={() => { setShowLogoutConfirm(true); setIsMobileMenuOpen(false); }}>
            <LogOut size={16} />
            <span>{t.logoutBtn}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="mobile-sidebar-backdrop" 
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Top Navbar */}
      <div style={{
        display: 'none',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem',
        background: 'rgba(10, 15, 29, 0.95)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        width: '100%'
      }} className="mobile-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <img src="/assets/logo/Logo Transparent.webp" alt="LivingLab Fisheries Logo" style={{ height: '28px', objectFit: 'contain' }} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'white' }}>LivingLab</span>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {/* Language Toggle Switch */}
          <div className="language-switch">
            <button 
              className={`switch-option ${language === 'id' ? 'active' : ''}`}
              onClick={() => setLanguage('id')}
              style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
            >
              ID
            </button>
            <button 
              className={`switch-option ${language === 'en' ? 'active' : ''}`}
              onClick={() => setLanguage('en')}
              style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
            >
              EN
            </button>
          </div>

          <div className="status-badge mobile-status-badge" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
            <span className="status-pulse" style={{ backgroundColor: 'var(--accent-green)' }}></span>
            <span className="status-text">{language === 'id' ? 'Stabil' : 'Stable'}</span>
          </div>

          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'white', 
              cursor: 'pointer', 
              padding: '0.25rem', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              zIndex: 1001
            }}
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Dashboard Main Content */}
      <main className="dashboard-main">
        <header className="dashboard-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div className="header-title">
            <h1>{getTabTitle()}</h1>
            <p>{getTabSubtitle()}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }} className="desktop-header-controls">
            {/* Language Toggle Switch */}
            <div className="language-switch">
              <button 
                className={`switch-option ${language === 'id' ? 'active' : ''}`}
                onClick={() => setLanguage('id')}
              >
                ID
              </button>
              <button 
                className={`switch-option ${language === 'en' ? 'active' : ''}`}
                onClick={() => setLanguage('en')}
              >
                EN
              </button>
            </div>

            <div className="status-badge">
              <span className="status-pulse" style={{ backgroundColor: 'var(--accent-green)' }}></span>
              <span>{t.connectionStable}</span>
            </div>
          </div>
        </header>

        {/* View render - Kept mounted in DOM to preserve Google Spreadsheet sync state across tabs */}
        <section style={{ animation: 'pulse-glow 0.5s ease-out' }}>
          <div style={{ display: activeTab === 'overview' ? 'block' : 'none' }}>
            <WaterQualityOverview language={language} />
          </div>
          <div style={{ display: activeTab === 'telemetry' ? 'block' : 'none' }}>
            <RealTimeTelemetry language={language} triggerRefresh={triggerRefresh} />
          </div>
          <div style={{ display: activeTab === 'forecast' ? 'block' : 'none' }}>
            <ForecastInsights language={language} activeTab={activeTab} refreshTrigger={refreshTrigger} />
          </div>
          <div style={{ display: activeTab === 'scheduler' ? 'block' : 'none' }}>
            <ModelScheduler language={language} triggerRefresh={triggerRefresh} />
          </div>
        </section>
      </main>

      {/* Logout Confirmation Modal Overlay */}
      {showLogoutConfirm && (
        <div className="modal-overlay" style={{ zIndex: 1000 }}>
          <div className="modal-content glass-panel" style={{ maxWidth: '380px', textAlign: 'center', padding: '2rem' }}>
            <h3 style={{ color: 'white', fontSize: '1.25rem', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
              {language === 'id' ? 'Konfirmasi Log Out' : 'Confirm Log Out'}
            </h3>
            <p style={{ color: '#cbd5e1', fontSize: '0.9rem', marginBottom: '1.5rem', lineHeight: '1.5' }}>
              {language === 'id'
                ? 'Apakah Anda yakin ingin melakukan Log Out dari portal?'
                : 'Are you sure you want to log out from the portal?'}
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button
                className="btn-primary"
                style={{
                  padding: '0.5rem 1.5rem',
                  fontSize: '0.9rem',
                  background: 'linear-gradient(135deg, #ff1744 0%, #ff4a4a 100%)',
                  boxShadow: '0 4px 15px rgba(255, 23, 68, 0.25)',
                  border: 'none',
                  color: 'white',
                  fontWeight: '600'
                }}
                onClick={onLogout}
              >
                {language === 'id' ? 'Ya, Log Out' : 'Yes, Log Out'}
              </button>
              <button
                className="btn-secondary"
                style={{ padding: '0.5rem 1.5rem', fontSize: '0.9rem' }}
                onClick={() => setShowLogoutConfirm(false)}
              >
                {language === 'id' ? 'Batal' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
