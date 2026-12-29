import { outstandingMinor, type Invoice } from '@demo/shared';

export const STEP_SELECT_INVOICES = 0;
export const STEP_PAYMENT_METHOD = 1;
export const STEP_REVIEW = 2;
export type WizardStep = 0 | 1 | 2;

/** The form state of the "pay invoices" flow. It is kept while moving between the steps. */
export interface PaymentWizardState {
  step: WizardStep;
  /** Whole invoices, not only IDs: the selection can span several pages of the table. */
  selectedInvoices: Invoice[];
  methodId: string | null;
  reference: string;
  /** Validation messages stay hidden until the user tries to leave the current step. */
  showErrors: boolean;
}

export type PaymentWizardAction =
  /** The user ticked or unticked rows. `visibleInvoices` is the page the table shows now. */
  | { type: 'selectionChanged'; selectedIds: string[]; visibleInvoices: Invoice[] }
  /** The flow was opened from an invoice detail page with that invoice in the URL. */
  | { type: 'invoicePreselected'; invoice: Invoice }
  | { type: 'methodChanged'; methodId: string }
  | { type: 'referenceChanged'; reference: string }
  | { type: 'nextRequested'; isStepValid: boolean }
  | { type: 'backRequested' }
  | { type: 'reset' };

export const initialPaymentWizardState: PaymentWizardState = {
  step: STEP_SELECT_INVOICES,
  selectedInvoices: [],
  methodId: null,
  reference: '',
  showErrors: false,
};

function nextStep(step: WizardStep): WizardStep {
  return step === STEP_SELECT_INVOICES ? STEP_PAYMENT_METHOD : STEP_REVIEW;
}

function previousStep(step: WizardStep): WizardStep {
  return step === STEP_REVIEW ? STEP_PAYMENT_METHOD : STEP_SELECT_INVOICES;
}

/**
 * A plain reducer used with useReducer. This state belongs to one flow in one remote,
 * so it does not need to be in the shared Redux store.
 */
export function paymentWizardReducer(
  state: PaymentWizardState,
  action: PaymentWizardAction,
): PaymentWizardState {
  switch (action.type) {
    case 'selectionChanged': {
      // Invoices selected on another page are not in visibleInvoices, so look for each ID
      // in the visible page first and in the existing selection second.
      const known = [...action.visibleInvoices, ...state.selectedInvoices];
      const selectedInvoices: Invoice[] = [];
      for (const id of action.selectedIds) {
        const invoice = known.find((candidate) => candidate.id === id);
        if (invoice) {
          selectedInvoices.push(invoice);
        }
      }
      return { ...state, selectedInvoices };
    }

    case 'invoicePreselected': {
      const alreadySelected = state.selectedInvoices.some(
        (invoice) => invoice.id === action.invoice.id,
      );
      if (alreadySelected || outstandingMinor(action.invoice) === 0) {
        return state;
      }
      return { ...state, selectedInvoices: [...state.selectedInvoices, action.invoice] };
    }

    case 'methodChanged':
      return { ...state, methodId: action.methodId };

    case 'referenceChanged':
      return { ...state, reference: action.reference };

    case 'nextRequested':
      if (!action.isStepValid) {
        return { ...state, showErrors: true };
      }
      return { ...state, step: nextStep(state.step), showErrors: false };

    case 'backRequested':
      return { ...state, step: previousStep(state.step), showErrors: false };

    case 'reset':
      return initialPaymentWizardState;
  }
}
