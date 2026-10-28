import React from 'react';
import { Branch } from '../../../types/pharmacy';
import { Search, Building2, Plus, Edit2, Trash2, MapPin, Phone, UserCheck, ShieldCheck } from 'lucide-react';

interface BranchManagementTabProps {
  branches: Branch[];
  activeBranchId: string;
  onSelectActiveBranch: (branch: Branch) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  onOpenAdd: () => void;
  onOpenEdit: (branch: Branch) => void;
  onDelete: (branch: Branch) => void;
  canManageBranches: boolean;
}

export const BranchManagementTab: React.FC<BranchManagementTabProps> = ({
  branches,
  activeBranchId,
  onSelectActiveBranch,
  searchTerm,
  setSearchTerm,
  onOpenAdd,
  onOpenEdit,
  onDelete,
  canManageBranches
}) => {
  return (
    <div className="space-y-4">
      {/* Search & Actions Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, código, CNPJ, cidade ou farmacêutico RT..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/50"
          />
        </div>

        {canManageBranches && (
          <button
            type="button"
            onClick={onOpenAdd}
            className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Nova Empresa / Filial</span>
          </button>
        )}
      </div>

      {/* Branches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {branches.map(branch => {
          const isActive = branch.id === activeBranchId;

          return (
            <div
              key={branch.id}
              className={`p-4 rounded-xl border transition-all relative overflow-hidden bg-white shadow-2xs ${
                isActive 
                  ? 'border-indigo-400 ring-2 ring-indigo-500/20' 
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-indigo-100 text-indigo-700 font-bold' : 'bg-slate-100 text-slate-600 font-semibold'
                  }`}>
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <span>{branch.name}</span>
                      {isActive && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] bg-indigo-50 text-indigo-800 font-bold border border-indigo-200">
                          Sessão Ativa
                        </span>
                      )}
                    </h3>
                    <div className="text-[10px] text-slate-500 font-mono">
                      Cód: {branch.code} | CNPJ: {branch.cnpj}
                    </div>
                  </div>
                </div>

                {canManageBranches && (
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onOpenEdit(branch)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                      title="Editar dados da filial"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {!isActive && branches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDelete(branch)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Remover filial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 text-[11px] text-slate-600 border-t border-slate-100 pt-2.5">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{branch.address}, {branch.city} - {branch.state}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{branch.phone}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span className="truncate">RT: {branch.pharmacistResponsible} ({branch.crf})</span>
                </div>
              </div>

              {!isActive && (
                <div className="mt-3 pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onSelectActiveBranch(branch)}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold hover:underline cursor-pointer"
                  >
                    Alternar para esta filial →
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
