import { Component, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { Button, Flex, Result, Spin } from 'antd';

interface RemoteModuleProps {
  /** Shown in the fallback, e.g. "Invoices" */
  name: string;
  children: ReactNode;
}

interface RemoteErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches errors from a remote: a failed download of its code, or an error while rendering.
 * Error boundaries are the one place where React still needs a class component,
 * because there is no hook version of getDerivedStateFromError.
 */
export class RemoteErrorBoundary extends Component<RemoteModuleProps, RemoteErrorBoundaryState> {
  state: RemoteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RemoteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // A production system would report this to an error tracking service.
    console.error(`The "${this.props.name}" module failed`, error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <Result
          status="warning"
          title={`${this.props.name} is unavailable`}
          subTitle="This part of the application could not be loaded. The rest of the application still works."
          extra={
            <Button type="primary" onClick={() => window.location.reload()}>
              Reload page
            </Button>
          }
        />
      );
    }
    return this.props.children;
  }
}

/** Wraps a lazily loaded remote: a spinner while it downloads, a fallback if it fails. */
export function RemoteModule({ name, children }: RemoteModuleProps) {
  return (
    <RemoteErrorBoundary name={name}>
      <Suspense
        fallback={
          <Flex justify="center" style={{ padding: 64 }}>
            <Spin size="large" aria-label={`Loading ${name}`} />
          </Flex>
        }
      >
        {children}
      </Suspense>
    </RemoteErrorBoundary>
  );
}
