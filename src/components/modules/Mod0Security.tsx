import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { useUsers } from '../../hooks/useUsers';
import { useBranches } from '../../hooks/useBranches';
import { useRBACMatrix } from '../../hooks/useRBACMatrix';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';
import { UserManagementTab } from './security/UserManagementTab';
import { BranchManagementTab } from './security/BranchManagementTab';
import { RbacMatrixTab } from './security/RbacMatrixTab';
import { AuditTrailTab } from './security/AuditTrailTab';
import { ActiveSessionsTab } from './security/ActiveSessionsTab';
import { UserFormModal } from './security/UserFormModal';
import { BranchFormModal } from './security/BranchFormModal';
import { SubscriptionManagementTab } from './security/SubscriptionManagementTab';
import { 
  ShieldCheck, Users, Key, FileText, Smartphone, Building2, Crown, Plus, Award
} from 'lucide-react';

export const Mod0Security: React.FC = () => {
  const { 
    hasAccess, 
    activeUser, 
    auditLogs, 
    showToast,
    subscription,
    applyLicenseKey,
    applyEmergencyCode,
    renewSubscription,
    simulateExpiration,
    resetSubscription,
    isMasterUser
  } = usePharmacy();
  const [activeTab, setActiveTab] = useState<'usuarios' | 'empresas' | 'matriz' | 'politicas' | 'auditoria' | 'assinatura'>('usuarios');

  // Hooks de domínio
  const userHook = useUsers();
  const branchHook = useBranches();
  const rbacHook = useRBACMatrix();

  if (!hasAccess('mod0_seguranca', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 0 - Segurança & RBAC" />;
  }

  return (
    <div className="space-y-6">
      {/* Module Title & Overview Card */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-900 text-teal-400 rounded-xl flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 0 · Segurança e Controle de Acesso (RBAC)
              </h1>
              <p className="text-xs text-slate-500">
                Governança corporativa, gestão de filiais, autenticação de dois fatores e auditoria forense imutável
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {activeTab === 'usuarios' && (
              <button
                type="button"
                onClick={userHook.openAddUser}
                className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 active:scale-95 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Usuário</span>
              </button>
            )}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Operador:</span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1.5">
                {branchHook.isMasterUser && <Crown className="w-3.5 h-3.5 text-amber-600" />}
                {activeUser.name} ({activeUser.role.toUpperCase()})
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 border-b border-slate-200 mt-6 overflow-x-auto pb-px">
          <button
            type="button"
            onClick={() => setActiveTab('usuarios')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'usuarios'
                ? 'border-teal-600 text-teal-800 bg-teal-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Operadores ({userHook.users.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('empresas')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'empresas'
                ? 'border-indigo-600 text-indigo-800 bg-indigo-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Empresas & Filiais ({branchHook.branches.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('matriz')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'matriz'
                ? 'border-teal-600 text-teal-800 bg-teal-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Matriz Granular RBAC</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('politicas')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'politicas'
                ? 'border-teal-600 text-teal-800 bg-teal-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Políticas & 2FA TOTP</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('auditoria')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'auditoria'
                ? 'border-teal-600 text-teal-800 bg-teal-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Trilha de Auditoria</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('assinatura')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'assinatura'
                ? 'border-[#0057b8] text-[#0057b8] bg-blue-50/50'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Assinatura & Licença</span>
            <span className={`text-[9px] px-1.5 py-0.2 rounded font-black uppercase ${
              subscription.isBlocked 
                ? 'bg-rose-100 text-rose-800' 
                : subscription.daysRemaining <= 5 
                ? 'bg-amber-100 text-amber-800' 
                : 'bg-emerald-100 text-emerald-800'
            }`}>
              {subscription.isBlocked ? 'BLOQUEADA' : `${subscription.daysRemaining}D`}
            </span>
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === 'usuarios' && (
        <UserManagementTab
          users={userHook.filteredUsers}
          branches={branchHook.branches}
          searchTerm={userHook.searchTerm}
          setSearchTerm={userHook.setSearchTerm}
          roleFilter={userHook.roleFilter}
          setRoleFilter={userHook.setRoleFilter}
          onOpenAdd={userHook.openAddUser}
          onOpenEdit={userHook.openEditUser}
          onDelete={userHook.deleteUserWithConfirmation}
          canManageUsers={userHook.canManageUsers}
          activeUserId={activeUser.id}
        />
      )}

      {activeTab === 'empresas' && (
        <BranchManagementTab
          branches={branchHook.filteredBranches}
          activeBranchId={branchHook.activeBranch.id}
          onSelectActiveBranch={branchHook.setActiveBranch}
          searchTerm={branchHook.searchTerm}
          setSearchTerm={branchHook.setSearchTerm}
          onOpenAdd={branchHook.openAddBranch}
          onOpenEdit={branchHook.openEditBranch}
          onDelete={branchHook.deleteBranchWithConfirmation}
          canManageBranches={branchHook.canManageBranches}
        />
      )}

      {activeTab === 'matriz' && (
        <RbacMatrixTab
          branches={branchHook.branches}
          activeBranchId={branchHook.activeBranch.id}
          selectedBranchId={rbacHook.selectedBranchId}
          onSelectBranch={rbacHook.setSelectedBranchId}
          selectedRole={rbacHook.selectedRole}
          onSelectRole={rbacHook.setSelectedRole}
          hasPermission={rbacHook.hasPermission}
          togglePermission={rbacHook.togglePermission}
          canEdit={rbacHook.canEditMatrix}
          isMasterUser={branchHook.isMasterUser}
        />
      )}

      {activeTab === 'politicas' && (
        <ActiveSessionsTab showToast={showToast} />
      )}

      {activeTab === 'auditoria' && (
        <AuditTrailTab auditLogs={auditLogs} />
      )}

      {activeTab === 'assinatura' && (
        <SubscriptionManagementTab
          subscription={subscription}
          onApplyLicenseKey={applyLicenseKey}
          onApplyEmergencyCode={applyEmergencyCode}
          onRenewDays={renewSubscription}
          onSimulateExpiration={simulateExpiration}
          onResetSubscription={resetSubscription}
          isMasterUser={isMasterUser}
        />
      )}

      {/* Modals */}
      <UserFormModal
        isOpen={userHook.isModalOpen}
        onClose={userHook.closeModal}
        onSave={userHook.saveUserWithValidation}
        editingUser={userHook.editingUser}
        branches={branchHook.branches}
      />

      <BranchFormModal
        isOpen={branchHook.isModalOpen}
        onClose={branchHook.closeModal}
        onSave={branchHook.saveBranchWithValidation}
        editingBranch={branchHook.editingBranch}
      />
    </div>
  );
};
