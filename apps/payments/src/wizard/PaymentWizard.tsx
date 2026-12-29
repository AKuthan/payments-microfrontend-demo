import { useEffect, useReducer, useState } from 'react';
import { Button, Card, Flex, Steps } from 'antd';
import { useSearchParams } from 'react-router';
import {
  getApiErrorMessage,
  useCreatePaymentMutation,
  useGetInvoiceQuery,
  useGetInvoicesQuery,
  useGetPaymentMethodsQuery,
  type InvoiceStatus,
} from '@demo/shared';
import { ChoosePaymentMethodStep } from './ChoosePaymentMethodStep';
import { PaymentResult } from './PaymentResult';
import {
  initialPaymentWizardState,
  paymentWizardReducer,
  STEP_PAYMENT_METHOD,
  STEP_REVIEW,
  STEP_SELECT_INVOICES,
} from './paymentWizardState';
import { ReviewStep } from './ReviewStep';
import { SelectInvoicesStep } from './SelectInvoicesStep';
import {
  hasErrors,
  selectionCurrency,
  validateInvoiceSelection,
  validatePaymentDetails,
} from './validation';

const PAYABLE_STATUSES: InvoiceStatus[] = ['open', 'partially_paid', 'overdue'];
const PAGE_SIZE = 8;

const STEP_ITEMS = [
  { title: 'Select invoices' },
  { title: 'Payment method' },
  { title: 'Review and confirm' },
];

/**
 * The container of the payment flow. It owns the form state and the server calls, and passes
 * plain props to the step components, which only display things and report user actions.
 */
export function PaymentWizard() {
  const [state, dispatch] = useReducer(paymentWizardReducer, initialPaymentWizardState);
  const [page, setPage] = useState(1);

  const invoicesQuery = useGetInvoicesQuery({
    page,
    pageSize: PAGE_SIZE,
    sortBy: 'dueDate',
    sortOrder: 'asc',
    statuses: PAYABLE_STATUSES,
  });
  const methodsQuery = useGetPaymentMethodsQuery();
  const [createPayment, paymentRequest] = useCreatePaymentMutation();

  // "Pay this invoice" on the invoice detail page links to /payments?invoiceId=<id>.
  // The `skip` option stops the query from running when the URL has no invoice ID.
  const [searchParams] = useSearchParams();
  const preselectedId = searchParams.get('invoiceId');
  const { data: preselectedInvoice } = useGetInvoiceQuery(preselectedId ?? '', {
    skip: !preselectedId,
  });

  useEffect(() => {
    if (preselectedInvoice) {
      dispatch({ type: 'invoicePreselected', invoice: preselectedInvoice });
    }
  }, [preselectedInvoice]);

  const methods = methodsQuery.data ?? [];
  const currency = selectionCurrency(state.selectedInvoices);
  const selectedMethod = methods.find((method) => method.id === state.methodId);

  // Validation is calculated from the current state on every render. It is not stored.
  const selectionError = validateInvoiceSelection(state.selectedInvoices);
  const detailsErrors = validatePaymentDetails(state, methods, currency);

  function handleNext() {
    const isStepValid =
      state.step === STEP_SELECT_INVOICES ? selectionError === null : !hasErrors(detailsErrors);
    dispatch({ type: 'nextRequested', isStepValid });
  }

  function handleConfirm() {
    if (!state.methodId) {
      return;
    }
    // On success the mutation invalidates the "Invoice" cache tags (see packages/shared/src/api.ts).
    // RTK Query then refetches the invoice lists by itself. There is no refetch call here.
    void createPayment({
      invoiceIds: state.selectedInvoices.map((invoice) => invoice.id),
      methodId: state.methodId,
      reference: state.reference.trim(),
    });
  }

  function handleStartAgain() {
    paymentRequest.reset();
    dispatch({ type: 'reset' });
    setPage(1);
  }

  if (paymentRequest.isSuccess || paymentRequest.isError) {
    return (
      <Card>
        <PaymentResult
          outcome={
            paymentRequest.isSuccess
              ? { kind: 'success', payment: paymentRequest.data }
              : { kind: 'failure', message: getApiErrorMessage(paymentRequest.error) }
          }
          // Keeps the form state, so the user is back on the review step and can confirm again.
          onRetry={paymentRequest.reset}
          onStartAgain={handleStartAgain}
        />
      </Card>
    );
  }

  return (
    <Card>
      <Flex vertical gap="large">
        <Steps current={state.step} items={STEP_ITEMS} />

        {state.step === STEP_SELECT_INVOICES && (
          <SelectInvoicesStep
            invoices={invoicesQuery.data?.items ?? []}
            total={invoicesQuery.data?.total ?? 0}
            page={page}
            pageSize={PAGE_SIZE}
            loading={invoicesQuery.isFetching}
            loadErrorMessage={
              invoicesQuery.isError ? getApiErrorMessage(invoicesQuery.error) : undefined
            }
            onRetry={() => void invoicesQuery.refetch()}
            selectedInvoices={state.selectedInvoices}
            validationError={state.showErrors ? selectionError : null}
            onSelectionChange={(selectedIds) =>
              dispatch({
                type: 'selectionChanged',
                selectedIds,
                visibleInvoices: invoicesQuery.data?.items ?? [],
              })
            }
            onPageChange={setPage}
          />
        )}

        {state.step === STEP_PAYMENT_METHOD && (
          <ChoosePaymentMethodStep
            methods={methods}
            loading={methodsQuery.isLoading}
            loadErrorMessage={
              methodsQuery.isError ? getApiErrorMessage(methodsQuery.error) : undefined
            }
            onRetry={() => void methodsQuery.refetch()}
            currency={currency}
            methodId={state.methodId}
            reference={state.reference}
            errors={state.showErrors ? detailsErrors : {}}
            onMethodChange={(methodId) => dispatch({ type: 'methodChanged', methodId })}
            onReferenceChange={(reference) => dispatch({ type: 'referenceChanged', reference })}
          />
        )}

        {state.step === STEP_REVIEW && currency && selectedMethod && (
          <ReviewStep
            invoices={state.selectedInvoices}
            currency={currency}
            method={selectedMethod}
            reference={state.reference.trim()}
          />
        )}

        <Flex justify="space-between">
          <Button
            onClick={() => dispatch({ type: 'backRequested' })}
            disabled={state.step === STEP_SELECT_INVOICES || paymentRequest.isLoading}
          >
            Back
          </Button>
          {state.step === STEP_REVIEW ? (
            <Button type="primary" loading={paymentRequest.isLoading} onClick={handleConfirm}>
              Confirm payment
            </Button>
          ) : (
            <Button type="primary" onClick={handleNext}>
              Next
            </Button>
          )}
        </Flex>
      </Flex>
    </Card>
  );
}
