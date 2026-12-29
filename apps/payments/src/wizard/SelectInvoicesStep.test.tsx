import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SelectInvoicesStep, type SelectInvoicesStepProps } from './SelectInvoicesStep';
import { buildInvoice } from './testData';

const first = buildInvoice({ id: 'inv-1', number: 'INV-1', totalMinor: 100000, paidMinor: 25000 });
const second = buildInvoice({ id: 'inv-2', number: 'INV-2', totalMinor: 5050 });
const inEuro = buildInvoice({ id: 'inv-3', number: 'INV-3', currency: 'EUR', totalMinor: 900 });

function renderStep(overrides: Partial<SelectInvoicesStepProps> = {}) {
  const props: SelectInvoicesStepProps = {
    invoices: [first, second, inEuro],
    total: 3,
    page: 1,
    pageSize: 8,
    loading: false,
    onRetry: jest.fn(),
    selectedInvoices: [],
    validationError: null,
    onSelectionChange: jest.fn(),
    onPageChange: jest.fn(),
    ...overrides,
  };
  render(<SelectInvoicesStep {...props} />);
  return props;
}

describe('SelectInvoicesStep', () => {
  it('lists the invoices with their outstanding amount', () => {
    renderStep();

    const row = screen.getByRole('row', { name: /INV-1/ });
    expect(within(row).getByText('₺750.00')).toBeInTheDocument();
    expect(screen.getByText('No invoices selected')).toBeInTheDocument();
  });

  it('reports the new selection when a row is ticked', async () => {
    const user = userEvent.setup();
    const props = renderStep({ selectedInvoices: [first] });

    const row = screen.getByRole('row', { name: /INV-2/ });
    await user.click(within(row).getByRole('checkbox'));

    expect(props.onSelectionChange).toHaveBeenCalledWith(['inv-1', 'inv-2']);
  });

  it('shows the number of selected invoices and their total', () => {
    renderStep({ selectedInvoices: [first, second] });

    expect(screen.getByText('2 invoices selected, total ₺800.50')).toBeInTheDocument();
  });

  it('shows no total when the selected invoices have different currencies', () => {
    renderStep({ selectedInvoices: [first, inEuro] });

    expect(screen.getByText('2 invoices selected')).toBeInTheDocument();
  });

  it('shows the validation error', () => {
    renderStep({ validationError: 'Select at least one invoice.' });

    expect(screen.getByRole('alert')).toHaveTextContent('Select at least one invoice.');
  });

  it('shows a message when no invoices are waiting for payment', () => {
    renderStep({ invoices: [], total: 0 });

    expect(screen.getByText('There are no invoices waiting for payment.')).toBeInTheDocument();
  });

  it('shows the load error with a retry button instead of the table', async () => {
    const user = userEvent.setup();
    const props = renderStep({ loadErrorMessage: 'Could not reach the server.' });

    expect(screen.getByText('Could not reach the server.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });
});
