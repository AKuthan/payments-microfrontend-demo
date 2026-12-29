import type {
  Invoice,
  InvoiceDetail,
  InvoiceListQuery,
  InvoiceSortField,
  InvoiceStatus,
  PagedResult,
} from '@demo/shared';
import type { InvoiceRecord } from './seed';

type InvoiceAmounts = Pick<InvoiceRecord, 'totalMinor' | 'paidMinor' | 'dueDate'>;

/**
 * Calculates the status of an invoice on a given day.
 * "Overdue" wins over "partially paid": a late invoice with a part payment is still late.
 */
export function deriveStatus(invoice: InvoiceAmounts, today: Date): InvoiceStatus {
  if (invoice.paidMinor >= invoice.totalMinor) {
    return 'paid';
  }
  const todayIso = today.toISOString().slice(0, 10);
  // ISO dates compare correctly as plain strings.
  if (invoice.dueDate < todayIso) {
    return 'overdue';
  }
  return invoice.paidMinor > 0 ? 'partially_paid' : 'open';
}

export function toInvoiceDetail(record: InvoiceRecord, today: Date): InvoiceDetail {
  return { ...record, status: deriveStatus(record, today) };
}

export function toInvoice(record: InvoiceRecord, today: Date): Invoice {
  return {
    id: record.id,
    number: record.number,
    customerName: record.customerName,
    issueDate: record.issueDate,
    dueDate: record.dueDate,
    currency: record.currency,
    totalMinor: record.totalMinor,
    paidMinor: record.paidMinor,
    status: deriveStatus(record, today),
  };
}

function compareBy(field: InvoiceSortField, a: Invoice, b: Invoice): number {
  if (field === 'totalMinor') {
    return a.totalMinor - b.totalMinor;
  }
  return a[field].localeCompare(b[field]);
}

/** Filters, sorts and pages the invoices the way a real list endpoint would. */
export function queryInvoices(
  records: readonly InvoiceRecord[],
  query: InvoiceListQuery,
  today: Date,
): PagedResult<Invoice> {
  let invoices = records.map((record) => toInvoice(record, today));

  const statuses = query.statuses ?? [];
  if (statuses.length > 0) {
    invoices = invoices.filter((invoice) => statuses.includes(invoice.status));
  }

  const search = query.search?.trim().toLowerCase();
  if (search) {
    invoices = invoices.filter(
      (invoice) =>
        invoice.number.toLowerCase().includes(search) ||
        invoice.customerName.toLowerCase().includes(search),
    );
  }

  const sortBy = query.sortBy ?? 'number';
  const direction = query.sortOrder === 'desc' ? -1 : 1;
  invoices.sort((a, b) => direction * compareBy(sortBy, a, b) || a.id.localeCompare(b.id));

  const start = (query.page - 1) * query.pageSize;
  return {
    items: invoices.slice(start, start + query.pageSize),
    total: invoices.length,
    page: query.page,
    pageSize: query.pageSize,
  };
}
