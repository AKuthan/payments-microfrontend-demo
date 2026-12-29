import type { Currency, InvoiceDetail, InvoiceLine, PaymentMethod } from '@demo/shared';

/**
 * What the mock database stores for an invoice. The status is not stored: it depends on
 * today's date, so it is calculated when the invoice is read (see invoiceQueries.ts).
 */
export type InvoiceRecord = Omit<InvoiceDetail, 'status'>;

// All names below are invented for this demo.
const CUSTOMER_NAMES = [
  'Kestrel Lane Trading',
  'Bluefinch Supplies',
  'Harbour Nine Logistics',
  'Oakmill Catering',
  'Silverpine Textiles',
  'Marlow & Quince Hardware',
  'Tidewater Print Works',
  'Copperfield Tools',
  'Lanternhouse Media',
  'Ridgeback Freight',
  'Juniper Row Bakery',
  'Stonebridge Fittings',
];

const LINE_DESCRIPTIONS = [
  'Monthly platform subscription',
  'Card terminal rental',
  'Transaction processing fees',
  'On-site installation',
  'Support plan',
  'Reporting add-on',
  'Staff training session',
  'Chargeback handling',
];

const CURRENCIES: Currency[] = ['TRY', 'EUR', 'USD'];

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'bank-transfer',
    label: 'Bank transfer',
    description: 'Paid from the company bank account. Arrives the next business day.',
    currencies: ['TRY', 'EUR', 'USD'],
  },
  {
    id: 'corporate-card',
    label: 'Corporate card',
    description: 'Charged to the corporate card on file.',
    currencies: ['TRY', 'EUR', 'USD'],
  },
  {
    id: 'direct-debit',
    label: 'Direct debit',
    description: 'Collected from the domestic account. Available for TRY only.',
    currencies: ['TRY'],
  },
];

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const INVOICE_COUNT = 64;
const PAYMENT_TERM_DAYS = 30;

/**
 * A small deterministic random number generator (mulberry32).
 * The same seed gives the same invoices on every start, which keeps the demo predictable.
 */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function pick<T>(items: readonly T[], random: () => number): T {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) {
    throw new Error('Cannot pick from an empty list');
  }
  return item;
}

function randomInt(min: number, max: number, random: () => number): number {
  return min + Math.floor(random() * (max - min + 1));
}

/**
 * Creates the seeded invoices. Dates are relative to `today`, so there are always some
 * invoices that are overdue and some that are not due yet.
 */
export function createSeedInvoices(today: Date): InvoiceRecord[] {
  const random = createRandom(42);
  const todayMs = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const invoices: InvoiceRecord[] = [];

  for (let index = 1; index <= INVOICE_COUNT; index += 1) {
    const issueMs = todayMs - randomInt(0, 90, random) * DAY_IN_MS;
    const issueDate = new Date(issueMs);
    const dueDate = new Date(issueMs + PAYMENT_TERM_DAYS * DAY_IN_MS);

    const lines: InvoiceLine[] = [];
    const lineCount = randomInt(1, 4, random);
    for (let line = 0; line < lineCount; line += 1) {
      lines.push({
        description: pick(LINE_DESCRIPTIONS, random),
        quantity: randomInt(1, 12, random),
        unitPriceMinor: randomInt(50, 2500, random) * 100 + pick([0, 50, 90, 99], random),
      });
    }
    const totalMinor = lines.reduce((sum, line) => sum + line.quantity * line.unitPriceMinor, 0);

    // About a third are fully paid, a sixth partially paid, the rest unpaid.
    const paidRoll = random();
    let paidMinor = 0;
    if (paidRoll < 0.33) {
      paidMinor = totalMinor;
    } else if (paidRoll < 0.5) {
      paidMinor = Math.round(totalMinor * (0.25 + random() * 0.5));
    }

    const sequence = String(index).padStart(4, '0');
    const invoice: InvoiceRecord = {
      id: `inv-${sequence}`,
      number: `INV-${issueDate.getUTCFullYear()}-${sequence}`,
      customerName: pick(CUSTOMER_NAMES, random),
      issueDate: toIsoDate(issueDate),
      dueDate: toIsoDate(dueDate),
      currency: pick(CURRENCIES, random),
      totalMinor,
      paidMinor,
      lines,
      payments: [],
    };

    if (paidMinor > 0) {
      const paidAtMs = Math.min(issueMs + randomInt(1, 20, random) * DAY_IN_MS, todayMs);
      invoice.payments.push({
        paymentId: `pay-seed-${sequence}`,
        paidAt: new Date(paidAtMs).toISOString(),
        amountMinor: paidMinor,
        methodLabel: 'Bank transfer',
      });
    }

    invoices.push(invoice);
  }

  return invoices;
}
