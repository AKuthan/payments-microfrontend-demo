import { outstandingMinor, type Currency, type Invoice, type PaymentMethod } from '@demo/shared';

// Validation rules for the payment form, written as plain functions.
// They take values and return messages. They know nothing about React, so they are easy to test.

export const REFERENCE_MIN_LENGTH = 3;
export const REFERENCE_MAX_LENGTH = 35;
const REFERENCE_PATTERN = /^[A-Za-z0-9 /-]+$/;

/** The currency of the selection, or undefined when nothing is selected or currencies are mixed. */
export function selectionCurrency(invoices: readonly Invoice[]): Currency | undefined {
  const currencies = new Set(invoices.map((invoice) => invoice.currency));
  if (currencies.size !== 1) {
    return undefined;
  }
  return invoices[0]?.currency;
}

/** The amount the payment will take: the outstanding amount of every selected invoice. */
export function totalOutstandingMinor(invoices: readonly Invoice[]): number {
  return invoices.reduce((sum, invoice) => sum + outstandingMinor(invoice), 0);
}

/** Step 1. Returns an error message, or null when the selection can be paid. */
export function validateInvoiceSelection(invoices: readonly Invoice[]): string | null {
  if (invoices.length === 0) {
    return 'Select at least one invoice.';
  }
  const alreadyPaid = invoices.find((invoice) => outstandingMinor(invoice) === 0);
  if (alreadyPaid) {
    return `Invoice ${alreadyPaid.number} is already paid. Remove it from the selection.`;
  }
  if (selectionCurrency(invoices) === undefined) {
    return 'All selected invoices must be in the same currency. Pay each currency separately.';
  }
  return null;
}

export interface PaymentDetails {
  methodId: string | null;
  reference: string;
}

/** One optional message per field. An empty object means the details are valid. */
export interface PaymentDetailsErrors {
  methodId?: string;
  reference?: string;
}

function validateMethod(
  methodId: string | null,
  methods: readonly PaymentMethod[],
  currency: Currency | undefined,
): string | undefined {
  const method = methods.find((candidate) => candidate.id === methodId);
  if (!method) {
    return 'Choose a payment method.';
  }
  if (currency && !method.currencies.includes(currency)) {
    return `${method.label} is not available for ${currency} payments.`;
  }
  return undefined;
}

function validateReference(reference: string): string | undefined {
  const trimmed = reference.trim();
  if (trimmed.length === 0) {
    return 'Enter a payment reference.';
  }
  if (trimmed.length < REFERENCE_MIN_LENGTH || trimmed.length > REFERENCE_MAX_LENGTH) {
    return `The reference must be ${REFERENCE_MIN_LENGTH} to ${REFERENCE_MAX_LENGTH} characters long.`;
  }
  if (!REFERENCE_PATTERN.test(trimmed)) {
    return 'Use only letters, digits, spaces, hyphens and slashes.';
  }
  return undefined;
}

/** Step 2. Checks the payment method against the invoice currency, and the reference text. */
export function validatePaymentDetails(
  details: PaymentDetails,
  methods: readonly PaymentMethod[],
  currency: Currency | undefined,
): PaymentDetailsErrors {
  const errors: PaymentDetailsErrors = {};

  const methodError = validateMethod(details.methodId, methods, currency);
  if (methodError) {
    errors.methodId = methodError;
  }
  const referenceError = validateReference(details.reference);
  if (referenceError) {
    errors.reference = referenceError;
  }
  return errors;
}

export function hasErrors(errors: PaymentDetailsErrors): boolean {
  return Object.keys(errors).length > 0;
}
