import { formatDate, formatMoney, outstandingMinor } from './format';

describe('formatMoney', () => {
  it('formats minor units with two decimals', () => {
    expect(formatMoney(125050, 'TRY')).toBe('₺1,250.50');
  });

  it('uses the symbol of each supported currency', () => {
    expect(formatMoney(1000, 'TRY')).toBe('₺10.00');
    expect(formatMoney(1000, 'EUR')).toBe('€10.00');
    expect(formatMoney(1000, 'USD')).toBe('$10.00');
  });

  it('pads the minor part with a leading zero', () => {
    expect(formatMoney(5, 'USD')).toBe('$0.05');
    expect(formatMoney(105, 'USD')).toBe('$1.05');
  });

  it('formats zero', () => {
    expect(formatMoney(0, 'EUR')).toBe('€0.00');
  });

  it('groups thousands', () => {
    expect(formatMoney(123456789, 'EUR')).toBe('€1,234,567.89');
  });

  it('puts the minus sign before the symbol', () => {
    expect(formatMoney(-2599, 'USD')).toBe('-$25.99');
  });

  it('rejects amounts that are not whole minor units', () => {
    expect(() => formatMoney(10.5, 'USD')).toThrow('integer');
  });
});

describe('outstandingMinor', () => {
  it('is the total minus what has been paid', () => {
    expect(outstandingMinor({ totalMinor: 10000, paidMinor: 2500 })).toBe(7500);
  });

  it('is never negative', () => {
    expect(outstandingMinor({ totalMinor: 10000, paidMinor: 12000 })).toBe(0);
  });
});

describe('formatDate', () => {
  it('formats an ISO date', () => {
    expect(formatDate('2026-03-05')).toBe('05 Mar 2026');
  });

  it('formats an ISO date-time using the UTC day', () => {
    expect(formatDate('2026-12-31T23:30:00.000Z')).toBe('31 Dec 2026');
  });

  it('returns a dash for an invalid date', () => {
    expect(formatDate('not a date')).toBe('—');
  });
});
