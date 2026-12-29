import { Route, Routes } from 'react-router';
import { InvoiceDetailPage } from './detail/InvoiceDetailPage';
import { InvoiceListPage } from './list/InvoiceListPage';

/**
 * The module this remote exposes to the shell.
 * The shell mounts it at /invoices/*. The paths below are relative to that.
 */
export default function InvoicesApp() {
  return (
    <Routes>
      <Route index element={<InvoiceListPage />} />
      <Route path=":invoiceId" element={<InvoiceDetailPage />} />
    </Routes>
  );
}
