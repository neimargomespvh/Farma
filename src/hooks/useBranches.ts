import { useState, useMemo } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { Branch } from '../types/pharmacy';
import { branchSchema } from '../schemas/pharmacySchemas';

export interface UseBranchesReturn {
  branches: Branch[];
  activeBranch: Branch;
  setActiveBranch: (branch: Branch) => void;
  filteredBranches: Branch[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  editingBranch: Branch | null;
  openAddBranch: () => void;
  openEditBranch: (branch: Branch) => void;
  closeModal: () => void;
  saveBranchWithValidation: (data: Partial<Branch>) => { success: boolean; error?: string };
  deleteBranchWithConfirmation: (branch: Branch) => boolean;
  canManageBranches: boolean;
  isMasterUser: boolean;
}

export function useBranches(): UseBranchesReturn {
  const { branches, activeBranch, setActiveBranch, saveBranch, deleteBranch, activeUser, isMasterUser, showToast } = usePharmacy();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  const canManageBranches = isMasterUser || activeUser.role === 'admin';

  const filteredBranches = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return branches;
    return branches.filter(b =>
      b.name.toLowerCase().includes(term) ||
      b.code.toLowerCase().includes(term) ||
      b.cnpj.toLowerCase().includes(term) ||
      b.city.toLowerCase().includes(term) ||
      b.state.toLowerCase().includes(term) ||
      b.pharmacistResponsible.toLowerCase().includes(term)
    );
  }, [branches, searchTerm]);

  const openAddBranch = () => {
    setEditingBranch(null);
    setIsModalOpen(true);
  };

  const openEditBranch = (branch: Branch) => {
    setEditingBranch(branch);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingBranch(null);
  };

  const saveBranchWithValidation = (data: Partial<Branch>): { success: boolean; error?: string } => {
    const validation = branchSchema.safeParse(data);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Dados inválidos na filial';
      showToast(firstError, 'error');
      return { success: false, error: firstError };
    }

    const validData = validation.data;

    // Verificar código duplicado
    const codeTaken = branches.some(b =>
      b.id !== data.id && b.code.toLowerCase() === validData.code.toLowerCase()
    );
    if (codeTaken) {
      const err = `O código de filial "${validData.code}" já está cadastrado em outra filial!`;
      showToast(err, 'error');
      return { success: false, error: err };
    }

    const payload: Branch = {
      id: data.id || `filial_${Date.now()}`,
      code: validData.code.toUpperCase(),
      name: validData.name,
      cnpj: validData.cnpj,
      address: validData.address,
      city: validData.city,
      state: validData.state.toUpperCase(),
      phone: validData.phone,
      pharmacistResponsible: validData.pharmacistResponsible,
      crf: validData.crf
    };

    saveBranch(payload);
    closeModal();
    return { success: true };
  };

  const deleteBranchWithConfirmation = (branch: Branch): boolean => {
    if (branches.length <= 1) {
      showToast('O sistema deve possuir pelo menos 1 empresa/filial cadastrada!', 'error');
      return false;
    }
    if (branch.id === activeBranch.id) {
      showToast('Não é possível excluir a empresa que está atualmente ativa na sessão!', 'error');
      return false;
    }
    if (window.confirm(`Deseja remover a empresa/filial "${branch.name}" (CNPJ: ${branch.cnpj})?`)) {
      deleteBranch(branch.id);
      return true;
    }
    return false;
  };

  return {
    branches,
    activeBranch,
    setActiveBranch,
    filteredBranches,
    searchTerm,
    setSearchTerm,
    isModalOpen,
    setIsModalOpen,
    editingBranch,
    openAddBranch,
    openEditBranch,
    closeModal,
    saveBranchWithValidation,
    deleteBranchWithConfirmation,
    canManageBranches,
    isMasterUser
  };
}
