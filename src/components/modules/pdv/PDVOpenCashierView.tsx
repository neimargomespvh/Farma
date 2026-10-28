import React, { useState } from 'react';
import { ShoppingCart, Banknote, ShieldAlert } from 'lucide-react';

interface PDVOpenCashierViewProps {
  onOpenCashier: (terminal: string, initialCash: number) => boolean;
  branchName: string;
}

export const PDVOpenCashierView: React.FC<PDVOpenCashierViewProps> = ({
  onOpenCashier,
  branchName
}) => {
  const [terminal, setTerminal] = useState('CX-01');
  const [initialCash, setInitialCash] = useState(150);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenCashier(terminal, Number(initialCash));
  };

  return (
    <div className="max-w-md mx-auto mt-12 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-center space-y-4">
      <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
        <ShoppingCart className="w-7 h-7" />
      </div>

      <div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">Frente de Caixa Fechado</h2>
        <p className="text-xs text-slate-500 mt-1">
          Abra o terminal de caixa para iniciar a operação na empresa <strong>{branchName}</strong>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 text-left pt-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Identificação do Terminal</label>
          <input
            type="text"
            required
            value={terminal}
            onChange={(e) => setTerminal(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Fundo de Troco Inicial (R$)</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">R$</span>
            <input
              type="number"
              step="10"
              min="0"
              required
              value={initialCash}
              onChange={(e) => setInitialCash(parseFloat(e.target.value) || 0)}
              className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 active:scale-98 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer mt-4"
        >
          <Banknote className="w-4 h-4" />
          <span>Confirmar e Abrir Frente de Caixa</span>
        </button>
      </form>
    </div>
  );
};
