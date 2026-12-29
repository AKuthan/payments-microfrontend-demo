import { buildInvoice, paymentMethods } from './testData';
import {
  hasErrors,
  selectionCurrency,
  totalOutstandingMinor,
  validateInvoiceSelection,
  validatePaymentDetails,
} from './validation';

describe('validateInvoiceSelection', () => {
  it('requires at least one invoice', () => {
    expect(validateInvoiceSelection([])).toBe('Select at least one invoice.');
  });

  it('accepts invoices that share a currency', () => {
    const invoices = [buildInvoice({ id: 'a' }), buildInvoice({ id: 'b' })];
    expect(validateInvoiceSelection(invoices)).toBeNull();
  });

  it('rejects a mix of currencies', () => {
    const invoices = [
      buildInvoice({ id: 'a', currency: 'TRY' }),
      buildInvoice({ id: 'b', currency: 'EUR' }),
    ];
    expect(validateInvoiceSelection(invoices)).toMatch(/same currency/);
  });

  it('rejects an invoice that is already paid', () => {
    const paid = buildInvoice({ number: 'INV-9', totalMinor: 500, paidMinor: 500, status: 'paid' });
    expect(validateInvoiceSelection([paid])).toMatch(/INV-9 is already paid/);
  });
});

describe('validatePaymentDetails', () => {
  const valid = { methodId: 'bank-transfer', reference: 'MARCH-2026/01' };

  it('accepts a supported method and a well-formed reference', () => {
    expect(validatePaymentDetails(valid, paymentMethods, 'EUR')).toEqual({});
  });

  it('requires a payment method', () => {
    const errors = validatePaymentDetails({ ...valid, methodId: null }, paymentMethods, 'EUR');
    expect(errors.methodId).toBe('Choose a payment method.');
  });

  it('rejects a method that does not exist', () => {
    const errors = validatePaymentDetails({ ...valid, methodId: 'cash' }, paymentMethods, 'EUR');
    expect(errors.methodId).toBe('Choose a payment method.');
  });

  it('rejects a method that cannot pay in the invoice currency', () => {
    const details = { ...valid, methodId: 'direct-debit' };
    expect(validatePaymentDetails(details, paymentMethods, 'EUR').methodId).toBe(
      'Direct debit is not available for EUR payments.',
    );
    expect(validatePaymentDetails(details, paymentMethods, 'TRY').methodId).toBeUndefined();
  });

  it('requires a reference', () => {
    const errors = validatePaymentDetails({ ...valid, reference: '   ' }, paymentMethods, 'EUR');
    expect(errors.reference).toBe('Enter a payment reference.');
  });

  it('checks the length of the reference after trimming', () => {
    const tooShort = validatePaymentDetails({ ...valid, reference: ' ab ' }, paymentMethods, 'EUR');
    const tooLong = validatePaymentDetails(
      { ...valid, reference: 'A'.repeat(36) },
      paymentMethods,
      'EUR',
    );
    const longest = validatePaymentDetails(
      { ...valid, reference: 'A'.repeat(35) },
      paymentMethods,
      'EUR',
    );

    expect(tooShort.reference).toMatch(/3 to 35 characters/);
    expect(tooLong.reference).toMatch(/3 to 35 characters/);
    expect(longest.reference).toBeUndefined();
  });

  it('rejects characters a bank statement cannot show', () => {
    const errors = validatePaymentDetails(
      { ...valid, reference: 'März #1' },
      paymentMethods,
      'EUR',
    );
    expect(errors.reference).toMatch(/only letters, digits/);
  });

  it('reports both fields at once', () => {
    const errors = validatePaymentDetails({ methodId: null, reference: '' }, paymentMethods, 'EUR');
    expect(Object.keys(errors).sort()).toEqual(['methodId', 'reference']);
  });
});

describe('helpers', () => {
  it('hasErrors is false for an empty object and true otherwise', () => {
    expect(hasErrors({})).toBe(false);
    expect(hasErrors({ reference: 'Enter a payment reference.' })).toBe(true);
  });

  it('selectionCurrency is the shared currency, or undefined', () => {
    expect(selectionCurrency([])).toBeUndefined();
    expect(selectionCurrency([buildInvoice({ currency: 'USD' })])).toBe('USD');
    expect(
      selectionCurrency([buildInvoice({ currency: 'USD' }), buildInvoice({ currency: 'EUR' })]),
    ).toBeUndefined();
  });

  it('totalOutstandingMinor adds up what is still to be paid', () => {
    const invoices = [
      buildInvoice({ totalMinor: 10000, paidMinor: 2500 }),
      buildInvoice({ totalMinor: 999, paidMinor: 0 }),
    ];
    expect(totalOutstandingMinor(invoices)).toBe(8499);
  });
});
