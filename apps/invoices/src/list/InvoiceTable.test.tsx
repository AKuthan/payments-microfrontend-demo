import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import type { Invoice } from '@demo/shared';
import { InvoiceTable, type InvoiceTableProps } from './InvoiceTable';

const invoices: Invoice[] = [
  {
    id: 'inv-0001',
    number: 'INV-2026-0001',
    customerName: 'Kestrel Lane Trading',
    issueDate: '2026-03-01',
    dueDate: '2026-03-31',
    currency: 'TRY',
    totalMinor: 125050,
    paidMinor: 25050,
    status: 'partially_paid',
  },
  {
    id: 'inv-0002',
    number: 'INV-2026-0002',
    customerName: 'Bluefinch Supplies',
    issueDate: '2026-02-10',
    dueDate: '2026-03-12',
    currency: 'EUR',
    totalMinor: 9900,
    paidMinor: 0,
    status: 'overdue',
  },
];

function renderTable(overrides: Partial<InvoiceTableProps> = {}) {
  const onChange = jest.fn();
  render(
    // The table renders links, and links need a router around them.
    <MemoryRouter>
      <InvoiceTable
        invoices={invoices}
        total={25}
        page={1}
        pageSize={10}
        sortBy="dueDate"
        sortOrder="asc"
        loading={false}
        onChange={onChange}
        {...overrides}
      />
    </MemoryRouter>,
  );
  return { onChange };
}

describe('InvoiceTable', () => {
  it('shows a row for each invoice with formatted values', () => {
    renderTable();

    const row = screen.getByRole('row', { name: /INV-2026-0001/ });
    expect(within(row).getByText('Kestrel Lane Trading')).toBeInTheDocument();
    expect(within(row).getByText('01 Mar 2026')).toBeInTheDocument();
    expect(within(row).getByText('31 Mar 2026')).toBeInTheDocument();
    expect(within(row).getByText('₺1,250.50')).toBeInTheDocument();
    expect(within(row).getByText('₺1,000.00')).toBeInTheDocument();
    expect(within(row).getByText('Partially paid')).toBeInTheDocument();
  });

  it('links each invoice number to its detail page', () => {
    renderTable();

    expect(screen.getByRole('link', { name: 'INV-2026-0002' })).toHaveAttribute(
      'href',
      '/inv-0002',
    );
  });

  it('shows the total number of invoices on the server', () => {
    renderTable();

    expect(screen.getByText('25 invoices')).toBeInTheDocument();
  });

  it('shows a message when there are no invoices', () => {
    renderTable({ invoices: [], total: 0 });

    expect(screen.getByText('No invoices match these filters.')).toBeInTheDocument();
  });

  it('asks for the next page when a page number is clicked', async () => {
    const user = userEvent.setup();
    const { onChange } = renderTable();

    await user.click(screen.getByRole('button', { name: 'Page 2' }));

    expect(onChange).toHaveBeenCalledWith({
      page: 2,
      pageSize: 10,
      sortBy: 'dueDate',
      sortOrder: 'asc',
    });
  });

  it('asks for a new sort order when a column header is clicked', async () => {
    const user = userEvent.setup();
    const { onChange } = renderTable();

    await user.click(screen.getByRole('columnheader', { name: /Total/ }));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ sortBy: 'totalMinor', sortOrder: 'asc' }),
    );
  });

  it('reverses the direction when the sorted column is clicked again', async () => {
    const user = userEvent.setup();
    const { onChange } = renderTable();

    await user.click(screen.getByRole('columnheader', { name: /Due/ }));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ sortBy: 'dueDate', sortOrder: 'desc' }),
    );
  });
});
