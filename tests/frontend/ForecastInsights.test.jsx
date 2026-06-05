import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import ForecastInsights from '../../src/components/ForecastInsights';

describe('ForecastInsights Component', () => {
  beforeEach(() => {
    localStorage.clear();
    // Prevent unhandled rejection warning from API fetch failures
    vi.spyOn(global, 'fetch').mockImplementation(() => Promise.reject(new Error("API offline")));
  });

  it('renders loading state initially', () => {
    render(<ForecastInsights language="id" activeTab="forecast" />);
    expect(screen.getByText(/Memuat data prediksi/i)).toBeInTheDocument();
  });

  it('renders graphs and insights when local telemetry data is loaded', async () => {
    const mockData = [
      { time: '29-05-2026 12:00', suhu: 28.5, ph: 7.5, tds: 350 },
      { time: '29-05-2026 13:00', suhu: 28.7, ph: 7.4, tds: 360 }
    ];
    localStorage.setItem('livinglab_parsed_data', JSON.stringify(mockData));

    render(<ForecastInsights language="id" activeTab="forecast" />);

    // Wait for the loader to clear and the explanation help button to appear
    const helpBtn = await screen.findByTitle('Penjelasan Data Grafik');
    expect(helpBtn).toBeInTheDocument();
    
    // Check for predictor titles in Indonesian
    expect(screen.getByText(/Visualisasi Model Prediktor/i)).toBeInTheDocument();
  });
});
