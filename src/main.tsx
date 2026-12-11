import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected display error',
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetSaveAndReload = () => {
    try {
      window.localStorage.removeItem('arkana_shattered_realms_save_v1');
    } catch {
      // Ignore storage access errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-full w-full bg-sky-500 flex items-center justify-center p-5 text-slate-900">
          <div className="w-full max-w-sm rounded-3xl bg-white border-[3px] border-slate-900 p-6 shadow-2xl text-center space-y-4">
            <h1 className="font-display font-bold text-2xl text-slate-900">
              ARKANA Recovery
            </h1>
            <p className="text-sm font-semibold text-slate-600">
              Something interrupted the game screen. Tap below to reload cleanly.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="btn-game-gold w-full py-3 rounded-2xl font-display font-bold text-base text-slate-950 cursor-pointer"
              >
                Reload Game
              </button>
              <button
                type="button"
                onClick={this.handleResetSaveAndReload}
                className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 font-bold text-xs text-slate-700 cursor-pointer"
              >
                Reset Local Save & Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  (window as unknown as { __ARKANA_MOUNTED__?: boolean }).__ARKANA_MOUNTED__ = true;
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    try {
      const key = 'arkana_preload_reloaded';
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, '1');
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });

  createRoot(rootEl).render(
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  );
}
