import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home, ShieldAlert, FileText } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary capturou um erro não tratado:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  private handleSoftReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-xl w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-green-600 px-6 py-5 text-white flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">Ops! Ocorreu uma inconsistência</h2>
                <p className="text-xs text-blue-100">O sistema UbjFarma interceptou a falha com segurança</p>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Erro em Tempo de Execução:</span>
                </div>
                <p className="font-mono text-[11px] text-rose-800 break-words">
                  {this.state.error?.message || 'Erro inesperado no ciclo de renderização do componente.'}
                </p>
              </div>

              <p className="text-slate-600 leading-relaxed">
                Suas operações farmacêuticas e dados do caixa estão preservados no armazenamento seguro. Você pode tentar recarregar a visualização ou retornar ao painel principal sem perder as informações já gravadas.
              </p>

              {this.state.errorInfo && (
                <details className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 text-[10px]">
                  <summary className="cursor-pointer font-medium text-slate-700 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    Detalhes técnicos da pilha de erros (Stack Trace)
                  </summary>
                  <pre className="mt-2 overflow-x-auto p-2 bg-slate-900 text-slate-100 rounded-md font-mono max-h-40">
                    {this.state.errorInfo.componentStack}
                  </pre>
                </details>
              )}

              {/* Action buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={this.handleSoftReset}
                  className="w-full sm:w-auto px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl font-medium transition-colors flex items-center justify-center gap-1.5"
                >
                  <Home className="w-3.5 h-3.5" />
                  Tentar Continuar
                </button>
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700 text-white rounded-xl font-bold shadow-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Recarregar Sistema
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
