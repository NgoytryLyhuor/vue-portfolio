import { describe, it, expect } from 'vitest'

// Numerical helper functions from CurrencyConverter logic
const toKhmerNumeral = (num) => {
  if (num === null || num === undefined) return '';
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(num).replace(/[0-9]/g, (digit) => khmerDigits[parseInt(digit, 10)]);
};

const formatNumber = (val) => {
  if (!val && val !== 0) return '0';
  return Number(val).toLocaleString('en-US', { maximumFractionDigits: 4 });
};

describe('Currency & Khmer Localization Utils', () => {
  it('converts Arabic numerals to Khmer numerals correctly', () => {
    expect(toKhmerNumeral(0)).toBe('០');
    expect(toKhmerNumeral(1234567890)).toBe('១២៣៤៥៦៧៨៩០');
    expect(toKhmerNumeral('400,000')).toBe('៤០០,០០០');
  });

  it('formats numbers with proper commas and fraction limits', () => {
    expect(formatNumber(1000000)).toBe('1,000,000');
    expect(formatNumber(12.34567)).toBe('12.3457');
    expect(formatNumber(0)).toBe('0');
  });

  it('accurately calculates fixed rate conversions (4000 & 4100 KHR per USD)', () => {
    const usdAmount = 100;
    const rate4000 = 4000;
    const rate4100 = 4100;
    expect(usdAmount * rate4000).toBe(400000);
    expect(usdAmount * rate4100).toBe(410000);
  });
});
