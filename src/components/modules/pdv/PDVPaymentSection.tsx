import React from 'react';
import { PaymentMethod } from '../../../types/pharmacy';
import { Banknote, QrCode, CreditCard, ShieldAlert, Sparkles, CheckCircle2 } from 'lucide-react';

interface PDVPaymentSectionProps {
  subtotal: number;
  totalDiscount: number;
  total: number;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  cashReceived: number;
  setCashReceived: (val: number) => void;
  onFinishSale: () => void;
  disabled: boolean;
  onOpenControlledModal?: () => void;
  hasControlledInCart?: boolean;
}

export const PDVPaymentSection: React.FC<PDVPaymentSectionProps> = ({
  subtotal,
  totalDiscount,
  total,
  paymentMethod,
  setPaymentMethod,
  cashReceived,
  setCashReceived,
  onFinishSale,
  disabled,
  onOpenControlledModal,
  hasControlledInCart
}) => {
  const change = Math.max(0, +(cashReceived - total).toFixed(2));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
      {/* Resumo Financeiro */}
      <div className="space-y-1.5 pb-3 border-b border-slate-100">
        <div className="flex justify-between text-xs text-slate-500">
          <span>Subtotal dos Itens:</span>
          <span className="font-mono">R$ {subtotal.toFixed(2)}</span>
        </div>
        {totalDiscount > 0 && (
          <div className="flex justify-between text-xs font-semibold text-emerald-600">
            <span>Descontos Aplicados:</span>
            <span className="font-mono">- R$ {totalDiscount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Total a Pagar:</span>
          <span className="text-2xl font-black font-mono text-teal-900 tracking-tight">
            R$ {total.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Meios de Pagamento */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-700">Forma de Pagamento</label>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setPaymentMethod('dinheiro')}
            className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-bold transition-all cursor-pointer ${
              paymentMethod === 'dinheiro'
                ? 'bg-teal-50 border-teal-500 text-teal-900 shadow-xs ring-1 ring-teal-500/30'
                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <Banknote className="w-4 h-4 text-emerald-600" />
            <span>Dinheiro</span>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('pix')}
            className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-bold transition-all cursor-pointer ${
              paymentMethod === 'pix'
                ? 'bg-teal-50 border-teal-500 text-teal-900 shadow-xs ring-1 ring-teal-500/30'
                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <QrCode className="w-4 h-4 text-teal-600" />
            <span>PIX Dinâmico</span>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('cartao_credito')}
            className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-bold transition-all cursor-pointer ${
              paymentMethod === 'cartao_credito'
                ? 'bg-teal-50 border-teal-500 text-teal-900 shadow-xs ring-1 ring-teal-500/30'
                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <CreditCard className="w-4 h-4 text-blue-600" />
            <span>Crédito</span>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('cartao_debito')}
            className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-bold transition-all cursor-pointer ${
              paymentMethod === 'cartao_debito'
                ? 'bg-teal-50 border-teal-500 text-teal-900 shadow-xs ring-1 ring-teal-500/30'
                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <CreditCard className="w-4 h-4 text-indigo-600" />
            <span>Débito</span>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('convenio')}
            className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-bold transition-all cursor-pointer ${
              paymentMethod === 'convenio'
                ? 'bg-teal-50 border-teal-500 text-teal-900 shadow-xs ring-1 ring-teal-500/30'
                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Convênio</span>
          </button>

          <button
            type="button"
            onClick={() => setPaymentMethod('farmacia_popular')}
            className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-bold transition-all cursor-pointer ${
              paymentMethod === 'farmacia_popular'
                ? 'bg-teal-50 border-teal-500 text-teal-900 shadow-xs ring-1 ring-teal-500/30'
                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Farm. Popular</span>
          </button>
        </div>
      </div>

      {/* Troco em Dinheiro */}
      {paymentMethod === 'dinheiro' && (
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>Valor Recebido do Cliente:</span>
            <div className="relative w-32">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">R$</span>
              <input
                type="number"
                step="5"
                min={total}
                value={cashReceived || ''}
                onChange={(e) => setCashReceived(parseFloat(e.target.value) || 0)}
                placeholder={total.toFixed(2)}
                className="w-full pl-8 pr-2 py-1 text-xs border border-slate-300 rounded-lg bg-white font-mono font-bold text-right"
              />
            </div>
          </div>
          {cashReceived > total && (
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800 pt-1 border-t border-slate-200">
              <span>Troco Calculado:</span>
              <span className="text-sm font-mono text-emerald-700 font-black">
                R$ {change.toFixed(2)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Controlled Drug Prescription Alert */}
      {hasControlledInCart && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-amber-900 font-semibold">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Contém medicamento controlado (SNGPC Portaria 344)</span>
          </div>
          {onOpenControlledModal && (
            <button
              type="button"
              onClick={onOpenControlledModal}
              className="px-2.5 py-1 text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg cursor-pointer shrink-0"
            >
              Preencher Receita
            </button>
          )}
        </div>
      )}

      {/* Botão de Finalização */}
      <button
        type="button"
        disabled={disabled || total <= 0}
        onClick={onFinishSale}
        className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-black shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
      >
        <CheckCircle2 className="w-5 h-5" />
        <span>FINALIZAR VENDA & EMITIR NFC-E (F2)</span>
      </button>
    </div>
  );
};
