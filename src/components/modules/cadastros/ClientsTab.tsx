import React from 'react';
import { Client } from '../../../types/pharmacy';
import { Search, Plus, UserCheck, Phone, CreditCard, Award, Edit2 } from 'lucide-react';

interface ClientsTabProps {
  clients: Client[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  onOpenAdd: () => void;
  onOpenEdit: (client: Client) => void;
  canCreate: boolean;
  canEdit: boolean;
}

export const ClientsTab: React.FC<ClientsTabProps> = ({
  clients,
  searchTerm,
  setSearchTerm,
  onOpenAdd,
  onOpenEdit,
  canCreate,
  canEdit
}) => {
  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.cpf && c.cpf.includes(searchTerm)) ||
    (c.phone && c.phone.includes(searchTerm))
  );

  return (
    <div className="space-y-4">
      {/* Search and Action Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome do cliente, CPF ou telefone..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
          />
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={onOpenAdd}
            className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Novo Cliente</span>
          </button>
        )}
      </div>

      {/* Clients Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4">Paciente / Cliente</th>
                <th className="py-3 px-3">CPF</th>
                <th className="py-3 px-3">Telefone</th>
                <th className="py-3 px-3 text-right">Limite de Crédito</th>
                <th className="py-3 px-3 text-center">Pontos Fidelidade</th>
                <th className="py-3 px-3 text-right">Saldo Cashback</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Nenhum cliente encontrado.
                  </td>
                </tr>
              ) : (
                filtered.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-xs">{c.address || 'Sem endereço'}</div>
                    </td>

                    <td className="py-3 px-3 font-mono text-slate-600">
                      {c.cpf || 'Não informado'}
                    </td>

                    <td className="py-3 px-3 text-slate-600">
                      {c.phone}
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-800">
                      R$ {(c.creditLimit || 500).toFixed(2)}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 font-mono">
                        <Award className="w-3 h-3 text-amber-500" />
                        {c.loyaltyPoints || 0} pts
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">
                      R$ {(c.cashbackBalance || 0).toFixed(2)}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onOpenEdit(c)}
                          className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          title="Editar cliente"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
