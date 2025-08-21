import { describe, it, expect } from 'vitest';
import { formatAmount, formatCurrencyInput } from './CurrencyUtils';

describe('CurrencyUtils', () => {
  describe('formatAmount', () => {
    it('should format USD currency correctly', () => {
      expect(formatAmount(100.5, 'usd')).toBe('$100.50');
      expect(formatAmount(1000, 'USD')).toBe('$1,000.00');
      expect(formatAmount(0.99, 'usd')).toBe('$0.99');
    });

    it('should format CAD currency correctly', () => {
      expect(formatAmount(100.5, 'cad')).toBe('CA$100.50');
      expect(formatAmount(1000, 'CAD')).toBe('CA$1,000.00');
      expect(formatAmount(0.99, 'cad')).toBe('CA$0.99');
    });

    it('should format EUR currency correctly', () => {
      expect(formatAmount(100.5, 'eur')).toBe('€100.50');
      expect(formatAmount(1000, 'EUR')).toBe('€1,000.00');
      expect(formatAmount(0.99, 'eur')).toBe('€0.99');
    });

    it('should format GBP currency correctly', () => {
      expect(formatAmount(100.5, 'gbp')).toBe('£100.50');
      expect(formatAmount(1000, 'GBP')).toBe('£1,000.00');
      expect(formatAmount(0.99, 'gbp')).toBe('£0.99');
    });

    it('should handle case insensitive currency codes', () => {
      expect(formatAmount(100, 'usd')).toBe(formatAmount(100, 'USD'));
      expect(formatAmount(100, 'cad')).toBe(formatAmount(100, 'CAD'));
      expect(formatAmount(100, 'eur')).toBe(formatAmount(100, 'EUR'));
    });

    it('should format large amounts with proper thousands separators', () => {
      expect(formatAmount(1234567.89, 'usd')).toBe('$1,234,567.89');
      expect(formatAmount(1000000, 'cad')).toBe('CA$1,000,000.00');
      expect(formatAmount(999999.99, 'eur')).toBe('€999,999.99');
    });

    it('should always show two decimal places', () => {
      expect(formatAmount(100, 'usd')).toBe('$100.00');
      expect(formatAmount(100.1, 'usd')).toBe('$100.10');
      expect(formatAmount(100.12, 'usd')).toBe('$100.12');
    });

    it('should handle zero and negative amounts', () => {
      expect(formatAmount(0, 'usd')).toBe('$0.00');
      expect(formatAmount(-100.5, 'usd')).toBe('-$100.50');
      expect(formatAmount(-1000, 'cad')).toBe('-CA$1,000.00');
    });

    it('should handle very small amounts', () => {
      expect(formatAmount(0.01, 'usd')).toBe('$0.01');
      expect(formatAmount(0.05, 'cad')).toBe('CA$0.05');
      expect(formatAmount(0.001, 'eur')).toBe('€0.00'); // Should round to 2 decimals
    });

    it('should handle additional currency codes', () => {
      expect(formatAmount(100, 'jpy')).toBe('¥100.00'); // Japanese Yen (forced 2 decimals for consistency)
      expect(formatAmount(100.5, 'aud')).toBe('A$100.50'); // Australian Dollar
      expect(formatAmount(100.5, 'nzd')).toBe('NZ$100.50'); // New Zealand Dollar
    });

    it('should handle decimal precision correctly', () => {
      // Test rounding to 2 decimal places
      expect(formatAmount(100.126, 'usd')).toBe('$100.13');
      expect(formatAmount(100.124, 'usd')).toBe('$100.12');
      expect(formatAmount(100.999, 'cad')).toBe('CA$101.00');
    });

    it('should format common payment amounts correctly', () => {
      // Test typical payment scenarios
      expect(formatAmount(1510, 'usd')).toBe('$1,510.00');
      expect(formatAmount(15.1, 'usd')).toBe('$15.10');
      expect(formatAmount(1510, 'cad')).toBe('CA$1,510.00');
      expect(formatAmount(15.1, 'cad')).toBe('CA$15.10');
    });
  });

  describe('formatCurrencyInput', () => {
    it('should remove non-numeric characters except decimal point', () => {
      expect(formatCurrencyInput('$100.50')).toBe('100.50');
      expect(formatCurrencyInput('abc123def')).toBe('123');
      expect(formatCurrencyInput('1a2b3c.4d5e')).toBe('123.45');
      expect(formatCurrencyInput('!@#$%^&*()100.99')).toBe('100.99');
    });

    it('should handle multiple decimal points by keeping only the first', () => {
      expect(formatCurrencyInput('100.50.25')).toBe('100.50');
      expect(formatCurrencyInput('1.2.3.4')).toBe('1.2');
      expect(formatCurrencyInput('100..')).toBe('100.');
    });

    it('should limit to 2 decimal places', () => {
      expect(formatCurrencyInput('100.999')).toBe('100.99');
      expect(formatCurrencyInput('100.123456')).toBe('100.12');
      expect(formatCurrencyInput('50.5')).toBe('50.5');
      expect(formatCurrencyInput('50.55')).toBe('50.55');
    });

    it('should handle input without decimal points', () => {
      expect(formatCurrencyInput('100')).toBe('100');
      expect(formatCurrencyInput('abc100def')).toBe('100');
      expect(formatCurrencyInput('0')).toBe('0');
    });

    it('should handle empty and edge cases', () => {
      expect(formatCurrencyInput('')).toBe('');
      expect(formatCurrencyInput('.')).toBe('.');
      expect(formatCurrencyInput('.50')).toBe('.50');
      expect(formatCurrencyInput('abc')).toBe('');
      expect(formatCurrencyInput('!@#$%')).toBe('');
    });

    it('should handle common user input scenarios', () => {
      // User types "$100.50"
      expect(formatCurrencyInput('$100.50')).toBe('100.50');

      // User pastes "USD 150.75"
      expect(formatCurrencyInput('USD 150.75')).toBe('150.75');

      // User types with extra characters
      expect(formatCurrencyInput('$1,500.99')).toBe('1500.99');

      // User accidentally types letters
      expect(formatCurrencyInput('100abc.50def')).toBe('100.50');

      // User types too many decimal places
      expect(formatCurrencyInput('100.999999')).toBe('100.99');
    });

    it('should preserve single digits and decimal positioning', () => {
      expect(formatCurrencyInput('5')).toBe('5');
      expect(formatCurrencyInput('5.')).toBe('5.');
      expect(formatCurrencyInput('5.0')).toBe('5.0');
      expect(formatCurrencyInput('5.00')).toBe('5.00');
      expect(formatCurrencyInput('0.50')).toBe('0.50');
      expect(formatCurrencyInput('0.05')).toBe('0.05');
    });
  });
});
