import React, { useState } from 'react';
import { X, Banknote, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cashierMovementSchema } from '../../../schemas/pharmacySchemas';

interface PDVCashierMovementModalProps {
  type: 'sangria' | 'suprimento' | null;
  onClose: () => void;
  onConfirm: (type: 'sangria' | 'suprimento', amount: number, reason: string) => boolean;
  showToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const PDVCashierMovementModal: React.FC<PDVCashierMovementModalProps> = ({
  type,
  onClose,
  onConfirm,
  showToast
}) => {
  const [amount, setAmount] = useState(50);
  const [reason, setReason] = useState('');

  if (!type) return null;

  const isSangria = type === 'sangria';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validation = cashierMovementSchema.safeParse({
      type,
      amount: Number(amount),
      reason: reason.trim()
    });

    if (!validation.success) {
      const err = validation.error.issues[0]?.message || 'Dados inválidos';
      showToast(err, 'error');
      return;
    }

    const success = onConfirm(type, Number(amount), reason.trim());
    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className={`px-6 py-4 text-white flex items-center justify-between ${
          isSangria ? 'bg-amber-600' : 'bg-emerald-600'
        }`}>
          <div className="flex items-center gap-2">
            {isSangria ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
            <div>
              <h3 className="text-sm font-bold tracking-tight">
                {isSangria ? 'Sangria de Caixa (Retirada)' : 'Suprimento de Caixa (Aporte)'}
              </h3>
              <p className="text-[10px] text-white/80">Movimentação física de numerário</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Valor da Operação (R$)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">R$</span>
              <input
                type="number"
                step="5"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                className="w-full text-sm pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Justificativa Obrigatória</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={isSangria ? 'Ex: Recolhimento para cofre / pagamento de despesa' : 'Ex: Reforço de moedas para troco'}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`px-4 py-2 text-xs font-bold text-white rounded-xl shadow-sm transition-all ${
                isSangria ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              Confirmar {isSangria ? 'Sangria' : 'Suprimento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
