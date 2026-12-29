import { getApiErrorMessage, getApiErrorStatus, toInvoiceListParams } from './api';

describe('toInvoiceListParams', () => {
  it('sends only paging when nothing else is set', () => {
    expect(toInvoiceListParams({ page: 2, pageSize: 10 })).toEqual({
      page: 2,
      pageSize: 10,
      sortBy: undefined,
      sortOrder: undefined,
      status: undefined,
      search: undefined,
    });
  });

  it('joins statuses and trims the search text', () => {
    const params = toInvoiceListParams({
      page: 1,
      pageSize: 10,
      sortBy: 'dueDate',
      sortOrder: 'desc',
      statuses: ['open', 'overdue'],
      search: '  kestrel ',
    });

    expect(params).toMatchObject({
      sortBy: 'dueDate',
      sortOrder: 'desc',
      status: 'open,overdue',
      search: 'kestrel',
    });
  });
});

describe('getApiErrorMessage', () => {
  it('uses the message sent by the API', () => {
    const error = { status: 402, data: { code: 'PAYMENT_DECLINED', message: 'Declined.' } };
    expect(getApiErrorMessage(error)).toBe('Declined.');
  });

  it('explains a network failure', () => {
    const error = { status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch' };
    expect(getApiErrorMessage(error)).toMatch(/could not reach the server/i);
  });

  it('falls back to a general message', () => {
    expect(getApiErrorMessage(undefined)).toMatch(/something went wrong/i);
  });
});

describe('getApiErrorStatus', () => {
  it('returns the HTTP status', () => {
    expect(getApiErrorStatus({ status: 404, data: {} })).toBe(404);
  });

  it('returns undefined when there is no HTTP status', () => {
    expect(getApiErrorStatus({ status: 'FETCH_ERROR', error: 'x' })).toBeUndefined();
    expect(getApiErrorStatus(null)).toBeUndefined();
  });
});
