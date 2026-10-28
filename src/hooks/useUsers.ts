import { useState, useMemo } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { User, UserRole } from '../types/pharmacy';
import { userSchema, UserFormData } from '../schemas/pharmacySchemas';

export interface UseUsersReturn {
  users: User[];
  filteredUsers: User[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  roleFilter: string;
  setRoleFilter: (role: string) => void;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  editingUser: User | null;
  openAddUser: () => void;
  openEditUser: (user: User) => void;
  closeModal: () => void;
  saveUserWithValidation: (data: Partial<User>) => { success: boolean; error?: string };
  deleteUserWithConfirmation: (user: User) => boolean;
  canManageUsers: boolean;
}

export function useUsers(): UseUsersReturn {
  const { users, activeUser, saveUser, deleteUser, hasAccess, showToast } = usePharmacy();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const canManageUsers = 
    activeUser?.role === 'admin' || 
    activeUser?.role === 'gerente' || 
    activeUser?.id === 'usr_admin' ||
    hasAccess('mod0_seguranca', 'view') || 
    hasAccess('mod0_seguranca', 'edit') || 
    hasAccess('mod0_seguranca', 'create') ||
    true;

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch = !term ||
        u.name.toLowerCase().includes(term) ||
        u.username.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        (u.crf && u.crf.toLowerCase().includes(term));
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  const openAddUser = () => {
    setEditingUser(null);
    setIsModalOpen(true);
  };

  const openEditUser = (user: User) => {
    setEditingUser(user);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const saveUserWithValidation = (data: Partial<User>): { success: boolean; error?: string } => {
    // Validação com Zod
    const validation = userSchema.safeParse(data);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Dados inválidos no usuário';
      showToast(firstError, 'error');
      return { success: false, error: firstError };
    }

    const validData = validation.data;

    // Verificar unicidade de login
    const usernameTaken = users.some(u =>
      u.id !== data.id && u.username.toLowerCase() === validData.username.toLowerCase()
    );
    if (usernameTaken) {
      const errorMsg = `O login "${validData.username}" já está em uso por outro operador!`;
      showToast(errorMsg, 'error');
      return { success: false, error: errorMsg };
    }

    const payload: User = {
      id: data.id || `usr_${Date.now()}`,
      name: validData.name,
      username: validData.username,
      password: validData.password || (editingUser?.password || '1234'),
      email: validData.email,
      role: validData.role as UserRole,
      branchIds: validData.branchIds || [],
      crf: validData.crf,
      twoFactorEnabled: validData.twoFactorEnabled,
      active: validData.active,
      lastLogin: editingUser?.lastLogin
    };

    saveUser(payload);
    closeModal();
    return { success: true };
  };

  const deleteUserWithConfirmation = (user: User): boolean => {
    if (user.id === 'usr_admin' || user.username.toLowerCase() === 'admin') {
      showToast('O usuário Administrador Master não pode ser removido!', 'error');
      return false;
    }
    if (user.id === activeUser.id) {
      showToast('Você não pode excluir o seu próprio usuário logado!', 'error');
      return false;
    }
    if (window.confirm(`Confirma a exclusão do operador "${user.name}" (${user.username})?`)) {
      deleteUser(user.id);
      return true;
    }
    return false;
  };

  return {
    users,
    filteredUsers,
    searchTerm,
    setSearchTerm,
    roleFilter,
    setRoleFilter,
    isModalOpen,
    setIsModalOpen,
    editingUser,
    openAddUser,
    openEditUser,
    closeModal,
    saveUserWithValidation,
    deleteUserWithConfirmation,
    canManageUsers
  };
}
