import { describe, it, expect } from 'vitest';
import {
  detectSheetDateFormat,
  parseDateSafe,
  downsampleData,
  downsampleTo15Min
} from '../../src/components/RealTimeTelemetry';

describe('RealTimeTelemetry Utilities', () => {
  describe('detectSheetDateFormat', () => {
    it('detects DD-MM-YYYY when day is greater than 12', () => {
      const dates = ['15-05-2026 12:00', '16-05-2026 13:00'];
      expect(detectSheetDateFormat(dates)).toBe('DD-MM-YYYY');
    });

    it('detects MM-DD-YYYY when month is greater than 12', () => {
      const dates = ['05-15-2026 12:00', '05-16-2026 13:00'];
      expect(detectSheetDateFormat(dates)).toBe('MM-DD-YYYY');
    });

    it('defaults to DD-MM-YYYY', () => {
      expect(detectSheetDateFormat([])).toBe('DD-MM-YYYY');
    });
  });

  describe('parseDateSafe', () => {
    it('parses YYYY-MM-DD format correctly', () => {
      const date = parseDateSafe('2026-05-29 14:30');
      expect(date).toBeInstanceOf(Date);
      expect(date.getFullYear()).toBe(2026);
      expect(date.getMonth()).toBe(4); // May is index 4
      expect(date.getDate()).toBe(29);
      expect(date.getHours()).toBe(14);
      expect(date.getMinutes()).toBe(30);
    });

    it('parses DD-MM-YYYY format correctly when detectedFormat matches', () => {
      const date = parseDateSafe('29-05-2026 14:30', 'DD-MM-YYYY');
      expect(date).toBeInstanceOf(Date);
      expect(date.getFullYear()).toBe(2026);
      expect(date.getMonth()).toBe(4);
      expect(date.getDate()).toBe(29);
    });

    it('returns null for invalid dates', () => {
      expect(parseDateSafe('not-a-date')).toBeNull();
      expect(parseDateSafe('')).toBeNull();
    });
  });

  describe('downsampleData', () => {
    it('does not downsample if array length is less than maxPoints', () => {
      const data = [
        { time: '1', suhu: 25 },
        { time: '2', suhu: 26 }
      ];
      expect(downsampleData(data, 5)).toEqual(data);
    });

    it('downsamples data and always keeps the latest entry', () => {
      const data = Array.from({ length: 10 }, (_, i) => ({ time: String(i), suhu: 20 + i }));
      const result = downsampleData(data, 3);
      expect(result.length).toBeLessThanOrEqual(5);
      expect(result[result.length - 1].time).toBe('9'); // Latest entry preserved
    });
  });

  describe('downsampleTo15Min', () => {
    it('groups telemetry within the same 15-minute window and picks closest', () => {
      // Create 120 rows to trigger downsampling (> 100 rows requirement)
      const rows = Array.from({ length: 120 }, (_, i) => {
        const minute = i % 60;
        const hour = 12 + Math.floor(i / 60);
        const minuteStr = String(minute).padStart(2, '0');
        const hourStr = String(hour).padStart(2, '0');
        return {
          time: `29-05-2026 ${hourStr}:${minuteStr}`,
          suhu: 25 + i * 0.05,
          ph: 7.2,
          tds: 300
        };
      });

      const result = downsampleTo15Min(rows, 'DD-MM-YYYY');
      expect(result.length).toBeLessThan(40);
      expect(result.length).toBeGreaterThan(5);
    });
  });
});
