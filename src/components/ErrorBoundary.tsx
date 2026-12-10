import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { NiaLogo } from './NiaLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  friendlyMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    friendlyMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message =
      'An unexpected error occurred while connecting to Nia account services.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('permission')) {
          message =
            'Your session does not have permission to access that account record. Please sign in again.';
        } else {
          message = parsed.error;
        }
      }
    } catch {
      if (error.message) {
        message = error.message;
      }
    }
    return {
      hasError: true,
      friendlyMessage: message,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Nia ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, friendlyMessage: '' });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          className="min-h-screen bg-[#F8F6F1] dark:bg-[#0B1220] text-[#15213B] dark:text-[#F4F2EC] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white dark:bg-[#131D31] border border-[#15213B]/15 dark:border-[#F4F2EC]/15 rounded-xl p-6 space-y-4 nia-surface">
            <NiaLogo
              variant="wordmark"
              className="h-6 w-auto text-[#15213B] dark:text-[#F4F2EC]"
            />
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h1 className="font-display text-lg font-bold text-[#15213B] dark:text-white">
                  Unable to complete request
                </h1>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                  {this.state.friendlyMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#15213B] dark:bg-[#0E7C74] text-white text-xs font-semibold hover:bg-[#1E2E52] dark:hover:bg-teal-600 transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reload Nia</span>
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
