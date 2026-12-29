import express, { type Request, type Response } from 'express';
import {
  INVOICE_STATUSES,
  type ApiErrorBody,
  type InvoiceListQuery,
  type InvoiceSortField,
  type InvoiceStatus,
  type Payment,
} from '@demo/shared';
import { queryInvoices, toInvoiceDetail, deriveStatus } from './invoiceQueries';
import { createSeedInvoices, PAYMENT_METHODS } from './seed';

const PORT = 4000;
const MIN_LATENCY_MS = 300;
const MAX_LATENCY_MS = 900;
/** Roughly one payment in ten is declined, so the error path can be seen in the UI. */
const PAYMENT_FAILURE_RATE = 0.1;
const MAX_PAGE_SIZE = 100;
const SORT_FIELDS: readonly InvoiceSortField[] = [
  'number',
  'customerName',
  'issueDate',
  'dueDate',
  'totalMinor',
];

// The "database". It lives in memory and is reset every time the server starts.
const invoices = createSeedInvoices(new Date());
let nextPaymentNumber = 1;

const app = express();
app.use(express.json());

// Simulated network latency for every request.
app.use((_request, _response, next) => {
  const delay = MIN_LATENCY_MS + Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS);
  setTimeout(next, delay);
});

function sendError(response: Response, status: number, code: string, message: string): void {
  const body: ApiErrorBody = { code, message };
  response.status(status).json(body);
}

function readPositiveInt(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function isInvoiceStatus(value: string): value is InvoiceStatus {
  return (INVOICE_STATUSES as readonly string[]).includes(value);
}

function isSortField(value: unknown): value is InvoiceSortField {
  return typeof value === 'string' && (SORT_FIELDS as readonly string[]).includes(value);
}

function readListQuery(request: Request): InvoiceListQuery {
  const { page, pageSize, sortBy, sortOrder, status, search } = request.query;
  return {
    page: readPositiveInt(page, 1),
    pageSize: Math.min(readPositiveInt(pageSize, 10), MAX_PAGE_SIZE),
    sortBy: isSortField(sortBy) ? sortBy : undefined,
    sortOrder: sortOrder === 'desc' ? 'desc' : 'asc',
    statuses: typeof status === 'string' ? status.split(',').filter(isInvoiceStatus) : [],
    search: typeof search === 'string' ? search : undefined,
  };
}

app.get('/api/invoices', (request, response) => {
  response.json(queryInvoices(invoices, readListQuery(request), new Date()));
});

app.get('/api/invoices/:invoiceId', (request, response) => {
  const record = invoices.find((invoice) => invoice.id === request.params.invoiceId);
  if (!record) {
    sendError(response, 404, 'INVOICE_NOT_FOUND', 'This invoice does not exist.');
    return;
  }
  response.json(toInvoiceDetail(record, new Date()));
});

app.get('/api/payment-methods', (_request, response) => {
  response.json(PAYMENT_METHODS);
});

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/** Reads one property of the request body without assuming the body has the right shape. */
function readField(body: unknown, field: string): unknown {
  if (typeof body !== 'object' || body === null) {
    return undefined;
  }
  return (body as Record<string, unknown>)[field];
}

app.post('/api/payments', (request, response) => {
  const invoiceIds = readField(request.body, 'invoiceIds');
  const methodId = readField(request.body, 'methodId');
  const reference = readField(request.body, 'reference');

  if (!isStringArray(invoiceIds) || invoiceIds.length === 0) {
    sendError(response, 400, 'VALIDATION_ERROR', 'Select at least one invoice.');
    return;
  }
  if (typeof reference !== 'string' || reference.trim().length === 0) {
    sendError(response, 400, 'VALIDATION_ERROR', 'A payment reference is required.');
    return;
  }

  const now = new Date();
  const uniqueIds = [...new Set(invoiceIds)];
  const records = invoices.filter((invoice) => uniqueIds.includes(invoice.id));
  if (records.length !== uniqueIds.length) {
    sendError(response, 400, 'VALIDATION_ERROR', 'One of the selected invoices does not exist.');
    return;
  }
  if (records.some((record) => deriveStatus(record, now) === 'paid')) {
    sendError(response, 409, 'ALREADY_PAID', 'One of the selected invoices is already paid.');
    return;
  }

  const currency = records[0]?.currency;
  if (!currency || records.some((record) => record.currency !== currency)) {
    sendError(response, 400, 'VALIDATION_ERROR', 'All invoices must be in the same currency.');
    return;
  }

  const method = PAYMENT_METHODS.find((candidate) => candidate.id === methodId);
  if (!method || !method.currencies.includes(currency)) {
    sendError(response, 400, 'VALIDATION_ERROR', 'This payment method cannot be used here.');
    return;
  }

  if (Math.random() < PAYMENT_FAILURE_RATE) {
    sendError(
      response,
      402,
      'PAYMENT_DECLINED',
      'The payment was declined by the payment provider. No money was taken.',
    );
    return;
  }

  const paymentId = `pay-${String(nextPaymentNumber).padStart(5, '0')}`;
  nextPaymentNumber += 1;
  let totalMinor = 0;

  for (const record of records) {
    const amountMinor = record.totalMinor - record.paidMinor;
    totalMinor += amountMinor;
    record.paidMinor = record.totalMinor;
    record.payments.push({
      paymentId,
      paidAt: now.toISOString(),
      amountMinor,
      methodLabel: method.label,
    });
  }

  const payment: Payment = {
    id: paymentId,
    createdAt: now.toISOString(),
    currency,
    totalMinor,
    methodId: method.id,
    methodLabel: method.label,
    reference: reference.trim(),
    invoiceIds: uniqueIds,
  };
  response.status(201).json(payment);
});

app.use('/api', (_request, response) => {
  sendError(response, 404, 'NOT_FOUND', 'Unknown API route.');
});

app.listen(PORT, () => {
  console.log(`Mock API listening on http://localhost:${PORT}`);
});
