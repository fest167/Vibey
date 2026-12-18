import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="vibey-bg min-h-screen flex items-center justify-center p-6 text-center text-[#4b2e1b]">
          <div className="max-w-sm rounded-3xl bg-white/90 border border-[#efd7c0] p-6 shadow-md space-y-3">
            <h1 className="text-xl font-extrabold">Assalamu alaikum!</h1>
            <p className="text-sm font-semibold text-[#7a5035]">
              Vibey needed a quick nap. Tap below to refresh the page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#facc15] text-[#4b2e1b] text-sm font-extrabold cursor-pointer"
            >
              Reload Vibey
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
