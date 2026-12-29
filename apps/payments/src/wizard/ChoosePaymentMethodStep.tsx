import { Alert, Button, Empty, Flex, Form, Input, Radio, Skeleton, Typography } from 'antd';
import type { Currency, PaymentMethod } from '@demo/shared';
import { REFERENCE_MAX_LENGTH, type PaymentDetailsErrors } from './validation';

export interface ChoosePaymentMethodStepProps {
  methods: PaymentMethod[];
  loading: boolean;
  /** Set when the payment methods could not be loaded */
  loadErrorMessage?: string;
  onRetry: () => void;
  /** Currency of the selected invoices. Methods that cannot pay in it are disabled. */
  currency?: Currency;
  methodId: string | null;
  reference: string;
  /** Messages to show. Pass an empty object to show none. */
  errors: PaymentDetailsErrors;
  onMethodChange: (methodId: string) => void;
  onReferenceChange: (reference: string) => void;
}

/** Step 2: choose how to pay and enter the reference that appears on the bank statement. */
export function ChoosePaymentMethodStep({
  methods,
  loading,
  loadErrorMessage,
  onRetry,
  currency,
  methodId,
  reference,
  errors,
  onMethodChange,
  onReferenceChange,
}: ChoosePaymentMethodStepProps) {
  if (loading) {
    return <Skeleton active paragraph={{ rows: 4 }} />;
  }

  if (loadErrorMessage) {
    return (
      <Alert
        type="error"
        showIcon
        title="The payment methods could not be loaded"
        description={loadErrorMessage}
        action={<Button onClick={onRetry}>Try again</Button>}
      />
    );
  }

  if (methods.length === 0) {
    return <Empty description="No payment methods are available." />;
  }

  return (
    // The inputs are controlled: their values come from props and every change is reported
    // to the parent. Validation is done by the functions in validation.ts, not by the Form.
    <Form layout="vertical" component="div" style={{ maxWidth: 560 }}>
      <Form.Item
        label="Payment method"
        required
        validateStatus={errors.methodId ? 'error' : undefined}
        help={errors.methodId}
      >
        <Radio.Group
          value={methodId}
          onChange={(event) => onMethodChange(String(event.target.value))}
        >
          <Flex vertical gap="small">
            {methods.map((method) => {
              const supportsCurrency = !currency || method.currencies.includes(currency);
              return (
                <Radio key={method.id} value={method.id} disabled={!supportsCurrency}>
                  {method.label}
                  <br />
                  <Typography.Text type="secondary">
                    {supportsCurrency
                      ? method.description
                      : `Not available for ${currency} payments.`}
                  </Typography.Text>
                </Radio>
              );
            })}
          </Flex>
        </Radio.Group>
      </Form.Item>

      <Form.Item
        label="Payment reference"
        htmlFor="payment-reference"
        required
        validateStatus={errors.reference ? 'error' : undefined}
        help={errors.reference}
        extra="Shown on the bank statement. 3 to 35 characters."
      >
        <Input
          id="payment-reference"
          value={reference}
          maxLength={REFERENCE_MAX_LENGTH + 5}
          onChange={(event) => onReferenceChange(event.target.value)}
        />
      </Form.Item>
    </Form>
  );
}
