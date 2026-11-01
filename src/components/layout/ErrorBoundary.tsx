import { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { AlertOctagon, RotateCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught exception:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.href = '/empresa/dashboard';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF9F9] flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-[#EBDCDC] shadow-elevated">
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <AlertOctagon className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-[#4F000B] mb-2">
              Algo no salió como esperábamos
            </h2>
            <p className="text-xs text-gray-600 mb-6 leading-relaxed">
              Ocurrió un error inesperado en la interfaz. Puedes reiniciar el estado para continuar navegando.
            </p>
            {this.state.error && (
              <pre className="text-[11px] bg-gray-50 p-3 rounded-xl border border-gray-200 text-left overflow-x-auto text-red-700 mb-6 font-mono">
                {this.state.error.message}
              </pre>
            )}
            <Button
              variant="primary"
              onClick={this.handleReset}
              icon={<RotateCcw className="w-4 h-4" />}
              className="w-full"
            >
              Volver al Panel Principal
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
