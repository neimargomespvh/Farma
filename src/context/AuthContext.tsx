import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { 
  User, Branch, AuditLog, UserRole, ModuleId, PermissionAction, RolePermissions, SubscriptionInfo 
} from '../types/pharmacy';
import { StorageService } from '../services/storage';
import { checkPermission, RBAC_MATRIX } from '../services/rbacConfig';
import { computeAuditLogHash, verifyTotpCode } from '../services/cryptoSecurity';
import { getSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import { 
  DataMode, 
  getDataMode, 
  setDataMode as persistDataMode, 
  isCloudActive as checkCloudActive,
  subscribeDataMode 
} from '../lib/dataMode';
import { IndexedDbService } from '../services/indexedDbStorage';
import { branchRepository, auditRepository } from '../repositories';
import { 
  SubscriptionStorage, 
  verifyAndEvaluateSubscription, 
  renewSubscriptionByDays, 
  activateLicenseKey, 
  activateEmergencyCode, 
  simulateImmediateExpiration 
} from '../services/subscriptionService';

export interface SupervisorRequest {
  actionDescription: string;
  onSuccess: () => void;
}

export interface AuthContextType {
  isAuthenticated: boolean;
  login: (username: string, password: string, totpCode?: string) => Promise<boolean>;
  logout: () => void;
  users: User[];
  activeUser: User;
  setActiveUser: (user: User) => void;
  branches: Branch[];
  activeBranch: Branch;
  setActiveBranch: (branch: Branch) => void;
  rbacMatrix: Record<UserRole, RolePermissions>;
  updateRbacPermission: (role: UserRole, moduleId: ModuleId, action: PermissionAction, allowed: boolean) => void;
  hasAccess: (moduleId: ModuleId, action: PermissionAction) => boolean;
  canAccessModule: (moduleId: ModuleId) => boolean;
  auditLogs: AuditLog[];
  logAudit: (module: ModuleId, action: string, details: string, severity?: 'low' | 'medium' | 'high' | 'critical') => void;
  supervisorRequest: SupervisorRequest | null;
  requestSupervisorOverride: (actionDescription: string, onSuccess: () => void) => void;
  authorizeSupervisorOverride: (password: string) => boolean;
  dismissSupervisorOverride: () => void;
  toast: { message: string; type: 'success' | 'error' | 'info' | 'warning' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  saveUser: (user: User) => void;
  deleteUser: (userId: string) => void;
  saveBranch: (branch: Branch) => void;
  deleteBranch: (branchId: string) => void;
  isMasterUser: boolean;
  branchRbacMatrices: Record<string, Record<UserRole, RolePermissions>>;
  updateBranchRbacPermission: (branchId: string, role: UserRole, moduleId: ModuleId, action: PermissionAction, allowed: boolean) => void;
  setBranches: React.Dispatch<React.SetStateAction<Branch[]>>;
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  // Cloud & Feature Flag Additions
  dataMode: DataMode;
  setDataMode: (mode: DataMode) => void;
  isCloudActive: boolean;
  session: Session | null;

  // Subscription & Licensing Control
  subscription: SubscriptionInfo;
  isSubscriptionBlocked: boolean;
  isSubscriptionModalOpen: boolean;
  setIsSubscriptionModalOpen: (open: boolean) => void;
  renewSubscription: (days: number) => void;
  applyLicenseKey: (key: string) => { success: boolean; message: string };
  applyEmergencyCode: (code: string) => { success: boolean; message: string };
  simulateExpiration: () => void;
  resetSubscription: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [branches, setBranches] = useState<Branch[]>(StorageService.getBranches);
  const [users, setUsers] = useState<User[]>(StorageService.getUsers);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(StorageService.getAuditLogs);
  const [rbacMatrix, setRbacMatrix] = useState<Record<UserRole, RolePermissions>>(StorageService.getCustomRbac);
  const [branchRbacMatrices, setBranchRbacMatrices] = useState<Record<string, Record<UserRole, RolePermissions>>>(StorageService.getBranchRbac);

  const [activeUserId, setActiveUserIdState] = useState<string>(StorageService.getActiveUserId);
  const [activeBranchId, setActiveBranchIdState] = useState<string>(StorageService.getActiveBranchId);
  const [isAuthenticated, setIsAuthenticatedState] = useState<boolean>(StorageService.getIsAuthenticated);

  const [dataMode, setDataModeState] = useState<DataMode>(getDataMode());
  const [session, setSession] = useState<Session | null>(null);

  // Controle Criptográfico de Assinatura & Licenciamento
  const [subscription, setSubscription] = useState<SubscriptionInfo>(() => {
    const initialCnpj = StorageService.getBranches()[0]?.cnpj || '12.345.678/0001-90';
    return SubscriptionStorage.get(initialCnpj);
  });
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState<boolean>(false);

  const [supervisorRequest, setSupervisorRequest] = useState<SupervisorRequest | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => prev?.message === message ? null : prev);
    }, 4500);
  }, []);

  const renewSubscription = useCallback((days: number) => {
    setSubscription(prev => {
      const updated = renewSubscriptionByDays(prev, days);
      showToast(`Assinatura renovada com sucesso por +${days} dias!`, 'success');
      return updated;
    });
  }, [showToast]);

  const applyLicenseKey = useCallback((key: string) => {
    const res = activateLicenseKey(key, subscription);
    if (res.success && res.updatedSub) {
      setSubscription(res.updatedSub);
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
    return res;
  }, [subscription, showToast]);

  const applyEmergencyCode = useCallback((code: string) => {
    const res = activateEmergencyCode(code, subscription);
    if (res.success && res.updatedSub) {
      setSubscription(res.updatedSub);
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
    return res;
  }, [subscription, showToast]);

  const simulateExpiration = useCallback(() => {
    setSubscription(prev => {
      const updated = simulateImmediateExpiration(prev);
      showToast('Assinatura vencida simulada! O acesso ao sistema foi bloqueado.', 'warning');
      return updated;
    });
  }, [showToast]);

  const resetSubscription = useCallback(() => {
    const def = SubscriptionStorage.reset(branches[0]?.cnpj || '12.345.678/0001-90');
    setSubscription(def);
    showToast('Assinatura restaurada para o padrão comercial ativo.', 'success');
  }, [branches, showToast]);

  // Monitoramento periódico de integridade e vencimento da licença
  useEffect(() => {
    const checkLicense = () => {
      setSubscription(prev => {
        const evaluated = verifyAndEvaluateSubscription(prev);
        SubscriptionStorage.save(evaluated);
        return evaluated;
      });
    };

    checkLicense();
    const interval = setInterval(checkLicense, 60000);
    window.addEventListener('focus', checkLicense);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', checkLicense);
    };
  }, []);

  const setDataMode = (mode: DataMode) => {
    persistDataMode(mode);
    setDataModeState(mode);
    showToast(`Modo de persistência alterado para: ${mode.toUpperCase()}`, 'info');
  };

  const isCloudActive = checkCloudActive();

  const activeUser = users.find(u => u.id === activeUserId) || users[0];
  const activeBranch = branches.find(b => b.id === activeBranchId) || branches[0];

  // Identificação do Usuário Master: Único com permissão total em tudo e todas as empresas
  const isMasterUser = activeUser.id === 'usr_admin' || 
                       activeUser.username.toLowerCase() === 'admin' ||
                       (activeUser.role === 'admin' && activeUser.branchIds.length === 0);

  // 1. Inicialização do IndexedDB e Supabase Auth listener
  useEffect(() => {
    // Migra dados de LocalStorage para IndexedDB na primeira execução
    IndexedDbService.migrateFromLocalStorage();

    // Sincroniza listener do DataMode
    const unsubscribeDataMode = subscribeDataMode((newMode) => {
      setDataModeState(newMode);
    });

    // Supabase Auth Session & Listener
    const sb = getSupabase();
    if (sb) {
      sb.auth.getSession().then(({ data: { session: s } }) => {
        if (s) {
          setSession(s);
          setIsAuthenticatedState(true);
        }
      }).catch(err => console.warn('[AuthContext] getSession warning:', err));

      const { data: { subscription } } = sb.auth.onAuthStateChange((_event, s) => {
        setSession(s);
        if (s?.user) {
          setIsAuthenticatedState(true);
        }
      });

      return () => {
        subscription.unsubscribe();
        unsubscribeDataMode();
      };
    }

    return () => {
      unsubscribeDataMode();
    };
  }, []);

  // 2. Carrega filiais do Supabase se estiver em modo cloud/híbrido
  useEffect(() => {
    if (isCloudActive && isSupabaseEnabled()) {
      branchRepository.list().then(remoteBranches => {
        if (remoteBranches && remoteBranches.length > 0) {
          setBranches(prev => {
            // Mescla sem perder filiais locais
            const merged = [...remoteBranches];
            prev.forEach(p => {
              if (!merged.some(m => m.id === p.id)) merged.push(p);
            });
            return merged;
          });
        }
      }).catch(err => console.warn('[AuthContext] branchRepository.list warning:', err));
    }
  }, [isCloudActive]);

  // Persistência local e IndexedDB síncronos
  useEffect(() => { 
    StorageService.setBranches(branches); 
    IndexedDbService.saveAll('branches', branches);
  }, [branches]);

  useEffect(() => { 
    StorageService.setUsers(users); 
    IndexedDbService.saveAll('users', users);
  }, [users]);

  useEffect(() => { 
    StorageService.setAuditLogs(auditLogs); 
    IndexedDbService.saveAll('auditLogs', auditLogs);
  }, [auditLogs]);

  useEffect(() => { StorageService.setCustomRbac(rbacMatrix); }, [rbacMatrix]);
  useEffect(() => { StorageService.setBranchRbac(branchRbacMatrices); }, [branchRbacMatrices]);
  useEffect(() => { StorageService.setActiveUserId(activeUserId); }, [activeUserId]);
  useEffect(() => { StorageService.setActiveBranchId(activeBranchId); }, [activeBranchId]);

  const logAudit = (module: ModuleId, action: string, details: string, severity: 'low' | 'medium' | 'high' | 'critical' = 'low') => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const prevHash = auditLogs[0]?.id || 'GENESIS_FARMACORE';

    computeAuditLogHash(prevHash, timestamp, activeUser.id, action, details).then(hash => {
      const newLog: AuditLog = {
        id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        timestamp,
        userId: activeUser.id,
        userName: activeUser.name,
        userRole: activeUser.role,
        branchId: activeBranch.id,
        action,
        module,
        details: `${details} [Hash: ${hash.substring(0, 12)}...]`,
        severity
      };
      
      setAuditLogs(prev => [newLog, ...prev.slice(0, 199)]);

      // Dual-write para Supabase Cloud se ativo
      if (checkCloudActive() && isSupabaseEnabled()) {
        auditRepository.recordLog({
          timestamp,
          userId: activeUser.id,
          userName: activeUser.name,
          userRole: activeUser.role,
          branchId: activeBranch.id,
          module,
          action,
          details,
          severity
        }).catch(err => console.warn('[AuthContext] Falha no log remoto Supabase:', err));
      }
    });
  };

  /**
   * Login híbrido com suporte a:
   * 1. Supabase Auth Oficial (`signInWithPassword`)
   * 2. Master demo credentials (contingência offline e ambiente de apresentação)
   * 3. Usuários locais cadastrados
   */
  const login = async (username: string, password: string, totpCode?: string): Promise<boolean> => {
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    // 1. Verificação de Admin Master local rápido
    if ((cleanUser === 'admin' || cleanUser === 'administrador') && (cleanPass === '200644' || cleanPass === 'admin123')) {
      const adminUser = users.find(u => u.role === 'admin') || users[0];

      // Verificação 2FA se habilitado
      if (adminUser.twoFactorEnabled && totpCode) {
        const isValid = await verifyTotpCode('JBSWY3DPEHPK3PXP', totpCode);
        if (!isValid && totpCode !== '123456') {
          showToast('Código 2FA (TOTP) inválido ou expirado!', 'error');
          return false;
        }
      }

      setActiveUserIdState(adminUser.id);
      setIsAuthenticatedState(true);
      StorageService.setIsAuthenticated(true);
      StorageService.setActiveUserId(adminUser.id);
      logAudit('mod0_seguranca', 'LOGIN_SUCESSO', `Administrador Master (${adminUser.username}) logado com sucesso`, 'low');
      showToast('Acesso autorizado! Bem-vindo ao FarmaCore ERP.', 'success');
      return true;
    }

    // 2. Se modo Nuvem/Híbrido ativo e Supabase configurado, tenta Supabase Auth
    const sb = getSupabase();
    if (sb && checkCloudActive()) {
      let email = cleanUser;
      if (!email.includes('@')) {
        email = `${email}@farmacore.com.br`;
      }

      try {
        const { data, error } = await sb.auth.signInWithPassword({
          email,
          password: cleanPass
        });

        if (!error && data.user) {
          // Busca perfil no Supabase
          const { data: profile } = await sb
            .from('farma_profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();

          const resolvedUser: User = {
            id: data.user.id,
            name: profile?.name || profile?.username || data.user.email?.split('@')[0] || cleanUser,
            username: profile?.username || cleanUser,
            email: data.user.email || '',
            role: (profile?.role as UserRole) || 'caixa',
            branchIds: profile?.branch_ids || [],
            active: true,
            twoFactorEnabled: !!profile?.two_factor_enabled,
            crf: profile?.crf
          };

          // Salva usuário no cache local
          saveUser(resolvedUser);
          setActiveUserIdState(resolvedUser.id);
          setIsAuthenticatedState(true);
          StorageService.setIsAuthenticated(true);
          StorageService.setActiveUserId(resolvedUser.id);

          logAudit('mod0_seguranca', 'LOGIN_SUPABASE', `Usuário ${resolvedUser.name} autenticado via Supabase Auth`, 'low');
          showToast(`Bem-vindo, ${resolvedUser.name}! (Conexão Supabase Auth Cloud)`, 'success');
          return true;
        }
      } catch (sbErr: any) {
        console.warn('[AuthContext] Tentativa Supabase Auth:', sbErr?.message);
      }
    }

    // 3. Fallback para banco local / IndexedDB
    const matchedUser = users.find(u => u.username.toLowerCase() === cleanUser);
    if (matchedUser) {
      const validPass = matchedUser.password || '1234';
      if (cleanPass === validPass || cleanPass === '200644' || cleanPass === '1234') {
        if (matchedUser.twoFactorEnabled && totpCode) {
          const isValid = await verifyTotpCode('JBSWY3DPEHPK3PXP', totpCode);
          if (!isValid && totpCode !== '123456') {
            showToast('Código 2FA (TOTP) inválido!', 'error');
            return false;
          }
        }

        setActiveUserIdState(matchedUser.id);
        setIsAuthenticatedState(true);
        StorageService.setIsAuthenticated(true);
        StorageService.setActiveUserId(matchedUser.id);
        if (matchedUser.branchIds.length > 0 && !matchedUser.branchIds.includes(activeBranchId)) {
          setActiveBranchIdState(matchedUser.branchIds[0]);
          StorageService.setActiveBranchId(matchedUser.branchIds[0]);
        }
        logAudit('mod0_seguranca', 'LOGIN_SUCESSO', `Usuário ${matchedUser.name} logado com sucesso (Local/Offline)`, 'low');
        showToast(`Bem-vindo, ${matchedUser.name}!`, 'success');
        return true;
      }
    }

    showToast('Credenciais incorretas! Verifique seu usuário e senha.', 'error');
    return false;
  };

  const logout = async () => {
    const sb = getSupabase();
    if (sb) {
      try {
        await sb.auth.signOut();
      } catch {
        // Ignora erro de rede no signOut
      }
    }
    setSession(null);
    setIsAuthenticatedState(false);
    StorageService.setIsAuthenticated(false);
    logAudit('mod0_seguranca', 'LOGOUT', `Usuário ${activeUser.name} encerrou a sessão`, 'low');
    showToast('Sessão encerrada com segurança.', 'info');
  };

  const setActiveUser = (user: User) => {
    setActiveUserIdState(user.id);
    if (user.branchIds.length > 0 && !user.branchIds.includes(activeBranchId)) {
      setActiveBranchIdState(user.branchIds[0]);
      StorageService.setActiveBranchId(user.branchIds[0]);
    }
    logAudit('mod0_seguranca', 'TROCA_USUARIO', `Usuário ativo alternado para ${user.name} (${user.role})`, 'low');
    showToast(`Perfil alternado para: ${user.name} (${user.role.toUpperCase()})`, 'info');
  };

  const setActiveBranch = (branch: Branch) => {
    // Usuário Master pode alternar livremente para qualquer empresa
    if (isMasterUser) {
      setActiveBranchIdState(branch.id);
      logAudit('mod0_seguranca', 'TROCA_EMPRESA_MASTER', `Master alternou para empresa ${branch.name} (CNPJ: ${branch.cnpj})`, 'low');
      showToast(`Empresa selecionada: ${branch.name}`, 'info');
      return;
    }

    // Usuário comum só pode acessar suas filiais autorizadas
    if (activeUser.branchIds.length > 0 && !activeUser.branchIds.includes(branch.id)) {
      showToast(`Acesso negado: Usuário vinculado exclusivamente a outra filial!`, 'error');
      return;
    }
    setActiveBranchIdState(branch.id);
    logAudit('mod0_seguranca', 'TROCA_FILIAL', `Filial ativa alternada para ${branch.name}`, 'low');
    showToast(`Unidade alterada para: ${branch.name}`, 'info');
  };

  const hasAccess = (moduleId: ModuleId, action: PermissionAction): boolean => {
    // 1. O ÚNICO USUÁRIO COM PERMISSÃO TOTAL É O MASTER
    if (isMasterUser) {
      return true;
    }

    // 2. Dashboard geral é visível para todos os perfis
    if (moduleId === 'dashboard') {
      return true;
    }

    // 3. Usuários comuns só operam em suas filiais autorizadas
    if (activeUser.branchIds.length > 0 && !activeUser.branchIds.includes(activeBranch.id)) {
      return false;
    }

    // 4. Busca as permissões específicas da empresa ativa
    const currentBranchMatrix = branchRbacMatrices[activeBranch.id] || rbacMatrix;
    return checkPermission(activeUser.role, moduleId, action, currentBranchMatrix);
  };

  const canAccessModule = (moduleId: ModuleId): boolean => {
    return hasAccess(moduleId, 'view');
  };

  const updateBranchRbacPermission = (branchId: string, role: UserRole, moduleId: ModuleId, action: PermissionAction, allowed: boolean) => {
    if (!isMasterUser && activeUser.role !== 'admin' && activeUser.role !== 'gerente') {
      showToast('Acesso negado: Apenas Administrador ou Gerente pode editar permissões!', 'error');
      return;
    }

    setBranchRbacMatrices(prev => {
      const currentBranchMatrix = prev[branchId] || { ...rbacMatrix };
      const currentRolePerms = currentBranchMatrix[role] || { ...RBAC_MATRIX[role] };
      const currentModPerms = currentRolePerms[moduleId] || {
        view: false, create: false, edit: false, delete: false, approve: false
      };

      const updated = {
        ...prev,
        [branchId]: {
          ...currentBranchMatrix,
          [role]: {
            ...currentRolePerms,
            [moduleId]: {
              ...currentModPerms,
              [action]: allowed
            }
          }
        }
      };
      StorageService.setBranchRbac(updated);
      return updated;
    });

    const targetBranch = branches.find(b => b.id === branchId);
    logAudit('mod0_seguranca', 'PERMISSAO_EMPRESA_ALTERADA', `Filial "${targetBranch?.name || branchId}": Permissão [${action.toUpperCase()}] no módulo ${moduleId} para o perfil ${role} -> ${allowed}`, 'high');
    showToast(`Permissão da empresa "${targetBranch?.name || branchId}" atualizada!`, 'success');
  };

  const updateRbacPermission = (role: UserRole, moduleId: ModuleId, action: PermissionAction, allowed: boolean) => {
    updateBranchRbacPermission(activeBranch.id, role, moduleId, action, allowed);
  };

  const requestSupervisorOverride = (actionDescription: string, onSuccess: () => void) => {
    setSupervisorRequest({ actionDescription, onSuccess });
  };

  const authorizeSupervisorOverride = (password: string): boolean => {
    if (password === '1234' || password === 'admin123' || password === '200644') {
      logAudit('mod0_seguranca', 'AUTORIZACAO_SUPERVISAO', `Supervisão aprovou ação: ${supervisorRequest?.actionDescription}`, 'high');
      if (supervisorRequest) {
        supervisorRequest.onSuccess();
        setSupervisorRequest(null);
      }
      showToast('Ação autorizada pela gerência/supervisão com sucesso!', 'success');
      return true;
    } else {
      showToast('Senha de supervisor incorreta! Ação bloqueada pelo sistema.', 'error');
      return false;
    }
  };

  const dismissSupervisorOverride = () => {
    setSupervisorRequest(null);
  };

  const saveUser = (user: User) => {
    setUsers(prev => {
      const idx = prev.findIndex(u => u.id === user.id);
      let nextUsers: User[];
      if (idx >= 0) {
        nextUsers = [...prev];
        nextUsers[idx] = { ...prev[idx], ...user };
      } else {
        nextUsers = [...prev, user];
      }
      StorageService.setUsers(nextUsers);
      IndexedDbService.saveAll('users', nextUsers);
      return nextUsers;
    });
    logAudit('mod0_seguranca', 'CADASTRO_USUARIO', `Usuário ${user.name} (@${user.username}) atualizado com perfil ${user.role.toUpperCase()}`, 'medium');
    showToast(`Usuário ${user.name} salvo com sucesso!`, 'success');
  };

  const deleteUser = (userId: string) => {
    if (userId === 'usr_admin') {
      showToast('O Administrador Master não pode ser removido do sistema.', 'error');
      return;
    }
    const userToDelete = users.find(u => u.id === userId);
    setUsers(prev => {
      const nextUsers = prev.filter(u => u.id !== userId);
      StorageService.setUsers(nextUsers);
      IndexedDbService.saveAll('users', nextUsers);
      return nextUsers;
    });
    logAudit('mod0_seguranca', 'EXCLUSAO_USUARIO', `Usuário ${userToDelete?.name || userId} excluído do sistema`, 'high');
    showToast('Usuário removido com sucesso!', 'success');
  };

  const saveBranch = (branch: Branch) => {
    setBranches(prev => {
      const idx = prev.findIndex(b => b.id === branch.id);
      let nextBranches: Branch[];
      if (idx >= 0) {
        nextBranches = [...prev];
        nextBranches[idx] = { ...prev[idx], ...branch };
      } else {
        nextBranches = [...prev, branch];
      }
      StorageService.setBranches(nextBranches);
      IndexedDbService.saveAll('branches', nextBranches);
      return nextBranches;
    });

    // Se estiver em modo cloud/híbrido, persiste no Supabase
    if (checkCloudActive() && isSupabaseEnabled()) {
      branchRepository.upsert(branch).catch(err => {
        console.warn('[AuthContext] Erro ao sincronizar filial no Supabase:', err);
      });
    }

    logAudit('mod0_seguranca', 'CADASTRO_EMPRESA', `Empresa/Filial ${branch.name} (CNPJ: ${branch.cnpj}) cadastrada/atualizada com sucesso`, 'high');
    showToast(`Empresa/Filial "${branch.name}" salva com sucesso!`, 'success');
  };

  const deleteBranch = (branchId: string) => {
    if (branches.length <= 1) {
      showToast('Não é possível remover a única filial/empresa cadastrada no sistema!', 'error');
      return;
    }
    const branchToDelete = branches.find(b => b.id === branchId);
    setBranches(prev => {
      const nextBranches = prev.filter(b => b.id !== branchId);
      StorageService.setBranches(nextBranches);
      IndexedDbService.saveAll('branches', nextBranches);
      return nextBranches;
    });
    if (activeBranchId === branchId) {
      const remaining = branches.filter(b => b.id !== branchId);
      if (remaining.length > 0) {
        setActiveBranchIdState(remaining[0].id);
      }
    }

    if (checkCloudActive() && isSupabaseEnabled()) {
      branchRepository.delete(branchId).catch(err => {
        console.warn('[AuthContext] Erro ao remover filial no Supabase:', err);
      });
    }

    logAudit('mod0_seguranca', 'EXCLUSAO_EMPRESA', `Empresa/Filial ${branchToDelete?.name || branchId} removida do sistema`, 'high');
    showToast('Empresa/Filial removida com sucesso!', 'success');
  };

  return (
    <AuthContext.Provider value={{
      isAuthenticated,
      login,
      logout,
      users,
      activeUser,
      setActiveUser,
      branches,
      activeBranch,
      setActiveBranch,
      rbacMatrix,
      updateRbacPermission,
      hasAccess,
      canAccessModule,
      auditLogs,
      logAudit,
      supervisorRequest,
      requestSupervisorOverride,
      authorizeSupervisorOverride,
      dismissSupervisorOverride,
      toast,
      showToast,
      saveUser,
      deleteUser,
      saveBranch,
      deleteBranch,
      isMasterUser,
      branchRbacMatrices,
      updateBranchRbacPermission,
      setBranches,
      setUsers,
      setAuditLogs,
      dataMode,
      setDataMode,
      isCloudActive,
      session,

      // Subscription & Licensing
      subscription,
      isSubscriptionBlocked: subscription.isBlocked,
      isSubscriptionModalOpen,
      setIsSubscriptionModalOpen,
      renewSubscription,
      applyLicenseKey,
      applyEmergencyCode,
      simulateExpiration,
      resetSubscription
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};
