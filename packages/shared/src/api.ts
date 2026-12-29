import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  ApiErrorBody,
  Invoice,
  InvoiceDetail,
  InvoiceListQuery,
  PagedResult,
  Payment,
  PaymentMethod,
  PaymentRequest,
} from './types';

/**
 * The API client. There is one instance for the whole application.
 *
 * The shell adds `api.reducer` and `api.middleware` to its Redux store. The remotes only
 * import the generated hooks. Because every app talks to the same instance, a mutation made
 * in one remote can invalidate data that another remote is showing.
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Invoice'],
  endpoints: (build) => ({
    getInvoices: build.query<PagedResult<Invoice>, InvoiceListQuery>({
      query: (listQuery) => ({ url: 'invoices', params: toInvoiceListParams(listQuery) }),
      // Each list result is tagged with the invoices it contains plus a general LIST tag.
      providesTags: (result) => [
        { type: 'Invoice', id: 'LIST' },
        ...(result?.items ?? []).map((invoice) => ({ type: 'Invoice' as const, id: invoice.id })),
      ],
    }),

    getInvoice: build.query<InvoiceDetail, string>({
      query: (invoiceId) => `invoices/${encodeURIComponent(invoiceId)}`,
      providesTags: (_result, _error, invoiceId) => [{ type: 'Invoice', id: invoiceId }],
    }),

    getPaymentMethods: build.query<PaymentMethod[], void>({
      query: () => 'payment-methods',
    }),

    createPayment: build.mutation<Payment, PaymentRequest>({
      query: (body) => ({ url: 'payments', method: 'POST', body }),
      // A successful payment changes invoice statuses and amounts. Invalidating the tags makes
      // RTK Query refetch every invoice query that is on screen. A failed payment changes nothing.
      invalidatesTags: (result) =>
        result
          ? [
              { type: 'Invoice', id: 'LIST' },
              ...result.invoiceIds.map((id) => ({ type: 'Invoice' as const, id })),
            ]
          : [],
    }),
  }),
});

export const {
  useGetInvoicesQuery,
  useGetInvoiceQuery,
  useGetPaymentMethodsQuery,
  useCreatePaymentMutation,
} = api;

/** Converts the list query into URL parameters. Undefined values are left out by fetchBaseQuery. */
export function toInvoiceListParams(
  listQuery: InvoiceListQuery,
): Record<string, string | number | undefined> {
  const search = listQuery.search?.trim();
  return {
    page: listQuery.page,
    pageSize: listQuery.pageSize,
    sortBy: listQuery.sortBy,
    sortOrder: listQuery.sortBy ? (listQuery.sortOrder ?? 'asc') : undefined,
    status: listQuery.statuses?.length ? listQuery.statuses.join(',') : undefined,
    search: search ? search : undefined,
  };
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

/** Returns the HTTP status of an RTK Query error, or undefined for network and other errors. */
export function getApiErrorStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    return typeof error.status === 'number' ? error.status : undefined;
  }
  return undefined;
}

/** Turns any error returned by an RTK Query hook into a message that can be shown to the user. */
export function getApiErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    if ('data' in error && isApiErrorBody(error.data)) {
      return error.data.message;
    }
    if ('status' in error && error.status === 'FETCH_ERROR') {
      return 'Could not reach the server. Check that the mock API is running.';
    }
  }
  return 'Something went wrong. Please try again.';
}
