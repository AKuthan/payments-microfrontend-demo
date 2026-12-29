import { lazy } from 'react';
import { render, screen } from '@testing-library/react';
import { RemoteModule } from './RemoteModule';

function BrokenRemote(): never {
  throw new Error('remote failed');
}

describe('RemoteModule', () => {
  it('renders the remote when it loads', async () => {
    const WorkingRemote = lazy(() => Promise.resolve({ default: () => <p>Invoice list</p> }));

    render(
      <RemoteModule name="Invoices">
        <WorkingRemote />
      </RemoteModule>,
    );

    expect(await screen.findByText('Invoice list')).toBeInTheDocument();
  });

  it('shows a fallback instead of crashing when the remote throws', () => {
    // React logs caught errors to the console. Silence that for this test.
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <RemoteModule name="Payments">
        <BrokenRemote />
      </RemoteModule>,
    );

    expect(screen.getByText('Payments is unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument();
    consoleError.mockRestore();
  });

  it('shows the fallback when the remote cannot be downloaded', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const MissingRemote = lazy<() => null>(() =>
      Promise.reject(new Error('Loading script failed')),
    );

    render(
      <RemoteModule name="Invoices">
        <MissingRemote />
      </RemoteModule>,
    );

    expect(await screen.findByText('Invoices is unavailable')).toBeInTheDocument();
    consoleError.mockRestore();
  });
});
