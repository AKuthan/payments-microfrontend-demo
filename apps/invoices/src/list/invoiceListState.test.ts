import {
  initialInvoiceListState,
  invoiceListReducer,
  type InvoiceListState,
} from './invoiceListState';

const onPageThree: InvoiceListState = { ...initialInvoiceListState, page: 3 };

describe('invoiceListReducer', () => {
  it('stores the search text and goes back to the first page', () => {
    const state = invoiceListReducer(onPageThree, { type: 'searchChanged', search: 'oakmill' });
    expect(state.search).toBe('oakmill');
    expect(state.page).toBe(1);
  });

  it('stores the status filter and goes back to the first page', () => {
    const state = invoiceListReducer(onPageThree, {
      type: 'statusesChanged',
      statuses: ['overdue', 'open'],
    });
    expect(state.statuses).toEqual(['overdue', 'open']);
    expect(state.page).toBe(1);
  });

  it('changes the page when only the page changed', () => {
    const state = invoiceListReducer(initialInvoiceListState, {
      type: 'tableChanged',
      page: 2,
      pageSize: 10,
      sortBy: 'dueDate',
      sortOrder: 'asc',
    });
    expect(state.page).toBe(2);
  });

  it('goes back to the first page when the sorting changes', () => {
    const state = invoiceListReducer(onPageThree, {
      type: 'tableChanged',
      page: 3,
      pageSize: 10,
      sortBy: 'totalMinor',
      sortOrder: 'desc',
    });
    expect(state).toMatchObject({ page: 1, sortBy: 'totalMinor', sortOrder: 'desc' });
  });

  it('goes back to the first page when the page size changes', () => {
    const state = invoiceListReducer(onPageThree, {
      type: 'tableChanged',
      page: 3,
      pageSize: 20,
      sortBy: 'dueDate',
      sortOrder: 'asc',
    });
    expect(state).toMatchObject({ page: 1, pageSize: 20 });
  });

  it('clears the sorting when the table reports none', () => {
    const state = invoiceListReducer(initialInvoiceListState, {
      type: 'tableChanged',
      page: 1,
      pageSize: 10,
    });
    expect(state.sortBy).toBeUndefined();
    expect(state.sortOrder).toBeUndefined();
  });

  it('does not change the state it was given', () => {
    const before = { ...onPageThree };
    invoiceListReducer(onPageThree, { type: 'searchChanged', search: 'x' });
    expect(onPageThree).toEqual(before);
  });
});
