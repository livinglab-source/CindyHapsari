import React, { useState, useEffect } from 'react';
import { X, ShieldAlert, Lock, User, Loader2 } from 'lucide-react';

const sha256 = async (message) => {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export default function LoginModal({ onClose, onLoginSuccess, language }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [failedAttempts, setFailedAttempts] = useState(() => {
    return parseInt(localStorage.getItem('login_failed_attempts') || '0', 10);
  });
  const [lockoutTimeLeft, setLockoutTimeLeft] = useState(0);

  useEffect(() => {
    const checkLockout = () => {
      const lockoutEnd = localStorage.getItem('login_lockout_end');
      if (lockoutEnd) {
        const remaining = Math.ceil((parseInt(lockoutEnd, 10) - Date.now()) / 1000);
        if (remaining > 0) {
          setLockoutTimeLeft(remaining);
        } else {
          setLockoutTimeLeft(0);
          localStorage.removeItem('login_lockout_end');
          localStorage.removeItem('login_failed_attempts');
          setFailedAttempts(0);
        }
      }
    };
    checkLockout();
    const timer = setInterval(checkLockout, 1000);
    return () => clearInterval(timer);
  }, []);

  const t = {
    title: 'LivingLab Fisheries',
    subtitle: language === 'id' 
      ? 'Masukkan kredensial untuk mengakses data sensor kolam' 
      : 'Enter credentials to access pond sensor data',
    errRequired: language === 'id' 
      ? 'Username dan Password wajib diisi.' 
      : 'Username and Password are required.',
    errInvalid: language === 'id' 
      ? 'Username atau password salah. Silakan coba lagi.' 
      : 'Incorrect username or password. Please try again.',
    loadingText: language === 'id' ? 'Memverifikasi...' : 'Verifying...',
    btnSubmit: language === 'id' ? 'Masuk Portal' : 'Enter Portal'
  };

  const incrementFailedAttempts = () => {
    const newAttempts = failedAttempts + 1;
    setFailedAttempts(newAttempts);
    localStorage.setItem('login_failed_attempts', String(newAttempts));

    if (newAttempts >= 5) {
      const lockoutEnd = Date.now() + 30000;
      localStorage.setItem('login_lockout_end', String(lockoutEnd));
      setLockoutTimeLeft(30);
      setError(language === 'id'
        ? 'Terlalu banyak percobaan gagal. Akses dikunci selama 30 detik.'
        : 'Too many failed attempts. Locked for 30 seconds.'
      );
    } else {
      setError(t.errInvalid + ` (${newAttempts}/5)`);
    }
    setIsLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (lockoutTimeLeft > 0) {
      setError(language === 'id'
        ? `Terlalu banyak percobaan masuk gagal. Coba lagi dalam ${lockoutTimeLeft} detik.`
        : `Too many failed attempts. Try again in ${lockoutTimeLeft} seconds.`
      );
      return;
    }

    const cleanUsername = username.trim().substring(0, 50);
    const cleanPassword = password.substring(0, 30);

    if (!cleanUsername || !cleanPassword) {
      setError(t.errRequired);
      return;
    }

    setIsLoading(true);

    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
      let loggedIn = false;
      let session = null;

      try {
        const response = await fetch(`${API_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUsername, password: cleanPassword })
        });
        
        if (response.ok) {
          const result = await response.json();
          loggedIn = true;
          session = {
            isAuthenticated: true,
            loginTime: Date.now(),
            username: cleanUsername.toLowerCase(),
            token: result.access_token
          };
        } else if (response.status === 401) {
          setError(language === 'id' ? 'Username atau password salah.' : 'Incorrect username or password.');
          incrementFailedAttempts();
          return;
        }
      } catch (fetchErr) {
        console.warn("Backend API offline, falling back to local hash validation:", fetchErr);
      }

      if (!loggedIn) {
        const userHash = await sha256(cleanUsername.toLowerCase());
        const passHash = await sha256(cleanPassword);

        const ADMIN_USER_HASH = import.meta.env.VITE_ADMIN_USER_HASH;
        const ADMIN_PASS_HASH = import.meta.env.VITE_ADMIN_PASS_HASH;

        if (userHash === ADMIN_USER_HASH && passHash === ADMIN_PASS_HASH) {
          loggedIn = true;
          session = {
            isAuthenticated: true,
            loginTime: Date.now(),
            username: cleanUsername.toLowerCase()
          };
        }
      }

      if (loggedIn) {
        localStorage.removeItem('login_failed_attempts');
        localStorage.removeItem('login_lockout_end');
        setTimeout(() => {
          setIsLoading(false);
          onLoginSuccess(session);
        }, 1000);
      } else {
        incrementFailedAttempts();
      }
    } catch (err) {
      console.error(err);
      setError(language === 'id' ? 'Terjadi kesalahan sistem.' : 'A system error occurred.');
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel">
        <button className="modal-close" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>

        <div className="modal-header">
          <h2>{t.title}</h2>
          <p>{t.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <label htmlFor="username">Username</label>
            <div style={{ position: 'relative' }}>
              <User
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b'
                }}
              />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                disabled={isLoading}
                style={{ paddingLeft: '2.5rem', width: '100%' }}
              />
            </div>
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b'
                }}
              />
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isLoading}
                style={{ paddingLeft: '2.5rem', width: '100%' }}
              />
            </div>
          </div>

          {error && (
            <div className="error-message">
              <ShieldAlert size={16} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="login-submit-btn" disabled={isLoading}>
            {isLoading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <Loader2 size={18} style={{ animation: 'spin-slow 2s infinite linear' }} />
                {t.loadingText}
              </span>
            ) : (
              t.btnSubmit
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
