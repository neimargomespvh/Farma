import React from 'react';
import { Branch, UserRole, PermissionAction } from '../../../types/pharmacy';
import { SYSTEM_ROLES, MODULE_DEFINITIONS } from '../../../services/rbacConfig';
import { Crown, Building2, ShieldCheck, Check } from 'lucide-react';

interface RbacMatrixTabProps {
  branches: Branch[];
  activeBranchId: string;
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
  selectedRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  hasPermission: (modId: any, action: PermissionAction) => boolean;
  togglePermission: (modId: any, action: PermissionAction, allowed: boolean) => void;
  canEdit: boolean;
  isMasterUser: boolean;
}

export const RbacMatrixTab: React.FC<RbacMatrixTabProps> = ({
  branches,
  activeBranchId,
  selectedBranchId,
  onSelectBranch,
  selectedRole,
  onSelectRole,
  hasPermission,
  togglePermission,
  canEdit,
  isMasterUser
}) => {
  const currentBranchName = branches.find(b => b.id === selectedBranchId)?.name || 'Filial Selecionada';

  return (
    <div className="space-y-4">
      {/* Master User Banner */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Crown className="w-5 h-5 fill-amber-100" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                👑 Usuário Master: Permissão Total Irrestrita
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900 border border-amber-300">
                Acesso 100%
              </span>
            </div>
            <p className="text-xs text-amber-900/80 mt-0.5">
              O usuário <strong>Master (Admin)</strong> possui acesso irrestrito e soberano a todos os módulos e todas as empresas da rede.
            </p>
          </div>
        </div>

        <div className="text-xs text-amber-900 font-medium bg-amber-100/70 border border-amber-300/50 px-3 py-1.5 rounded-lg shrink-0">
          Controle Local Independente por Filial
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        {/* Header: Branch Selector and Role Picker */}
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Matriz de Permissões Granulares (Local por Empresa)
              </h2>
              <p className="text-xs text-slate-500">
                Selecione a empresa para ajustar as regras operacionais que incidirão sobre os usuários lotados nela.
              </p>
            </div>

            {/* Company Selector */}
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
              <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="text-xs font-bold text-slate-700 whitespace-nowrap">Empresa / Filial:</span>
              <select
                value={selectedBranchId}
                onChange={(e) => onSelectBranch(e.target.value)}
                className="text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city} - {b.state}) {b.id === activeBranchId ? '★ Filial Ativa' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Role Picker Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="text-xs font-semibold text-slate-600">
              Selecione o Perfil para Configuração:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SYSTEM_ROLES.map(role => (
                <button
                  key={role.id}
                  onClick={() => onSelectRole(role.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                    selectedRole === role.id
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs font-bold'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {role.id === 'admin' ? '👑 ' : ''}{role.name.split('(')[0].trim()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Matrix Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4 w-1/3">Módulo Funcional</th>
                <th className="py-3 px-3 text-center">Visualizar</th>
                <th className="py-3 px-3 text-center">Inserir</th>
                <th className="py-3 px-3 text-center">Editar</th>
                <th className="py-3 px-3 text-center">Excluir</th>
                <th className="py-3 px-3 text-center">Aprovar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MODULE_DEFINITIONS.map(mod => {
                const actions: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'approve'];

                return (
                  <tr key={mod.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{mod.title}</div>
                      <div className="text-[11px] text-slate-500">{mod.subtitle}</div>
                    </td>

                    {actions.map(action => (
                      <td key={action} className="py-3 px-3 text-center">
                        <label className="inline-flex items-center justify-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedRole === 'admin' ? true : hasPermission(mod.id, action)}
                            disabled={!canEdit || selectedRole === 'admin'}
                            onChange={(e) => {
                              togglePermission(mod.id, action, e.target.checked);
                            }}
                            className="w-4 h-4 text-teal-600 rounded-sm border-slate-300 focus:ring-teal-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          />
                        </label>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {selectedRole === 'admin' ? (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-900 flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-600 shrink-0" />
            <span>O perfil <strong>Administrador Master</strong> possui 100% das permissões ativas em todas as filiais e não pode ser revogado por matrizes locais.</span>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-500 pt-2 gap-2">
            <span>
              * Alterações salvas automaticamente na empresa <strong>{currentBranchName}</strong>.
            </span>
            <span className="text-teal-700 font-semibold">
              ✓ Regras isoladas e salvas em tempo real
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
