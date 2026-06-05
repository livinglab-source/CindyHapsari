import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import App from '../../src/App';

describe('App Routing and Session Lifecycle', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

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

  it('renders landing page by default when no session is present', () => {
    render(<App />);
    // Check if landing page content is rendered (multiple logo/brand mentions exist)
    const elements = screen.getAllByText(/LivingLab/i);
    expect(elements.length).toBeGreaterThan(0);
    expect(elements[0]).toBeInTheDocument();
  });

  it('restores authentication state synchronously on page mount if valid session exists', () => {
    const validSession = {
      isAuthenticated: true,
      loginTime: Date.now(),
      username: 'admin@livinglab.com'
    };
    
    // Dynamically retrieve the secret to match App.jsx environment
    const secret = (import.meta && import.meta.env && import.meta.env.VITE_SESSION_SECRET);
    const dataStr = JSON.stringify(validSession);
    const signature = simpleChecksum(dataStr, secret);
    
    localStorage.setItem('livinglab_session', JSON.stringify({
      data: dataStr,
      sig: signature
    }));

    window.location.hash = '#/monitoring-page';

    render(<App />);

    // Dashboard has exact logout text "Log Out Portal" and "Administrator"
    expect(screen.getByText("Log Out Portal")).toBeInTheDocument();
    expect(screen.getByText("Administrator")).toBeInTheDocument();
  });

  it('redirects to home if hash is monitoring-page but no session exists', () => {
    window.location.hash = '#/monitoring-page';
    render(<App />);
    expect(window.location.hash).toBe('#/home');
  });
});
