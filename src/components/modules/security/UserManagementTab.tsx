import React from 'react';
import { User, Branch } from '../../../types/pharmacy';
import { SYSTEM_ROLES } from '../../../services/rbacConfig';
import { Search, UserPlus, Edit2, Trash2, ShieldCheck, Smartphone, Check, Lock, Filter, Building2, Crown } from 'lucide-react';

interface UserManagementTabProps {
  users: User[];
  branches: Branch[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  roleFilter: string;
  setRoleFilter: (role: string) => void;
  onOpenAdd: () => void;
  onOpenEdit: (user: User) => void;
  onDelete: (user: User) => void;
  canManageUsers: boolean;
  activeUserId: string;
}

export const UserManagementTab: React.FC<UserManagementTabProps> = ({
  users,
  branches,
  searchTerm,
  setSearchTerm,
  roleFilter,
  setRoleFilter,
  onOpenAdd,
  onOpenEdit,
  onDelete,
  canManageUsers,
  activeUserId
}) => {
  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar operador por nome, login, CRF ou e-mail..."
              className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="text-xs px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-medium text-slate-700"
            >
              <option value="all">Todos os Perfis ({users.length})</option>
              {SYSTEM_ROLES.map(r => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAdd}
          className="px-4 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-700 active:scale-95 text-white rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4 stroke-[2.5]" />
          <span>Novo Usuário</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4">Operador & Credencial</th>
                <th className="py-3 px-3">Perfil RBAC</th>
                <th className="py-3 px-3">Empresas / Filiais</th>
                <th className="py-3 px-3 text-center">2FA TOTP</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3">Último Login</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Nenhum usuário encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                users.map(user => {
                  const roleDef = SYSTEM_ROLES.find(r => r.id === user.role);
                  const isMaster = user.id === 'usr_admin' || user.username.toLowerCase() === 'admin';
                  const userBranches = user.branchIds.length === 0 
                    ? 'Todas as Filiais (Rede Inteira)' 
                    : user.branchIds.map(bid => branches.find(b => b.id === bid)?.code || bid).join(', ');

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                            isMaster ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-teal-50 text-teal-800 border border-teal-200'
                          }`}>
                            {isMaster ? <Crown className="w-4 h-4 text-amber-600" /> : user.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{user.name}</span>
                              {isMaster && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-amber-100 text-amber-900 font-extrabold border border-amber-300">
                                  MASTER
                                </span>
                              )}
                              {user.id === activeUserId && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-blue-50 text-blue-700 font-bold border border-blue-200">
                                  Você
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              @{user.username} {user.crf ? `• ${user.crf}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-semibold border ${roleDef?.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                          {roleDef?.name || user.role}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1 text-slate-700">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[150px] font-medium" title={userBranches}>
                            {userBranches}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center">
                        {user.twoFactorEnabled ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                            <ShieldCheck className="w-3 h-3" />
                            Ativo
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Não ativado</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          user.active 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {user.active ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-slate-500 text-[11px] font-mono">
                        {user.lastLogin ? user.lastLogin.substring(0, 16).replace('T', ' ') : 'Nunca acessou'}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenEdit(user)}
                            className="px-2.5 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                            title="Editar operador"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          {!isMaster && user.id !== activeUserId && (
                            <button
                              type="button"
                              onClick={() => onDelete(user)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Excluir operador"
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
