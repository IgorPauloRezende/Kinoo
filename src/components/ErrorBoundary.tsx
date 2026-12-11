import {Component, type ErrorInfo, type ReactNode} from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-black px-6 text-white">
          <div className="max-w-md rounded-3xl border border-[#7c1216]/75 bg-[#080202] p-8 text-center shadow-[0_24px_80px_rgba(229,9,20,0.2)]">
            <h1 className="font-display text-xl font-bold text-white">
              Algo deu errado por aqui
            </h1>
            <p className="mt-2 text-sm text-white/70">
              Recarregue a página para tentar novamente.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center justify-center rounded-full bg-[#E50914] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#f6121d] cursor-pointer"
            >
              Recarregar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
