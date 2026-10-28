import { useState } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { UserRole, ModuleId, PermissionAction } from '../types/pharmacy';
import { SYSTEM_ROLES, MODULE_DEFINITIONS } from '../services/rbacConfig';

export interface UseRBACMatrixReturn {
  selectedRole: UserRole;
  setSelectedRole: (role: UserRole) => void;
  selectedBranchId: string;
  setSelectedBranchId: (branchId: string) => void;
  roles: typeof SYSTEM_ROLES;
  modules: typeof MODULE_DEFINITIONS;
  hasPermission: (modId: ModuleId, action: PermissionAction) => boolean;
  togglePermission: (modId: ModuleId, action: PermissionAction, allowed: boolean) => void;
  isMasterUser: boolean;
  canEditMatrix: boolean;
}

export function useRBACMatrix(): UseRBACMatrixReturn {
  const { 
    rbacMatrix, 
    branchRbacMatrices, 
    updateBranchRbacPermission, 
    activeBranch, 
    isMasterUser, 
    hasAccess 
  } = usePharmacy();

  const [selectedRole, setSelectedRole] = useState<UserRole>('farmaceutico');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(activeBranch?.id || 'filial_1');

  const canEditMatrix = hasAccess('mod0_seguranca', 'edit') || isMasterUser;

  const currentBranchMatrix = branchRbacMatrices[selectedBranchId] || rbacMatrix;

  const hasPermission = (modId: ModuleId, action: PermissionAction): boolean => {
    if (selectedRole === 'admin') return true;
    return !!currentBranchMatrix[selectedRole]?.[modId]?.[action];
  };

  const togglePermission = (modId: ModuleId, action: PermissionAction, allowed: boolean) => {
    if (selectedRole === 'admin') return; // Master Admin sempre tem 100% de permissões
    updateBranchRbacPermission(selectedBranchId, selectedRole, modId, action, allowed);
  };

  return {
    selectedRole,
    setSelectedRole,
    selectedBranchId,
    setSelectedBranchId,
    roles: SYSTEM_ROLES,
    modules: MODULE_DEFINITIONS,
    hasPermission,
    togglePermission,
    isMasterUser,
    canEditMatrix
  };
}
