// TypeScript cannot see the remotes: they are downloaded at run time.
// These declarations describe what each remote exposes. They are the contract between the
// shell and the remotes, and must match the `exposes` section of each remote's webpack config.

declare module 'invoices/InvoicesApp' {
  import type { ComponentType } from 'react';

  const InvoicesApp: ComponentType;
  export default InvoicesApp;
}

declare module 'payments/PaymentsApp' {
  import type { ComponentType } from 'react';

  const PaymentsApp: ComponentType;
  export default PaymentsApp;
}
