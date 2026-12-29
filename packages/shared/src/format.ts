import type { Currency, Invoice, InvoiceStatus } from './types';

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  TRY: '₺',
  EUR: '€',
  USD: '$',
};

const groupThousands = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/**
 * Formats an amount in minor units for display, e.g. formatMoney(125050, 'TRY') -> "₺1,250.50".
 * Uses integer arithmetic only, so there are no floating point rounding surprises.
 * TRY, EUR and USD all have two minor digits.
 */
export function formatMoney(amountMinor: number, currency: Currency): string {
  if (!Number.isInteger(amountMinor)) {
    throw new Error(`Amount must be an integer number of minor units, got ${amountMinor}`);
  }
  const sign = amountMinor < 0 ? '-' : '';
  const absolute = Math.abs(amountMinor);
  const major = Math.trunc(absolute / 100);
  const minor = absolute % 100;
  const minorText = String(minor).padStart(2, '0');
  return `${sign}${CURRENCY_SYMBOLS[currency]}${groupThousands.format(major)}.${minorText}`;
}

/** The amount still to be paid on an invoice, in minor units. Never negative. */
export function outstandingMinor(invoice: Pick<Invoice, 'totalMinor' | 'paidMinor'>): number {
  return Math.max(invoice.totalMinor - invoice.paidMinor, 0);
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  // The API sends dates in UTC. Formatting in UTC keeps the day the same in every time zone.
  timeZone: 'UTC',
});

/** Formats an ISO date or date-time for display, e.g. "2026-03-05" -> "05 Mar 2026". */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return dateFormatter.format(date);
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  open: 'Open',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  overdue: 'Overdue',
};
