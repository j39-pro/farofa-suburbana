import React from 'react';
import { AlertTriangle, RotateCcw, ChevronLeft } from 'lucide-react';

interface ScreenErrorBoundaryProps {
  sectionName: string;
  children: React.ReactNode;
  onGoBack?: () => void;
}

interface ScreenErrorBoundaryState {
  hasError: boolean;
  errorDetail: string | null;
}

/**
 * Isolates runtime render errors inside the Lunch Wizard or Checkout screens
 * without clearing the customer's cart state (which lives in App.tsx & localStorage).
 */
export class ScreenErrorBoundary extends React.Component<
  ScreenErrorBoundaryProps,
  ScreenErrorBoundaryState
> {
  constructor(props: ScreenErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorDetail: null,
    };
  }

  static getDerivedStateFromError(error: Error): ScreenErrorBoundaryState {
    return {
      hasError: true,
      errorDetail: error?.message || 'Erro inesperado ao montar a tela.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error(`[ScreenErrorBoundary:${this.props.sectionName}]`, error);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, errorDetail: null });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="flex-1 flex items-center justify-center py-8 px-2 font-brand-sans"
      >
        <div className="w-full bg-[#FFFFFF] border border-[#2D1C15]/15 rounded-2xl p-6 text-center space-y-4 shadow-[0_12px_32px_rgba(45,28,21,0.08)]">
          <div className="w-12 h-12 rounded-xl bg-[#FFF3E0] border border-[#F0B41E] text-[#9A6700] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-[#2D1C15]">
              Esta tela precisou ser recarregada
            </h2>
            <p className="text-sm text-[#4F362B] leading-relaxed">
              Não se preocupe: <strong className="text-[#2D1C15]">seu carrinho e itens escolhidos continuam salvos</strong>. Toque abaixo para retomar {this.props.sectionName} de onde parou.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="btn-quiet-primary min-h-[48px] w-full flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tentar novamente sem perder meu pedido</span>
            </button>

            {this.props.onGoBack && (
              <button
                type="button"
                onClick={() => {
                  this.handleRetry();
                  this.props.onGoBack?.();
                }}
                className="min-h-[44px] w-full bg-transparent hover:text-[#3E482A] text-[#2D1C15] text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.2]" />
                <span>Voltar ao Cardápio</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
