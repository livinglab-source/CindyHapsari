import React, { useState, useEffect } from 'react';
import LandingPage from './components/LandingPage';
import LoginModal from './components/LoginModal';
import Dashboard from './components/Dashboard';
import AboutPage from './components/AboutPage';
import { ArrowLeft } from 'lucide-react';

const simpleChecksum = (str, secret) => {
  let hash = 0;
  const combined = str + secret;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(16);
};

function NotFoundPage({ onBack, language }) {
  return (
    <div className="not-found-page">
      <h1>404</h1>
      <h2>{language === 'id' ? 'Halaman Tidak Ditemukan' : 'Page Not Found'}</h2>
      <p>
        {language === 'id' 
          ? 'Tautan yang Anda ikuti salah atau halaman telah dipindahkan.' 
          : 'The link you followed is incorrect or the page has been moved.'}
      </p>
      <button className="btn-primary" onClick={onBack} style={{ marginTop: '1rem' }}>
        <ArrowLeft size={16} />
        {language === 'id' ? 'Kembali ke Beranda' : 'Back to Home'}
      </button>
    </div>
  );
}

const checkSessionSync = () => {
  try {
    const sessionPayloadStr = localStorage.getItem('livinglab_session');
    if (sessionPayloadStr) {
      const payload = JSON.parse(sessionPayloadStr);
      if (payload && payload.data && payload.sig) {
        const secret = import.meta.env.VITE_SESSION_SECRET;
        const computedSig = simpleChecksum(payload.data, secret);
        if (computedSig !== payload.sig) {
          return false;
        }
        const session = JSON.parse(payload.data);
        if (session && session.isAuthenticated && session.loginTime) {
          const elapsedTime = Date.now() - session.loginTime;
          const twoHours = 2 * 60 * 60 * 1000;
          if (elapsedTime >= twoHours) {
            return false;
          }
          return true;
        }
      }
    }
  } catch (e) {
    console.error("Session verification error in sync check:", e);
  }
  return false;
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => checkSessionSync());
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [language, setLanguage] = useState('id');
  const [page, setPage] = useState(() => {
    const hash = window.location.hash.replace('#/', '').replace('#', '');
    if (!hash || hash === 'landing' || hash === 'home') return 'home';
    if (hash === 'dashboard' || hash === 'monitoring-page') return 'monitoring-page';
    if (hash === 'about') return 'about';
    return '404';
  });

  useEffect(() => {
    const checkSession = () => {
      try {
        const sessionPayloadStr = localStorage.getItem('livinglab_session');
        if (sessionPayloadStr) {
          const payload = JSON.parse(sessionPayloadStr);
          if (payload && payload.data && payload.sig) {
            const secret = import.meta.env.VITE_SESSION_SECRET;
            const computedSig = simpleChecksum(payload.data, secret);
            if (computedSig !== payload.sig) {
              console.warn("Session signature mismatch! Logging out.");
              localStorage.removeItem('livinglab_session');
              setIsAuthenticated(false);
              return;
            }
            const session = JSON.parse(payload.data);
            if (session && session.isAuthenticated && session.loginTime) {
              const elapsedTime = Date.now() - session.loginTime;
              const twoHours = 2 * 60 * 60 * 1000;
              if (elapsedTime >= twoHours) {
                localStorage.removeItem('livinglab_session');
                setIsAuthenticated(false);
                alert(
                  language === 'id'
                    ? 'Sesi Login Berakhir, mohon login kembali.'
                    : 'Login session expired, please login again.'
                );
              } else {
                setIsAuthenticated(true);
              }
            }
          } else {
            localStorage.removeItem('livinglab_session');
            setIsAuthenticated(false);
          }
        }
      } catch (e) {
        console.error("Session verification error:", e);
      }
    };

    checkSession();

    const interval = setInterval(checkSession, 15000);
    return () => clearInterval(interval);
  }, [language]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#/', '').replace('#', '');
      if (!hash || hash === 'landing' || hash === 'home') {
        setPage('home');
      } else if (hash === 'dashboard' || hash === 'monitoring-page') {
        setPage('monitoring-page');
      } else if (hash === 'about') {
        setPage('about');
      } else {
        setPage('404');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Synchronize hash with authentication state
  useEffect(() => {
    const hash = window.location.hash.replace('#/', '').replace('#', '');
    if (isAuthenticated) {
      if (!hash || hash === 'home' || hash === 'landing' || hash === 'dashboard') {
        window.location.hash = '#/monitoring-page';
        setPage('monitoring-page');
      }
    } else {
      if (!hash || hash === 'monitoring-page' || hash === 'dashboard' || hash === 'landing') {
        window.location.hash = '#/home';
        setPage('home');
      }
    }
  }, [isAuthenticated, page]);

  const handleLoginSuccess = (sessionData) => {
    const secret = import.meta.env.VITE_SESSION_SECRET;
    const session = sessionData || {
      isAuthenticated: true,
      loginTime: Date.now(),
      username: '[REDACTED_EMAIL]'
    };
    const sessionStr = JSON.stringify(session);
    const signature = simpleChecksum(sessionStr, secret);
    localStorage.setItem('livinglab_session', JSON.stringify({ data: sessionStr, sig: signature }));
    setIsAuthenticated(true);
    setIsLoginOpen(false);
    window.location.hash = '#/monitoring-page';
    setPage('monitoring-page');
  };

  const handleLogout = () => {
    localStorage.removeItem('livinglab_session');
    setIsAuthenticated(false);
    window.location.hash = '#/home';
    setPage('home');
  };

  const handleBack = () => {
    if (isAuthenticated) {
      window.location.hash = '#/monitoring-page';
      setPage('monitoring-page');
    } else {
      window.location.hash = '#/home';
      setPage('home');
    }
  };

  return (
    <div className="app-container">
      {page === 'about' ? (
        <AboutPage 
          onBack={handleBack} 
          language={language}
          setLanguage={setLanguage}
        />
      ) : page === '404' ? (
        <NotFoundPage 
          onBack={handleBack} 
          language={language}
        />
      ) : page === 'monitoring-page' ? (
        <Dashboard 
          onLogout={handleLogout} 
          language={language}
          setLanguage={setLanguage}
        />
      ) : (
        <LandingPage 
          onOpenLogin={() => setIsLoginOpen(true)} 
          language={language}
          setLanguage={setLanguage}
        />
      )}

      {isLoginOpen && (
        <LoginModal 
          onClose={() => setIsLoginOpen(false)} 
          onLoginSuccess={handleLoginSuccess} 
          language={language}
        />
      )}
    </div>
  );
}
