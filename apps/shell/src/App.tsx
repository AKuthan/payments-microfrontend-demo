import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { RemoteModule } from './components/RemoteModule';
import { RequireAuth } from './components/RequireAuth';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';

// The remotes are not part of the shell bundle. Each import() below downloads the remote's
// code from its own server the first time its route is opened.
const InvoicesApp = lazy(() => import('invoices/InvoicesApp'));
const PaymentsApp = lazy(() => import('payments/PaymentsApp'));

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/invoices" replace />} />
          {/* The trailing * hands the rest of the URL to the remote, which has its own routes.
              The key gives each remote its own error boundary instance, so an error in one
              remote does not stay on screen after navigating to the other. */}
          <Route
            path="/invoices/*"
            element={
              <RemoteModule key="invoices" name="Invoices">
                <InvoicesApp />
              </RemoteModule>
            }
          />
          <Route
            path="/payments/*"
            element={
              <RemoteModule key="payments" name="Payments">
                <PaymentsApp />
              </RemoteModule>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
