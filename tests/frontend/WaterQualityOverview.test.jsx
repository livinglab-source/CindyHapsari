import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import WaterQualityOverview from '../../src/components/WaterQualityOverview';

describe('WaterQualityOverview Component', () => {
  beforeEach(() => {
    localStorage.clear();
    // Spy on global fetch to simulate offline backend API
    vi.spyOn(global, 'fetch').mockImplementation(() => Promise.reject(new Error("API offline")));
  });

  it('renders loading state initially', () => {
    render(<WaterQualityOverview language="id" />);
    expect(screen.getByText(/Menganalisis indeks kualitas air kolam/i)).toBeInTheDocument();
  });

  it('calculates and renders 100% WQI for ideal conditions from local storage fallback', async () => {
    // Ideal values: Suhu 28°C, pH 7.2, TDS 350
    const mockData = [
      { time: '2026-06-05 12:00:00', suhu: 28.0, ph: 7.2, tds: 350 }
    ];
    localStorage.setItem('livinglab_parsed_data', JSON.stringify(mockData));

    render(<WaterQualityOverview language="id" />);

    // Wait for loading to finish and check if 100% WQI is displayed for real-time
    await waitFor(() => {
      expect(screen.queryByText(/Menganalisis indeks kualitas air kolam/i)).not.toBeInTheDocument();
    });

    // WQI calculations: Suhu 28 (ideal, score 100), pH 7.2 (ideal, score 100), TDS 350 (ideal, score 100) -> AWQI = 100%
    const percentageElements = screen.getAllByText('100%');
    expect(percentageElements.length).toBeGreaterThan(0);

    // Status "Sangat Baik" should be visible
    expect(screen.getAllByText(/sangat baik/i).length).toBeGreaterThan(0);
    
    // Ideal advisory message should be rendered
    expect(screen.getByText(/Semua parameter kualitas air kolam berada dalam batas ideal/i)).toBeInTheDocument();
  });

  it('displays warning alerts when parameters are out of ideal bounds', async () => {
    // Non-ideal values:
    // Suhu: 30.5°C (warning tinggi) -> should trigger warning
    // pH: 5.8 (kritis asam) -> should trigger critical alert
    // TDS: 150 ppm (warning rendah) -> should trigger warning
    const mockData = [
      { time: '2026-06-05 12:00:00', suhu: 30.5, ph: 5.8, tds: 150 }
    ];
    localStorage.setItem('livinglab_parsed_data', JSON.stringify(mockData));

    render(<WaterQualityOverview language="id" />);

    await waitFor(() => {
      expect(screen.queryByText(/Menganalisis indeks kualitas air kolam/i)).not.toBeInTheDocument();
    });

    // Check for critical pH alert text (Indonesian)
    expect(screen.getAllByText(/Air kolam terlalu asam/i).length).toBeGreaterThan(0);
    
    // Check for warning Suhu alert text
    expect(screen.getAllByText(/Suhu air agak hangat/i).length).toBeGreaterThan(0);

    // Check for warning TDS alert text
    expect(screen.getAllByText(/Mineral air kolam agak kurang/i).length).toBeGreaterThan(0);
  });

  it('supports English translation correctly', async () => {
    const mockData = [
      { time: '2026-06-05 12:00:00', suhu: 28.0, ph: 7.2, tds: 350 }
    ];
    localStorage.setItem('livinglab_parsed_data', JSON.stringify(mockData));

    render(<WaterQualityOverview language="en" />);

    // Wait until the loader has cleared from the document
    await waitFor(() => {
      expect(screen.queryByText(/Analyzing/i)).not.toBeInTheDocument();
    });

    // In English mode, look for English labels
    expect(screen.getByText('Current Water Quality Index')).toBeInTheDocument();
    expect(screen.getByText('Predicted Water Quality Index')).toBeInTheDocument();
    expect(screen.getAllByText(/excellent/i).length).toBeGreaterThan(0);
  });

  it('handles absolute default mock values when local storage is empty and API is offline', async () => {
    localStorage.clear();

    render(<WaterQualityOverview language="id" />);

    // Wait until loader clears
    await waitFor(() => {
      expect(screen.queryByText(/Menganalisis/i)).not.toBeInTheDocument();
    });

    // Check that we still render some default water WQI percentage (e.g., 90% or 100%) and do not crash
    expect(screen.getAllByText(/%/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Pembaruan Terakhir/i)).toBeInTheDocument();
  });

  it('toggles forecast days and updates headers and recommendations accordingly', async () => {
    // Non-ideal values to trigger alert on H+1 (e.g. suhu 31.5°C)
    // H+1: suhu 31.5°C (kritis tinggi)
    // H+2: suhu 28.0°C (ideal)
    // H+3: suhu 28.0°C (ideal)
    const mockData = [
      { time: '2026-06-05 12:00:00', suhu: 28.0, ph: 7.2, tds: 350 }
    ];
    localStorage.setItem('livinglab_parsed_data', JSON.stringify(mockData));

    render(<WaterQualityOverview language="id" />);

    await waitFor(() => {
      expect(screen.queryByText(/Menganalisis/i)).not.toBeInTheDocument();
    });

    // Click H+1 button in range selector
    const h1Btn = screen.getByRole('button', { name: 'H+1' });
    expect(h1Btn).toBeInTheDocument();
    
    // Trigger click on H+1
    h1Btn.click();

    // Wait for the forecast mitigation title to update to reflect "(Mitigasi Hari H+1)"
    await waitFor(() => {
      expect(screen.getByText(/\(Mitigasi Hari H\+1\)/i)).toBeInTheDocument();
    });
  });
});
