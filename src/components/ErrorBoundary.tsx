import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

const ComponentClass = React.Component as any;

export class ErrorBoundary extends ComponentClass {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught React Error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 bg-red-500/10 text-red-400 border border-red-500/30 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-red-500/10">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white">Ett återhämtningsbart fel uppstod</h2>
              <p className="text-sm text-slate-400">
                Ett oväntat vy-fel inträffade vid rendering av gränssnittet. Applikationen har skyddats från att krascha helt.
              </p>
              {this.state.error?.message && (
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-xs text-red-300 text-left overflow-x-auto mt-3">
                  {this.state.error.message}
                </div>
              )}
            </div>

            <button
              onClick={this.handleReset}
              className="w-full py-3 px-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition flex items-center justify-center space-x-2 shadow-lg shadow-cyan-600/20"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Återställ och Ladda Om Sidan</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
