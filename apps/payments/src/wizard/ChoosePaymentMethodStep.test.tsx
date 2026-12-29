import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ChoosePaymentMethodStep,
  type ChoosePaymentMethodStepProps,
} from './ChoosePaymentMethodStep';
import { paymentMethods } from './testData';

function renderStep(overrides: Partial<ChoosePaymentMethodStepProps> = {}) {
  const props: ChoosePaymentMethodStepProps = {
    methods: paymentMethods,
    loading: false,
    onRetry: jest.fn(),
    currency: 'TRY',
    methodId: null,
    reference: '',
    errors: {},
    onMethodChange: jest.fn(),
    onReferenceChange: jest.fn(),
    ...overrides,
  };
  render(<ChoosePaymentMethodStep {...props} />);
  return props;
}

describe('ChoosePaymentMethodStep', () => {
  it('reports the chosen payment method', async () => {
    const user = userEvent.setup();
    const props = renderStep();

    await user.click(screen.getByRole('radio', { name: /Bank transfer/ }));

    expect(props.onMethodChange).toHaveBeenCalledWith('bank-transfer');
  });

  it('disables a method that cannot pay in the invoice currency', () => {
    renderStep({ currency: 'EUR' });

    expect(screen.getByRole('radio', { name: /Direct debit/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Bank transfer/ })).toBeEnabled();
    expect(screen.getByText('Not available for EUR payments.')).toBeInTheDocument();
  });

  it('reports what is typed in the reference field', async () => {
    const user = userEvent.setup();
    const props = renderStep();

    await user.type(screen.getByLabelText('Payment reference'), 'M');

    expect(props.onReferenceChange).toHaveBeenCalledWith('M');
  });

  it('shows the values it is given', () => {
    renderStep({ methodId: 'direct-debit', reference: 'MARCH-01' });

    expect(screen.getByRole('radio', { name: /Direct debit/ })).toBeChecked();
    expect(screen.getByLabelText('Payment reference')).toHaveValue('MARCH-01');
  });

  it('shows validation messages for both fields', () => {
    renderStep({
      errors: { methodId: 'Choose a payment method.', reference: 'Enter a payment reference.' },
    });

    expect(screen.getByText('Choose a payment method.')).toBeInTheDocument();
    expect(screen.getByText('Enter a payment reference.')).toBeInTheDocument();
  });

  it('shows a message when there are no payment methods', () => {
    renderStep({ methods: [] });

    expect(screen.getByText('No payment methods are available.')).toBeInTheDocument();
  });

  it('shows the load error with a retry button', async () => {
    const user = userEvent.setup();
    const props = renderStep({ methods: [], loadErrorMessage: 'Could not reach the server.' });

    expect(screen.getByText('Could not reach the server.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows no form while the methods are loading', () => {
    renderStep({ methods: [], loading: true });

    expect(screen.queryByLabelText('Payment reference')).not.toBeInTheDocument();
  });
});
