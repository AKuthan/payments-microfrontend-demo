import { Button, Result } from 'antd';
import { Link } from 'react-router';
import { formatMoney, type Payment } from '@demo/shared';

export type PaymentOutcome =
  { kind: 'success'; payment: Payment } | { kind: 'failure'; message: string };

export interface PaymentResultProps {
  outcome: PaymentOutcome;
  /** Go back to the review step with the same invoices and method */
  onRetry: () => void;
  /** Clear the form and start a new payment */
  onStartAgain: () => void;
}

// An absolute link into the invoices remote. The URL is the only coupling between the remotes.
const backToInvoices = (
  <Link key="invoices" to="/invoices">
    Back to invoices
  </Link>
);

/** The screen after the payment request: either a confirmation or the reason it failed. */
export function PaymentResult({ outcome, onRetry, onStartAgain }: PaymentResultProps) {
  if (outcome.kind === 'failure') {
    return (
      <Result
        status="error"
        title="Payment failed"
        subTitle={outcome.message}
        extra={[
          <Button key="retry" type="primary" onClick={onRetry}>
            Try again
          </Button>,
          backToInvoices,
        ]}
      />
    );
  }

  const { payment } = outcome;
  const invoiceCount = payment.invoiceIds.length;
  return (
    <Result
      status="success"
      title="Payment completed"
      subTitle={
        `${formatMoney(payment.totalMinor, payment.currency)} paid by ` +
        `${payment.methodLabel.toLowerCase()} for ${invoiceCount} ` +
        `${invoiceCount === 1 ? 'invoice' : 'invoices'}. Payment ID: ${payment.id}.`
      }
      extra={[
        <Button key="again" type="primary" onClick={onStartAgain}>
          Make another payment
        </Button>,
        backToInvoices,
      ]}
    />
  );
}
