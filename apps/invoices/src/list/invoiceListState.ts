import type { InvoiceSortField, InvoiceStatus, SortOrder } from '@demo/shared';

/** Everything the invoice list sends to the server: paging, sorting, filter and search. */
export interface InvoiceListState {
  page: number;
  pageSize: number;
  sortBy?: InvoiceSortField;
  sortOrder?: SortOrder;
  statuses: InvoiceStatus[];
  search: string;
}

/** What the table reports when the user changes page, page size or sorting. */
export interface TableChange {
  page: number;
  pageSize: number;
  sortBy?: InvoiceSortField;
  sortOrder?: SortOrder;
}

export type InvoiceListAction =
  | { type: 'searchChanged'; search: string }
  | { type: 'statusesChanged'; statuses: InvoiceStatus[] }
  | ({ type: 'tableChanged' } & TableChange);

export const initialInvoiceListState: InvoiceListState = {
  page: 1,
  pageSize: 10,
  sortBy: 'dueDate',
  sortOrder: 'asc',
  statuses: [],
  search: '',
};

/**
 * A plain reducer used with useReducer. This state belongs to one screen only,
 * so it does not need to be in the Redux store.
 */
export function invoiceListReducer(
  state: InvoiceListState,
  action: InvoiceListAction,
): InvoiceListState {
  switch (action.type) {
    case 'searchChanged':
      // A new search gives a different result set, so page 3 may no longer exist.
      return { ...state, search: action.search, page: 1 };

    case 'statusesChanged':
      return { ...state, statuses: action.statuses, page: 1 };

    case 'tableChanged': {
      const sortingChanged = action.sortBy !== state.sortBy || action.sortOrder !== state.sortOrder;
      const pageSizeChanged = action.pageSize !== state.pageSize;
      return {
        ...state,
        page: sortingChanged || pageSizeChanged ? 1 : action.page,
        pageSize: action.pageSize,
        sortBy: action.sortBy,
        sortOrder: action.sortOrder,
      };
    }
  }
}
