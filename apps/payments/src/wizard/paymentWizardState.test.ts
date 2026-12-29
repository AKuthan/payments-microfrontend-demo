import {
  initialPaymentWizardState,
  paymentWizardReducer,
  STEP_PAYMENT_METHOD,
  STEP_REVIEW,
  STEP_SELECT_INVOICES,
  type PaymentWizardState,
} from './paymentWizardState';
import { buildInvoice } from './testData';

const first = buildInvoice({ id: 'inv-1' });
const second = buildInvoice({ id: 'inv-2' });
const third = buildInvoice({ id: 'inv-3' });

describe('paymentWizardReducer', () => {
  describe('selectionChanged', () => {
    it('selects invoices from the visible page', () => {
      const state = paymentWizardReducer(initialPaymentWizardState, {
        type: 'selectionChanged',
        selectedIds: ['inv-1', 'inv-2'],
        visibleInvoices: [first, second, third],
      });
      expect(state.selectedInvoices).toEqual([first, second]);
    });

    it('keeps invoices that were selected on another page', () => {
      const withFirst: PaymentWizardState = {
        ...initialPaymentWizardState,
        selectedInvoices: [first],
      };
      const state = paymentWizardReducer(withFirst, {
        type: 'selectionChanged',
        selectedIds: ['inv-1', 'inv-3'],
        visibleInvoices: [third],
      });
      expect(state.selectedInvoices).toEqual([first, third]);
    });

    it('removes an invoice that was unticked', () => {
      const withBoth: PaymentWizardState = {
        ...initialPaymentWizardState,
        selectedInvoices: [first, second],
      };
      const state = paymentWizardReducer(withBoth, {
        type: 'selectionChanged',
        selectedIds: ['inv-2'],
        visibleInvoices: [first, second],
      });
      expect(state.selectedInvoices).toEqual([second]);
    });
  });

  describe('invoicePreselected', () => {
    it('adds the invoice to the selection', () => {
      const state = paymentWizardReducer(initialPaymentWizardState, {
        type: 'invoicePreselected',
        invoice: first,
      });
      expect(state.selectedInvoices).toEqual([first]);
    });

    it('does not add the same invoice twice', () => {
      const withFirst: PaymentWizardState = {
        ...initialPaymentWizardState,
        selectedInvoices: [first],
      };
      const state = paymentWizardReducer(withFirst, { type: 'invoicePreselected', invoice: first });
      expect(state).toBe(withFirst);
    });

    it('ignores an invoice with nothing left to pay', () => {
      const paid = buildInvoice({ totalMinor: 500, paidMinor: 500, status: 'paid' });
      const state = paymentWizardReducer(initialPaymentWizardState, {
        type: 'invoicePreselected',
        invoice: paid,
      });
      expect(state.selectedInvoices).toEqual([]);
    });
  });

  it('stores the payment method and the reference', () => {
    let state = paymentWizardReducer(initialPaymentWizardState, {
      type: 'methodChanged',
      methodId: 'bank-transfer',
    });
    state = paymentWizardReducer(state, { type: 'referenceChanged', reference: 'MARCH-01' });
    expect(state).toMatchObject({ methodId: 'bank-transfer', reference: 'MARCH-01' });
  });

  describe('nextRequested', () => {
    it('moves to the next step when the current step is valid', () => {
      const state = paymentWizardReducer(initialPaymentWizardState, {
        type: 'nextRequested',
        isStepValid: true,
      });
      expect(state.step).toBe(STEP_PAYMENT_METHOD);
      expect(state.showErrors).toBe(false);
    });

    it('stays on the step and shows the errors when it is not valid', () => {
      const state = paymentWizardReducer(initialPaymentWizardState, {
        type: 'nextRequested',
        isStepValid: false,
      });
      expect(state.step).toBe(STEP_SELECT_INVOICES);
      expect(state.showErrors).toBe(true);
    });

    it('hides the errors again after a successful move', () => {
      const withErrors: PaymentWizardState = { ...initialPaymentWizardState, showErrors: true };
      const state = paymentWizardReducer(withErrors, { type: 'nextRequested', isStepValid: true });
      expect(state.showErrors).toBe(false);
    });

    it('does not go past the review step', () => {
      const onReview: PaymentWizardState = { ...initialPaymentWizardState, step: STEP_REVIEW };
      const state = paymentWizardReducer(onReview, { type: 'nextRequested', isStepValid: true });
      expect(state.step).toBe(STEP_REVIEW);
    });
  });

  describe('backRequested', () => {
    it('moves one step back and keeps what was entered', () => {
      const onReview: PaymentWizardState = {
        step: STEP_REVIEW,
        selectedInvoices: [first],
        methodId: 'bank-transfer',
        reference: 'MARCH-01',
        showErrors: false,
      };
      const state = paymentWizardReducer(onReview, { type: 'backRequested' });
      expect(state).toEqual({ ...onReview, step: STEP_PAYMENT_METHOD });
    });

    it('does not go before the first step', () => {
      const state = paymentWizardReducer(initialPaymentWizardState, { type: 'backRequested' });
      expect(state.step).toBe(STEP_SELECT_INVOICES);
    });
  });

  it('reset returns to the initial state', () => {
    const filled: PaymentWizardState = {
      step: STEP_REVIEW,
      selectedInvoices: [first],
      methodId: 'bank-transfer',
      reference: 'MARCH-01',
      showErrors: true,
    };
    expect(paymentWizardReducer(filled, { type: 'reset' })).toEqual(initialPaymentWizardState);
  });
});
