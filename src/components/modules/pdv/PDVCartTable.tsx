import React from 'react';
import { CartItem } from '../../../hooks/usePDVCart';
import { ShoppingCart, Trash2, Plus, Minus, Tag, ShieldAlert } from 'lucide-react';

interface PDVCartTableProps {
  items: CartItem[];
  onUpdateQuantity: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
}

export const PDVCartTable: React.FC<PDVCartTableProps> = ({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart
}) => {
  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
        <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
          <ShoppingCart className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800">Carrinho do Caixa Vazio</h3>
          <p className="text-xs text-slate-500 mt-1">
            Bipe o código de barras com o leitor USB ou digite o nome do medicamento para adicionar.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 pt-2 text-[11px] text-slate-500 font-mono">
          <span className="px-2 py-1 bg-slate-100 rounded-md border border-slate-200">F4: Leitor EAN</span>
          <span className="px-2 py-1 bg-slate-100 rounded-md border border-slate-200">F3: Cliente</span>
          <span className="px-2 py-1 bg-slate-100 rounded-md border border-slate-200">F1: Atalhos</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
      <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-teal-600" />
          <span className="text-xs font-bold text-slate-800">
            Itens no Cupom Fiscal ({items.length})
          </span>
        </div>
        <button
          type="button"
          onClick={onClearCart}
          className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Limpar (F8)</span>
        </button>
      </div>

      <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold sticky top-0">
            <tr>
              <th className="py-2.5 px-3 w-8 text-center">#</th>
              <th className="py-2.5 px-3">Descrição do Produto</th>
              <th className="py-2.5 px-3 text-center">Qtd</th>
              <th className="py-2.5 px-3 text-right">Unitário</th>
              <th className="py-2.5 px-3 text-right">Total</th>
              <th className="py-2.5 px-2 text-center w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item, idx) => {
              const isControlled = ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(item.product.category);

              return (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                    {idx + 1}
                  </td>

                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{item.product.name}</span>
                      {isControlled && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-rose-100 text-rose-800 font-bold border border-rose-300">
                          SNGPC
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      EAN: {item.product.ean} {item.selectedBatch ? `• Lote: ${item.selectedBatch}` : ''}
                    </div>
                  </td>

                  <td className="py-2.5 px-3 text-center">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                        className="px-1.5 py-1 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 font-mono font-bold text-xs text-slate-800 min-w-[24px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        className="px-1.5 py-1 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                    R$ {item.unitPrice.toFixed(2)}
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono font-bold text-teal-900">
                    R$ {item.totalPrice.toFixed(2)}
                  </td>

                  <td className="py-2.5 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      className="text-slate-300 hover:text-rose-600 p-1 rounded-md transition-colors cursor-pointer"
                      title="Remover item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
