export const CURRENCIES = ['TRY', 'EUR', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const INVOICE_STATUSES = ['open', 'partially_paid', 'paid', 'overdue'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

/**
 * An invoice as it appears in lists.
 * All amounts are integers in minor units (kuruş, cents). 1,250.50 TRY is stored as 125050.
 */
export interface Invoice {
  id: string;
  number: string;
  customerName: string;
  /** ISO date, e.g. "2026-03-31" */
  issueDate: string;
  /** ISO date, e.g. "2026-04-30" */
  dueDate: string;
  currency: Currency;
  totalMinor: number;
  paidMinor: number;
  status: InvoiceStatus;
}

export interface InvoiceLine {
  description: string;
  quantity: number;
  unitPriceMinor: number;
}

export interface InvoicePayment {
  paymentId: string;
  /** ISO date-time */
  paidAt: string;
  amountMinor: number;
  methodLabel: string;
}

export interface InvoiceDetail extends Invoice {
  lines: InvoiceLine[];
  payments: InvoicePayment[];
}

export type InvoiceSortField = 'number' | 'customerName' | 'issueDate' | 'dueDate' | 'totalMinor';
export type SortOrder = 'asc' | 'desc';

export interface InvoiceListQuery {
  /** 1-based page number */
  page: number;
  pageSize: number;
  sortBy?: InvoiceSortField;
  sortOrder?: SortOrder;
  /** Empty or missing means "all statuses" */
  statuses?: InvoiceStatus[];
  search?: string;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PaymentMethod {
  id: string;
  label: string;
  description: string;
  /** Currencies this method can pay in */
  currencies: Currency[];
}

export interface PaymentRequest {
  invoiceIds: string[];
  methodId: string;
  reference: string;
}

export interface Payment {
  id: string;
  /** ISO date-time */
  createdAt: string;
  currency: Currency;
  totalMinor: number;
  methodId: string;
  methodLabel: string;
  reference: string;
  invoiceIds: string[];
}

/** Body of every non-2xx response from the API */
export interface ApiErrorBody {
  code: string;
  message: string;
}
