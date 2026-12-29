import type { Invoice, PaymentMethod } from '@demo/shared';

// Data used by the tests in this folder.

export function buildInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'inv-0001',
    number: 'INV-2026-0001',
    customerName: 'Kestrel Lane Trading',
    issueDate: '2026-03-01',
    dueDate: '2026-03-31',
    currency: 'TRY',
    totalMinor: 100000,
    paidMinor: 0,
    status: 'open',
    ...overrides,
  };
}

export const bankTransfer: PaymentMethod = {
  id: 'bank-transfer',
  label: 'Bank transfer',
  description: 'Paid from the company bank account.',
  currencies: ['TRY', 'EUR', 'USD'],
};

export const directDebit: PaymentMethod = {
  id: 'direct-debit',
  label: 'Direct debit',
  description: 'Collected from the domestic account.',
  currencies: ['TRY'],
};

export const paymentMethods: PaymentMethod[] = [bankTransfer, directDebit];
