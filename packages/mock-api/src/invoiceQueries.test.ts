import { deriveStatus, queryInvoices } from './invoiceQueries';
import { createSeedInvoices, type InvoiceRecord } from './seed';

const TODAY = new Date('2026-06-15T10:00:00.000Z');

function record(overrides: Partial<InvoiceRecord>): InvoiceRecord {
  return {
    id: 'inv-1',
    number: 'INV-2026-0001',
    customerName: 'Kestrel Lane Trading',
    issueDate: '2026-06-01',
    dueDate: '2026-07-01',
    currency: 'EUR',
    totalMinor: 10000,
    paidMinor: 0,
    lines: [],
    payments: [],
    ...overrides,
  };
}

describe('deriveStatus', () => {
  it('is open when nothing is paid and the due date has not passed', () => {
    expect(deriveStatus(record({}), TODAY)).toBe('open');
  });

  it('is partially paid when some of the total is paid', () => {
    expect(deriveStatus(record({ paidMinor: 4000 }), TODAY)).toBe('partially_paid');
  });

  it('is paid when the whole total is paid, even after the due date', () => {
    expect(deriveStatus(record({ paidMinor: 10000, dueDate: '2026-06-01' }), TODAY)).toBe('paid');
  });

  it('is overdue after the due date, also when partially paid', () => {
    expect(deriveStatus(record({ dueDate: '2026-06-14' }), TODAY)).toBe('overdue');
    expect(deriveStatus(record({ dueDate: '2026-06-14', paidMinor: 4000 }), TODAY)).toBe('overdue');
  });

  it('is not overdue on the due date itself', () => {
    expect(deriveStatus(record({ dueDate: '2026-06-15' }), TODAY)).toBe('open');
  });
});

describe('queryInvoices', () => {
  const records = [
    record({ id: 'a', number: 'INV-1', customerName: 'Oakmill Catering', totalMinor: 300 }),
    record({ id: 'b', number: 'INV-2', customerName: 'Bluefinch Supplies', totalMinor: 100 }),
    record({
      id: 'c',
      number: 'INV-3',
      customerName: 'Copperfield Tools',
      totalMinor: 200,
      paidMinor: 200,
    }),
  ];

  it('pages the result and reports the total', () => {
    const result = queryInvoices(records, { page: 2, pageSize: 2 }, TODAY);
    expect(result.total).toBe(3);
    expect(result.items.map((invoice) => invoice.id)).toEqual(['c']);
  });

  it('sorts by the requested field and direction', () => {
    const result = queryInvoices(
      records,
      { page: 1, pageSize: 10, sortBy: 'totalMinor', sortOrder: 'desc' },
      TODAY,
    );
    expect(result.items.map((invoice) => invoice.id)).toEqual(['a', 'c', 'b']);
  });

  it('filters by status', () => {
    const result = queryInvoices(records, { page: 1, pageSize: 10, statuses: ['paid'] }, TODAY);
    expect(result.items.map((invoice) => invoice.id)).toEqual(['c']);
  });

  it('searches in the invoice number and the customer name', () => {
    const byName = queryInvoices(records, { page: 1, pageSize: 10, search: 'bluefinch' }, TODAY);
    const byNumber = queryInvoices(records, { page: 1, pageSize: 10, search: 'inv-3' }, TODAY);
    expect(byName.items.map((invoice) => invoice.id)).toEqual(['b']);
    expect(byNumber.items.map((invoice) => invoice.id)).toEqual(['c']);
  });
});

describe('createSeedInvoices', () => {
  it('creates the same data on every call', () => {
    expect(createSeedInvoices(TODAY)).toEqual(createSeedInvoices(TODAY));
  });

  it('covers every invoice status', () => {
    const statuses = new Set(
      createSeedInvoices(TODAY).map((invoice) => deriveStatus(invoice, TODAY)),
    );
    expect([...statuses].sort()).toEqual(['open', 'overdue', 'paid', 'partially_paid']);
  });
});
