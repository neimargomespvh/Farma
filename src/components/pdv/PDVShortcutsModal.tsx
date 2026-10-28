import React, { useEffect } from 'react';
import { Keyboard, X, Sparkles, CheckCircle2 } from 'lucide-react';

interface PDVShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShortcutTrigger?: (key: string) => void;
}

export const SHORTCUTS_LIST = [
  { key: 'F1', description: 'Ajuda e Guia de Atalhos Rápidos', action: 'help' },
  { key: 'F2', description: 'Finalizar Venda & Emitir NFC-e', action: 'finish' },
  { key: 'F3', description: 'Focar Busca Rápida de Medicamentos (Autocompletar)', action: 'search' },
  { key: 'F4', description: 'Focar Leitor de Código de Barras (EAN)', action: 'barcode' },
  { key: 'F5', description: 'Busca Inteligente de Medicamentos & Catálogo Geral', action: 'intelligent_search' },
  { key: 'F6', description: 'Autorização de Supervisão (Supervisor Override)', action: 'supervisor' },
  { key: 'F7', description: 'Movimentação de Caixa (Sangria / Suprimento)', action: 'cashier_move' },
  { key: 'F8', description: 'Limpar Carrinho Atual', action: 'clear_cart' },
  { key: 'F9', description: 'Consultar Estoque em Outras Filiais', action: 'multibranch' },
  { key: 'F11', description: 'Alternar Modo Kiosk Tela Cheia', action: 'kiosk' },
  { key: 'ESC', description: 'Fechar Modais e Janelas Ativas', action: 'close' }
];

export const PDVShortcutsModal: React.FC<PDVShortcutsModalProps> = ({
  isOpen,
  onClose,
  onShortcutTrigger
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen && e.key === 'F1') {
        e.preventDefault();
        onShortcutTrigger?.('help');
        return;
      }

      if (isOpen && e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onShortcutTrigger]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-teal-400" />
            <div>
              <h3 className="text-sm font-bold">Atalhos de Teclado do PDV</h3>
              <p className="text-[11px] text-slate-400">Operação ultrarrápida para caixas e balcão</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[60vh] overflow-y-auto space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SHORTCUTS_LIST.map(item => (
              <div 
                key={item.key}
                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-teal-300 transition-all shadow-2xs"
              >
                <div className="pr-2">
                  <span className="text-xs font-semibold text-slate-900 block">{item.description}</span>
                  <span className="text-[10px] text-slate-500">Ação: {item.action}</span>
                </div>
                <kbd className="px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-mono font-bold text-slate-800 shadow-xs min-w-[36px] text-center">
                  {item.key}
                </kbd>
              </div>
            ))}
          </div>

          <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-start gap-2 mt-4">
            <Sparkles className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <p>
              <strong>Dica de Produtividade:</strong> O PDV detecta leitores de código de barras USB/HID automaticamente sem necessidade de clicar no campo de busca!
            </p>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors"
          >
            Entendido (ESC)
          </button>
        </div>
      </div>
    </div>
  );
};
