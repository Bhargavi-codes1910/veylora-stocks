import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, isPermissionError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const isPermissionError =
      error.message.includes('Missing or insufficient permissions') ||
      error.message.includes('PERMISSION_DENIED');
    return { hasError: true, isPermissionError };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
            <h1 className="text-xl font-semibold text-slate-900">
              {this.state.isPermissionError
                ? 'Access Restricted'
                : 'Something went wrong'}
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {this.state.isPermissionError
                ? 'Your account does not have permission to perform that operation, or your email verification is still pending.'
                : 'An unexpected error occurred while rendering this view. No sensitive data was exposed.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="mt-6 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Return to Overview
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
