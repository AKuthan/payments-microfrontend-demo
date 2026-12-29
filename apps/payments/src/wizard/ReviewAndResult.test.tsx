import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import type { Payment } from '@demo/shared';
import { PaymentResult, type PaymentOutcome } from './PaymentResult';
import { ReviewStep } from './ReviewStep';
import { bankTransfer, buildInvoice } from './testData';

describe('ReviewStep', () => {
  it('shows the method, the reference, each invoice and the total', () => {
    const invoices = [
      buildInvoice({ id: 'inv-1', number: 'INV-1', totalMinor: 100000, paidMinor: 25000 }),
      buildInvoice({ id: 'inv-2', number: 'INV-2', totalMinor: 5050 }),
    ];

    render(
      <ReviewStep invoices={invoices} currency="TRY" method={bankTransfer} reference="MARCH-01" />,
    );

    expect(screen.getByText('Bank transfer')).toBeInTheDocument();
    expect(screen.getByText('MARCH-01')).toBeInTheDocument();
    expect(screen.getByText('₺800.50')).toBeInTheDocument();
    expect(
      within(screen.getByRole('row', { name: /INV-1/ })).getByText('₺750.00'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('row', { name: /INV-2/ })).getByText('₺50.50'),
    ).toBeInTheDocument();
  });
});

describe('PaymentResult', () => {
  const payment: Payment = {
    id: 'pay-00001',
    createdAt: '2026-03-10T09:00:00.000Z',
    currency: 'EUR',
    totalMinor: 123456,
    methodId: 'bank-transfer',
    methodLabel: 'Bank transfer',
    reference: 'MARCH-01',
    invoiceIds: ['inv-1', 'inv-2'],
  };

  function renderResult(outcome: PaymentOutcome) {
    const onRetry = jest.fn();
    const onStartAgain = jest.fn();
    render(
      <MemoryRouter>
        <PaymentResult outcome={outcome} onRetry={onRetry} onStartAgain={onStartAgain} />
      </MemoryRouter>,
    );
    return { onRetry, onStartAgain };
  }

  it('confirms a successful payment', async () => {
    const user = userEvent.setup();
    const { onStartAgain } = renderResult({ kind: 'success', payment });

    expect(screen.getByText('Payment completed')).toBeInTheDocument();
    expect(
      screen.getByText('€1,234.56 paid by bank transfer for 2 invoices. Payment ID: pay-00001.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to invoices' })).toHaveAttribute(
      'href',
      '/invoices',
    );

    await user.click(screen.getByRole('button', { name: 'Make another payment' }));
    expect(onStartAgain).toHaveBeenCalledTimes(1);
  });

  it('explains a failed payment and offers to try again', async () => {
    const user = userEvent.setup();
    const { onRetry } = renderResult({ kind: 'failure', message: 'The payment was declined.' });

    expect(screen.getByText('Payment failed')).toBeInTheDocument();
    expect(screen.getByText('The payment was declined.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
