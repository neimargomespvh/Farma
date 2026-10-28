import React from 'react';
import { Product } from '../../../types/pharmacy';
import { Search, Plus, Filter, Tag, Edit2, Trash2, ShieldAlert, AlertTriangle } from 'lucide-react';

interface ProductsTabProps {
  products: Product[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterCategory: string;
  setFilterCategory: (cat: string) => void;
  onOpenAdd: () => void;
  onOpenEdit: (product: Product) => void;
  onDelete: (id: string) => void;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export const ProductsTab: React.FC<ProductsTabProps> = ({
  products,
  searchTerm,
  setSearchTerm,
  filterCategory,
  setFilterCategory,
  onOpenAdd,
  onOpenEdit,
  onDelete,
  canCreate,
  canEdit,
  canDelete
}) => {
  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome comercial, EAN-13 ou princípio ativo..."
              className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="text-xs px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-medium text-slate-700"
            >
              <option value="todos">Todas as Classes</option>
              <option value="generico">Genérico</option>
              <option value="similar">Similar</option>
              <option value="referencia">Referência</option>
              <option value="controlado_a1">Controlado A1</option>
              <option value="controlado_b1">Controlado B1</option>
              <option value="controlado_c1">Controlado C1</option>
              <option value="antimicrobiano">Antimicrobiano</option>
              <option value="mip">MIP</option>
              <option value="correlato">Correlato</option>
            </select>
          </div>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={onOpenAdd}
            className="px-4 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-700 active:scale-95 text-white rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Novo Medicamento</span>
          </button>
        )}
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4">Medicamento & DCB</th>
                <th className="py-3 px-3">EAN / MS</th>
                <th className="py-3 px-3">Classe</th>
                <th className="py-3 px-3 text-right">Custo</th>
                <th className="py-3 px-3 text-right">Venda (PDV)</th>
                <th className="py-3 px-3 text-right">PMC Teto</th>
                <th className="py-3 px-3 text-center">Saldo</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Nenhum produto cadastrado nesta filial.
                  </td>
                </tr>
              ) : (
                products.map(p => {
                  const isControlled = ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(p.category);
                  const isLowStock = p.currentStock <= p.stockMin;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{p.name}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">
                          {p.activePrinciple} • {p.presentation}
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        <div>{p.ean}</div>
                        <div className="text-[10px] text-slate-400">MS: {p.msRegistration}</div>
                      </td>

                      <td className="py-3 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isControlled 
                            ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                            : 'bg-teal-50 text-teal-800 border border-teal-200'
                        }`}>
                          {p.category.toUpperCase().replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-slate-500">
                        R$ {p.costPrice.toFixed(2)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-teal-900">
                        R$ {p.salePrice.toFixed(2)}
                      </td>

                      <td className="py-3 px-3 text-right font-mono text-slate-600">
                        R$ {p.pmc.toFixed(2)}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className={`inline-flex items-center gap-1 font-mono font-bold px-2 py-0.5 rounded-md text-[11px] ${
                          isLowStock 
                            ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {isLowStock && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                          {p.currentStock} {p.unit}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => onOpenEdit(p)}
                              className="p-1.5 text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                              title="Editar medicamento"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Deseja remover o produto "${p.name}"?`)) {
                                  onDelete(p.id);
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Excluir produto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
