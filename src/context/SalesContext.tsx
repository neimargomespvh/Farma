import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  Sale, CashierSession, Client, Prescriber, PBMPlan 
} from '../types/pharmacy';
import { StorageService } from '../services/storage';
import { useAuth } from './AuthContext';
import { useInventory } from './InventoryContext';
import { clientSchema } from '../schemas/pharmacySchemas';
import { offlineSyncService } from '../services/offlineSync';
import { isCloudActive } from '../lib/dataMode';
import { isSupabaseEnabled } from '../lib/supabaseClient';
import { IndexedDbService } from '../services/indexedDbStorage';
import { saleRepository, clientRepository, cashierRepository } from '../repositories';

export interface SalesContextType {
  sales: Sale[];
  allSales: Sale[];
  cashierSessions: CashierSession[];
  activeCashierSession?: CashierSession;
  clients: Client[];
  allClients: Client[];
  prescribers: Prescriber[];
  pbms: PBMPlan[];
  openCashier: (terminal: string, initialCash: number) => boolean;
  closeCashier: (finalCountedCash: number) => boolean;
  recordCashierMovement: (type: 'sangria' | 'suprimento', amount: number, reason: string) => boolean;
  processSale: (sale: Omit<Sale, 'id' | 'code' | 'timestamp' | 'operatorId' | 'operatorName' | 'branchId'>) => Sale | null;
  cancelSale: (saleId: string, reason: string) => boolean;
  saveClient: (client: Client) => boolean;
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
  setClients: React.Dispatch<React.SetStateAction<Client[]>>;
  setPrescribers: React.Dispatch<React.SetStateAction<Prescriber[]>>;
  setPbms: React.Dispatch<React.SetStateAction<PBMPlan[]>>;
  setCashierSessions: React.Dispatch<React.SetStateAction<CashierSession[]>>;
}

export const SalesContext = createContext<SalesContextType | undefined>(undefined);

export const SalesProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { hasAccess, activeUser, activeBranch, logAudit, showToast } = useAuth();
  const { setProducts } = useInventory();

  const [allSales, setAllSales] = useState<Sale[]>(StorageService.getSales);
  const [allCashierSessions, setAllCashierSessions] = useState<CashierSession[]>(StorageService.getCashierSessions);
  const [allClients, setAllClients] = useState<Client[]>(StorageService.getClients);
  const [prescribers, setPrescribers] = useState<Prescriber[]>(StorageService.getPrescribers);
  const [pbms, setPbms] = useState<PBMPlan[]>(StorageService.getPBMs);

  // Sincronização com LocalStorage e IndexedDB
  useEffect(() => { 
    StorageService.setSales(allSales); 
    IndexedDbService.saveAll('sales', allSales);
  }, [allSales]);

  useEffect(() => { 
    StorageService.setCashierSessions(allCashierSessions); 
    IndexedDbService.saveAll('cashierSessions', allCashierSessions);
  }, [allCashierSessions]);

  useEffect(() => { 
    StorageService.setClients(allClients); 
    IndexedDbService.saveAll('clients', allClients);
  }, [allClients]);

  useEffect(() => { 
    StorageService.setPrescribers(prescribers); 
  }, [prescribers]);

  useEffect(() => { 
    StorageService.setPBMs(pbms); 
    IndexedDbService.saveAll('pbms', pbms);
  }, [pbms]);

  // Scoped views for the active company/filial
  const sales = allSales.filter(s => !s.branchId || s.branchId === activeBranch.id);
  const cashierSessions = allCashierSessions.filter(c => !c.branchId || c.branchId === activeBranch.id);
  const clients = allClients.filter(c => !c.branchId || c.branchId === activeBranch.id);
  const activeCashierSession = allCashierSessions.find(s => s.branchId === activeBranch.id && s.status === 'aberto');

  const openCashier = (terminal: string, initialCash: number): boolean => {
    if (!hasAccess('mod2_pdv', 'create')) {
      showToast('Acesso negado para abertura de frente de caixa!', 'error');
      return false;
    }

    const newSession: CashierSession = {
      id: `cx_${Date.now()}`,
      branchId: activeBranch.id,
      terminalNumber: terminal,
      operatorId: activeUser.id,
      operatorName: activeUser.name,
      openedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      initialCash,
      cashSales: 0,
      pixSales: 0,
      cardSales: 0,
      convenioSales: 0,
      bleedAmount: 0,
      supplyAmount: 0,
      status: 'aberto'
    };

    setAllCashierSessions(prev => [newSession, ...prev]);
    offlineSyncService.enqueue({ entityType: 'cashier', action: 'create', payload: newSession });

    // Se estiver em modo nuvem/híbrido com Supabase, cria na nuvem
    if (isCloudActive() && isSupabaseEnabled()) {
      cashierRepository.openSession({
        branchId: newSession.branchId,
        terminalNumber: newSession.terminalNumber,
        operatorId: newSession.operatorId,
        operatorName: newSession.operatorName,
        initialCash: newSession.initialCash
      }).catch(err => {
        console.warn('[SalesContext] Aviso ao abrir sessão de caixa no Supabase:', err);
      });
    }

    logAudit('mod2_pdv', 'ABERTURA_CAIXA', `Caixa aberto por ${activeUser.name} no terminal ${terminal}. Fundo inicial: R$ ${initialCash.toFixed(2)}`, 'medium');
    showToast(`Caixa ${terminal} aberto com sucesso!`, 'success');
    return true;
  };

  const closeCashier = (finalCountedCash: number): boolean => {
    if (!activeCashierSession) {
      showToast('Nenhum caixa aberto nesta filial!', 'error');
      return false;
    }

    const expectedCash = activeCashierSession.initialCash + activeCashierSession.cashSales + activeCashierSession.supplyAmount - activeCashierSession.bleedAmount;
    const discrepancy = finalCountedCash - expectedCash;

    setAllCashierSessions(prev => prev.map(s => {
      if (s.id === activeCashierSession.id) {
        return {
          ...s,
          closedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
          finalCountedCash,
          discrepancy,
          status: 'fechado'
        };
      }
      return s;
    }));

    if (isCloudActive() && isSupabaseEnabled()) {
      cashierRepository.closeSession(activeCashierSession.id, finalCountedCash).catch(err => {
        console.warn('[SalesContext] Aviso ao fechar caixa no Supabase:', err);
      });
    }

    logAudit('mod2_pdv', 'FECHAMENTO_CAIXA', `Caixa fechado. Contagem: R$ ${finalCountedCash.toFixed(2)} | Diferença: R$ ${discrepancy.toFixed(2)}`, discrepancy !== 0 ? 'high' : 'medium');
    showToast(`Caixa encerrado com sucesso. Diferença apurada: R$ ${discrepancy.toFixed(2)}`, 'info');
    return true;
  };

  const recordCashierMovement = (type: 'sangria' | 'suprimento', amount: number, reason: string): boolean => {
    if (!activeCashierSession) {
      showToast('Abra o caixa antes de realizar sangria ou suprimento!', 'error');
      return false;
    }

    setAllCashierSessions(prev => prev.map(s => {
      if (s.id === activeCashierSession.id) {
        return {
          ...s,
          bleedAmount: type === 'sangria' ? s.bleedAmount + amount : s.bleedAmount,
          supplyAmount: type === 'suprimento' ? s.supplyAmount + amount : s.supplyAmount
        };
      }
      return s;
    }));

    logAudit('mod2_pdv', type.toUpperCase(), `${type === 'sangria' ? 'Sangria retirada' : 'Suprimento injetado'}: R$ ${amount.toFixed(2)}. Motivo: ${reason}`, 'medium');
    showToast(`${type === 'sangria' ? 'Sangria' : 'Suprimento'} registrado no caixa!`, 'success');
    return true;
  };

  const processSale = (saleData: Omit<Sale, 'id' | 'code' | 'timestamp' | 'operatorId' | 'operatorName' | 'branchId'>): Sale | null => {
    if (!hasAccess('mod2_pdv', 'create')) {
      showToast('Acesso negado: Perfil sem permissão para efetuar vendas!', 'error');
      return null;
    }

    const saleId = `sale_${Date.now()}`;
    const code = `VND-${Math.floor(100000 + Math.random() * 900000)}`;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const uf = '35'; // SP
    const aamm = '2610';
    const cnpjClean = activeBranch.cnpj.replace(/\D/g, '');
    const mod = '65'; // NFC-e
    const serie = '001';
    const nNf = Math.floor(100000000 + Math.random() * 900000000).toString();
    const tpEmis = '1';
    const cNf = Math.floor(10000000 + Math.random() * 90000000).toString();
    const cDv = '4';
    const nfceKey = `${uf}${aamm}${cnpjClean}${mod}${serie}${nNf}${tpEmis}${cNf}${cDv}`;

    const newSale: Sale = {
      ...saleData,
      id: saleId,
      code,
      timestamp,
      branchId: activeBranch.id,
      operatorId: activeUser.id,
      operatorName: activeUser.name,
      nfceNumber: nNf.substring(0, 6),
      nfceAccessKey: nfceKey,
      nfceQrCodeUrl: `https://www.nfce.fazenda.sp.gov.br/qrcode?p=${nfceKey}|2|1|1|CSC00001`
    };

    // Baixa de estoque nos lotes (PEPS)
    setProducts(prev => {
      const copy = [...prev];
      newSale.items.forEach(item => {
        const prod = copy.find(p => p.id === item.product.id);
        if (prod) {
          let remainingToDeduct = item.quantity;
          prod.batches.sort((a, b) => new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime());

          for (const batch of prod.batches) {
            if (item.selectedBatch && batch.batchNumber !== item.selectedBatch) {
              continue;
            }
            if (batch.quantity >= remainingToDeduct) {
              batch.quantity -= remainingToDeduct;
              remainingToDeduct = 0;
              break;
            } else {
              remainingToDeduct -= batch.quantity;
              batch.quantity = 0;
            }
          }
          prod.currentStock = prod.batches.reduce((sum, b) => sum + b.quantity, 0);
        }
      });
      return copy;
    });

    // Atualização de totais da sessão de caixa
    if (activeCashierSession) {
      setAllCashierSessions(prev => prev.map(s => {
        if (s.id === activeCashierSession.id) {
          return {
            ...s,
            cashSales: saleData.paymentMethod === 'dinheiro' ? s.cashSales + saleData.total : s.cashSales,
            pixSales: saleData.paymentMethod === 'pix' ? s.pixSales + saleData.total : s.pixSales,
            cardSales: ['cartao_credito', 'cartao_debito'].includes(saleData.paymentMethod) ? s.cardSales + saleData.total : s.cardSales,
            convenioSales: ['convenio', 'farmacia_popular'].includes(saleData.paymentMethod) ? s.convenioSales + saleData.total : s.convenioSales
          };
        }
        return s;
      }));
    }

    // Pontos de fidelidade / cashback
    if (saleData.clientId) {
      setAllClients(prev => prev.map(c => {
        if (c.id === saleData.clientId) {
          const pointsEarned = Math.floor(saleData.total);
          const cashbackEarned = +(saleData.total * 0.03).toFixed(2);
          return {
            ...c,
            loyaltyPoints: c.loyaltyPoints + pointsEarned,
            cashbackBalance: +(c.cashbackBalance + cashbackEarned).toFixed(2),
            lastPurchaseDate: new Date().toISOString().substring(0, 10)
          };
        }
        return c;
      }));
    }

    setAllSales(prev => [newSale, ...prev]);

    // Enfileirar no OfflineSync para sincronização resiliente
    offlineSyncService.enqueue({ entityType: 'sale', action: 'create', payload: newSale });

    // Gravação direta no Supabase Cloud se ativo
    if (isCloudActive() && isSupabaseEnabled()) {
      saleRepository.recordSale(newSale, { decrementStock: false }).catch(err => {
        console.warn('[SalesContext] Falha ao gravar venda no Supabase (já enfileirada no offlineSync):', err?.message);
      });
    }

    const controlledNotice = saleData.controlledData ? ` [Controlado SNGPC: Receita ${saleData.controlledData.prescriptionNumber} / CRM ${saleData.controlledData.prescriberCrm}]` : '';
    logAudit('mod2_pdv', 'VENDA_CONCLUIDA', `Venda ${code} realizada no valor de R$ ${saleData.total.toFixed(2)} (${saleData.paymentMethod})${controlledNotice}`, saleData.controlledData ? 'high' : 'low');

    showToast(`Venda ${code} finalizada com sucesso! NFC-e emitida.`, 'success');
    return newSale;
  };

  const cancelSale = (saleId: string, reason: string): boolean => {
    if (!hasAccess('mod2_pdv', 'delete')) {
      showToast('Apenas Gerente ou Administrador pode cancelar cupons de venda!', 'error');
      return false;
    }

    const sale = allSales.find(s => s.id === saleId);
    if (!sale) return false;

    // Estorna estoque
    setProducts(prev => {
      const copy = [...prev];
      sale.items.forEach(item => {
        const prod = copy.find(p => p.id === item.product.id);
        if (prod && prod.batches.length > 0) {
          prod.batches[0].quantity += item.quantity;
          prod.currentStock += item.quantity;
        }
      });
      return copy;
    });

    setAllSales(prev => prev.map(s => {
      if (s.id === saleId) {
        return { ...s, status: 'cancelada' };
      }
      return s;
    }));

    offlineSyncService.enqueue({ entityType: 'sale', action: 'update', payload: { id: saleId, status: 'cancelada', reason } });

    // Cancelamento no Supabase Cloud
    if (isCloudActive() && isSupabaseEnabled()) {
      saleRepository.cancelSale(saleId, reason, activeUser.name).catch(err => {
        console.warn('[SalesContext] Erro ao cancelar venda no Supabase:', err);
      });
    }

    logAudit('mod2_pdv', 'VENDA_CANCELADA', `Cupom de venda ${sale.code} CANCELADO. Motivo: ${reason}`, 'critical');
    showToast(`Venda ${sale.code} cancelada e produtos estornados ao estoque.`, 'warning');
    return true;
  };

  const saveClient = (client: Client): boolean => {
    const isNew = !allClients.some(c => c.id === client.id);
    const requiredAction = isNew ? 'create' : 'edit';
    if (!hasAccess('mod1_cadastros', requiredAction)) {
      showToast(`Acesso negado: Perfil não tem permissão para cadastrar clientes!`, 'error');
      return false;
    }

    // Associa à filial ativa se não possuir
    const clientToSave: Client = {
      ...client,
      branchId: client.branchId || activeBranch.id
    };

    // Validação Zod
    const validation = clientSchema.safeParse(clientToSave);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Dados inválidos no cliente';
      showToast(`Validação Zod: ${firstError}`, 'error');
      return false;
    }

    setAllClients(prev => {
      const idx = prev.findIndex(c => c.id === clientToSave.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = clientToSave;
        return copy;
      }
      return [...prev, clientToSave];
    });

    offlineSyncService.enqueue({ entityType: 'client', action: isNew ? 'create' : 'update', payload: clientToSave });

    // Supabase Cloud client repository
    if (isCloudActive() && isSupabaseEnabled()) {
      clientRepository.upsert(clientToSave).catch(err => {
        console.warn('[SalesContext] Erro ao sincronizar cliente no Supabase:', err);
      });
    }

    logAudit('mod1_cadastros', isNew ? 'CLIENTE_CADASTRADO' : 'CLIENTE_ATUALIZADO', `${clientToSave.name} (CPF: ${clientToSave.cpf}) - Empresa: ${activeBranch.name}`, 'low');
    showToast(`Cliente ${clientToSave.name} salvo na empresa ${activeBranch.name}!`, 'success');
    return true;
  };

  return (
    <SalesContext.Provider value={{
      sales,
      allSales,
      cashierSessions,
      activeCashierSession,
      clients,
      allClients,
      prescribers,
      pbms,
      openCashier,
      closeCashier,
      recordCashierMovement,
      processSale,
      cancelSale,
      saveClient,
      setSales: setAllSales,
      setClients: setAllClients,
      setPrescribers,
      setPbms,
      setCashierSessions: setAllCashierSessions
    }}>
      {children}
    </SalesContext.Provider>
  );
};

export const useSales = () => {
  const context = useContext(SalesContext);
  if (!context) {
    throw new Error('useSales deve ser usado dentro de um SalesProvider');
  }
  return context;
};
