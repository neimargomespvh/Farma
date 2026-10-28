import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  SngpcTransmission, SngpcEntry, SngpcLoss, SngpcSettings, FinancialEntry, ClinicalServiceRecord 
} from '../types/pharmacy';
import { StorageService } from '../services/storage';
import { useAuth } from './AuthContext';
import { useInventory } from './InventoryContext';
import { useSales } from './SalesContext';
import { SupabaseService } from '../services/supabaseService';
import { generateSngpcXml, validateSngpcPayload, transmitToAnvisaWebService } from '../services/sngpcXmlGenerator';
import { isCloudActive } from '../lib/dataMode';
import { isSupabaseEnabled } from '../lib/supabaseClient';
import { IndexedDbService } from '../services/indexedDbStorage';
import { financialRepository, clinicalRepository, sngpcRepository } from '../repositories';

export interface FiscalContextType {
  sngpcTransmissions: SngpcTransmission[];
  allSngpcTransmissions: SngpcTransmission[];
  sngpcEntries: SngpcEntry[];
  sngpcLosses: SngpcLoss[];
  sngpcSettings: SngpcSettings;
  saveSngpcSettings: (settings: SngpcSettings) => void;
  createSngpcTransmission: (params: { periodStart: string; periodEnd: string; notes?: string }) => Promise<SngpcTransmission | null>;
  addSngpcEntry: (entry: Omit<SngpcEntry, 'id' | 'receivedAt'>) => SngpcEntry;
  deleteSngpcEntry: (id: string) => void;
  addSngpcLoss: (loss: Omit<SngpcLoss, 'id'>) => SngpcLoss;
  deleteSngpcLoss: (id: string) => void;
  financialEntries: FinancialEntry[];
  allFinancialEntries: FinancialEntry[];
  clinicalServices: ClinicalServiceRecord[];
  allClinicalServices: ClinicalServiceRecord[];
  settings: any;
  updateSettings: (newSettings: any) => void;
  resetSystem: () => void;
  transmitSngpcXml: (transmissionId: string) => Promise<boolean>;
  addClinicalService: (record: Omit<ClinicalServiceRecord, 'id' | 'declarationNumber' | 'branchId' | 'pharmacistName' | 'pharmacistCrf'>) => ClinicalServiceRecord;
  saveFinancialEntry: (entry: FinancialEntry) => boolean;
  settleFinancialEntry: (id: string) => boolean;
  isSupabaseModalOpen: boolean;
  setIsSupabaseModalOpen: (open: boolean) => void;
  loadDataFromRemote: (data: any) => void;
  syncToSupabase: () => Promise<boolean>;
  isInstallerModalOpen: boolean;
  setIsInstallerModalOpen: (open: boolean) => void;
  isCommercialModalOpen: boolean;
  setIsCommercialModalOpen: (open: boolean) => void;
  isAndroidModalOpen: boolean;
  setIsAndroidModalOpen: (open: boolean) => void;
}

export const FiscalContext = createContext<FiscalContextType | undefined>(undefined);

export const FiscalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const auth = useAuth();
  const inventory = useInventory();
  const sales = useSales();
  const { hasAccess, activeUser, activeBranch, logAudit, showToast } = auth;
  const { products } = inventory;

  const [allSngpcTransmissions, setAllSngpcTransmissions] = useState<SngpcTransmission[]>(StorageService.getSngpcTransmissions);
  const [allSngpcEntries, setAllSngpcEntries] = useState<SngpcEntry[]>(StorageService.getSngpcEntries);
  const [allSngpcLosses, setAllSngpcLosses] = useState<SngpcLoss[]>(StorageService.getSngpcLosses);
  const [sngpcSettings, setSngpcSettingsState] = useState<SngpcSettings>(StorageService.getSngpcSettings);

  const [allFinancialEntries, setAllFinancialEntries] = useState<FinancialEntry[]>(StorageService.getFinancialEntries);
  const [allClinicalServices, setAllClinicalServices] = useState<ClinicalServiceRecord[]>(StorageService.getClinicalServices);
  const [settings, setSettingsState] = useState<any>(StorageService.getSettings);

  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [isInstallerModalOpen, setIsInstallerModalOpen] = useState(false);
  const [isCommercialModalOpen, setIsCommercialModalOpen] = useState(false);
  const [isAndroidModalOpen, setIsAndroidModalOpen] = useState(false);

  // Sincronização LocalStorage e IndexedDB
  useEffect(() => { 
    StorageService.setSngpcTransmissions(allSngpcTransmissions); 
    IndexedDbService.saveAll('sngpcTransmissions', allSngpcTransmissions);
  }, [allSngpcTransmissions]);

  useEffect(() => {
    StorageService.setSngpcEntries(allSngpcEntries);
  }, [allSngpcEntries]);

  useEffect(() => {
    StorageService.setSngpcLosses(allSngpcLosses);
  }, [allSngpcLosses]);

  useEffect(() => {
    StorageService.setSngpcSettings(sngpcSettings);
  }, [sngpcSettings]);

  useEffect(() => { 
    StorageService.setFinancialEntries(allFinancialEntries); 
    IndexedDbService.saveAll('financialEntries', allFinancialEntries);
  }, [allFinancialEntries]);

  useEffect(() => { 
    StorageService.setClinicalServices(allClinicalServices); 
    IndexedDbService.saveAll('clinicalServices', allClinicalServices);
  }, [allClinicalServices]);

  useEffect(() => { 
    StorageService.setSettings(settings); 
  }, [settings]);

  // Scoped views for the active company
  const sngpcTransmissions = allSngpcTransmissions.filter(s => !s.branchId || s.branchId === activeBranch.id);
  const sngpcEntries = allSngpcEntries.filter(e => !e.branchId || e.branchId === activeBranch.id);
  const sngpcLosses = allSngpcLosses.filter(l => !l.branchId || l.branchId === activeBranch.id);
  const financialEntries = allFinancialEntries.filter(f => !f.branchId || f.branchId === activeBranch.id);
  const clinicalServices = allClinicalServices.filter(c => !c.branchId || c.branchId === activeBranch.id);

  const saveSngpcSettings = (newSettings: SngpcSettings) => {
    setSngpcSettingsState(newSettings);
    showToast('Configurações do SNGPC atualizadas com sucesso!', 'success');
    logAudit('mod5_fiscal', 'CONFIG_SNGPC_ATUALIZADA', `Credenciais SNGPC da filial ${activeBranch.name} salvas pelo RT ${activeUser.name}`, 'medium');
  };

  const addSngpcEntry = (entryData: Omit<SngpcEntry, 'id' | 'receivedAt'>): SngpcEntry => {
    const newEntry: SngpcEntry = {
      ...entryData,
      id: `sngpc_ent_${Date.now()}`,
      branchId: entryData.branchId || activeBranch.id,
      receivedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setAllSngpcEntries(prev => [newEntry, ...prev]);
    showToast(`Entrada da NF ${newEntry.invoiceNumber} registrada para escrituração SNGPC!`, 'success');
    logAudit('mod5_fiscal', 'SNGPC_ENTRADA_REGISTRADA', `Nota Fiscal ${newEntry.invoiceNumber} registrada para o medicamento ${newEntry.productName}`, 'low');
    return newEntry;
  };

  const deleteSngpcEntry = (id: string) => {
    setAllSngpcEntries(prev => prev.filter(e => e.id !== id));
    showToast('Registro de entrada removido do SNGPC.', 'info');
  };

  const addSngpcLoss = (lossData: Omit<SngpcLoss, 'id'>): SngpcLoss => {
    const newLoss: SngpcLoss = {
      ...lossData,
      id: `sngpc_loss_${Date.now()}`,
      branchId: lossData.branchId || activeBranch.id
    };
    setAllSngpcLosses(prev => [newLoss, ...prev]);
    showToast(`Baixa sanitária de ${newLoss.productName} registrada!`, 'success');
    logAudit('mod5_fiscal', 'SNGPC_PERDA_REGISTRADA', `Baixa de ${newLoss.quantity} un de ${newLoss.productName} (Motivo: ${newLoss.reason})`, 'medium');
    return newLoss;
  };

  const deleteSngpcLoss = (id: string) => {
    setAllSngpcLosses(prev => prev.filter(l => l.id !== id));
    showToast('Registro de baixa sanitária removido.', 'info');
  };

  const createSngpcTransmission = async (params: {
    periodStart: string;
    periodEnd: string;
    notes?: string;
  }): Promise<SngpcTransmission | null> => {
    const payload = {
      branch: activeBranch,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      sales: sales.sales,
      products,
      entries: sngpcEntries,
      losses: sngpcLosses,
      transmitterCpf: sngpcSettings.transmitterCpf
    };

    const valResult = validateSngpcPayload(payload);
    if (!valResult.canTransmit && sngpcSettings.autoValidateBeforeSend) {
      const errMsgs = valResult.errors.filter(e => e.severity === 'error').map(e => e.message).join(' | ');
      showToast(`Inconsistências impeditivas encontradas: ${valResult.errors[0]?.message}`, 'error');
    }

    const { xml, hash } = await generateSngpcXml(payload);

    // Contagem de movimentações
    const controlledSales = sales.sales.filter(s => {
      const saleDate = s.timestamp.substring(0, 10);
      const inRange = saleDate >= params.periodStart && saleDate <= params.periodEnd;
      return inRange && s.status === 'concluida' && s.items.some(item => 
        ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(item.product.category)
      );
    });

    const totalOutputs = controlledSales.reduce((acc, s) => {
      return acc + s.items.filter(item => 
        ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(item.product.category)
      ).length;
    }, 0);

    const relevantEntries = sngpcEntries.filter(e => 
      e.invoiceDate >= params.periodStart && e.invoiceDate <= params.periodEnd
    );

    const relevantLosses = sngpcLosses.filter(l => 
      l.date >= params.periodStart && l.date <= params.periodEnd
    );

    const newRecord: SngpcTransmission = {
      id: `sngpc_${Date.now()}`,
      branchId: activeBranch.id,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      generationDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      totalEntries: relevantEntries.length,
      totalOutputs,
      totalLosses: relevantLosses.length,
      xmlHash: hash,
      xmlContent: xml,
      status: valResult.canTransmit ? 'validado' : 'pendente',
      daysRemainingToDeadline: Math.max(0, 7 - Math.floor((Date.now() - new Date(params.periodEnd).getTime()) / (1000 * 3600 * 24))),
      pharmacistResponsible: sngpcSettings.technicalResponsible || activeBranch.pharmacistResponsible || activeUser.name,
      crf: sngpcSettings.crf ? `CRF-${sngpcSettings.crfUf} ${sngpcSettings.crf}` : activeBranch.crf || 'CRF-SP 48.912',
      validationErrors: valResult.errors.map(e => e.message),
      notes: params.notes
    };

    setAllSngpcTransmissions(prev => [newRecord, ...prev]);

    if (isCloudActive() && isSupabaseEnabled()) {
      sngpcRepository.upsert(newRecord).catch(err => {
        console.warn('[FiscalContext] Erro ao gravar nova transmissão no Supabase:', err);
      });
    }

    logAudit('mod5_fiscal', 'SNGPC_LOTE_GERADO', `Novo lote de escrituração SNGPC gerado para o período ${newRecord.periodStart} a ${newRecord.periodEnd} (Hash: ${hash.substring(0, 16)}...)`, 'medium');
    showToast(`Escrituração SNGPC criada (${newRecord.periodStart} a ${newRecord.periodEnd})!`, 'success');
    return newRecord;
  };

  const transmitSngpcXml = async (transmissionId: string): Promise<boolean> => {
    if (!hasAccess('mod5_fiscal', 'approve')) {
      showToast('Apenas o Farmacêutico Responsável (CRF) pode transmitir o SNGPC!', 'error');
      return false;
    }

    const item = allSngpcTransmissions.find(s => s.id === transmissionId);
    if (!item) return false;

    // Gerar XML e Hash atualizados
    const payload = {
      branch: activeBranch,
      periodStart: item.periodStart,
      periodEnd: item.periodEnd,
      sales: sales.sales,
      products,
      entries: sngpcEntries,
      losses: sngpcLosses,
      transmitterCpf: sngpcSettings.transmitterCpf
    };

    const valResult = validateSngpcPayload(payload);
    if (!valResult.canTransmit && sngpcSettings.autoValidateBeforeSend) {
      showToast(`Impossível transmitir: ${valResult.errors[0]?.message}`, 'error');
      return false;
    }

    const { xml, hash } = await generateSngpcXml(payload);

    // Chamar Webservice ANVISA
    const anvisaResponse = await transmitToAnvisaWebService({
      xml,
      hash,
      branchCnpj: activeBranch.cnpj,
      transmitterCpf: sngpcSettings.transmitterCpf,
      environment: sngpcSettings.anvisaEnvironment
    });

    const receipt = anvisaResponse.receiptNumber;
    const protocol = anvisaResponse.protocolNumber;
    const transDate = new Date().toISOString().replace('T', ' ').substring(0, 16);

    setAllSngpcTransmissions(prev => prev.map(s => {
      if (s.id === transmissionId) {
        return {
          ...s,
          xmlHash: hash,
          xmlContent: xml,
          anvisaReceipt: receipt,
          transmissionProtocol: protocol,
          transmissionDate: transDate,
          status: 'transmitido_sucesso',
          validationErrors: []
        };
      }
      return s;
    }));

    if (isCloudActive() && isSupabaseEnabled()) {
      sngpcRepository.updateReceipt(transmissionId, receipt, hash).catch(err => {
        console.warn('[FiscalContext] Aviso ao registrar transmissão SNGPC no Supabase:', err);
      });
    }

    logAudit('mod5_fiscal', 'SNGPC_TRANSMITIDO', `Escrituração transmitida e homologada na ANVISA (${activeBranch.name}). Protocolo: ${protocol} · Recibo: ${receipt} (Hash: ${hash.substring(0, 16)}...)`, 'high');
    showToast(`Arquivo SNGPC transmitido com sucesso à ANVISA! Protocolo: ${protocol} · Recibo: ${receipt}`, 'success');
    return true;
  };

  const addClinicalService = (recordData: Omit<ClinicalServiceRecord, 'id' | 'declarationNumber' | 'branchId' | 'pharmacistName' | 'pharmacistCrf'>): ClinicalServiceRecord => {
    const newRecord: ClinicalServiceRecord = {
      ...recordData,
      id: `clin_${Date.now()}`,
      declarationNumber: `DAF-${Math.floor(100000 + Math.random() * 900000)}`,
      branchId: activeBranch.id,
      pharmacistName: activeUser.name,
      pharmacistCrf: activeUser.crf || 'CRF-SP 48.912'
    };

    setAllClinicalServices(prev => [newRecord, ...prev]);

    if (isCloudActive() && isSupabaseEnabled()) {
      clinicalRepository.create(newRecord).catch(err => {
        console.warn('[FiscalContext] Aviso ao gravar atendimento clínico no Supabase:', err);
      });
    }

    logAudit('mod8_servicos', 'DECLARACAO_SERVICO_EMITIDA', `Declaração de Serviço Farmacêutico emitida na empresa ${activeBranch.name} para o paciente ${newRecord.patientName} (${newRecord.serviceType})`, 'low');
    showToast(`Declaração de Serviço ${newRecord.declarationNumber} gerada com sucesso!`, 'success');
    return newRecord;
  };

  const saveFinancialEntry = (entry: FinancialEntry): boolean => {
    if (!hasAccess('mod6_financeiro', 'create')) {
      showToast('Acesso negado: Perfil sem permissão no módulo financeiro!', 'error');
      return false;
    }

    const entryToSave: FinancialEntry = {
      ...entry,
      branchId: entry.branchId || activeBranch.id
    };

    setAllFinancialEntries(prev => {
      const idx = prev.findIndex(f => f.id === entryToSave.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = entryToSave;
        return copy;
      }
      return [entryToSave, ...prev];
    });

    if (isCloudActive() && isSupabaseEnabled()) {
      financialRepository.upsert(entryToSave).catch(err => {
        console.warn('[FiscalContext] Aviso ao gravar lançamento no Supabase:', err);
      });
    }

    logAudit('mod6_financeiro', 'LANCAMENTO_FINANCEIRO', `Lançamento ${entryToSave.description} - R$ ${entryToSave.amount.toFixed(2)} (${entryToSave.type}) na empresa ${activeBranch.name}`, 'medium');
    showToast('Lançamento financeiro gravado com sucesso!', 'success');
    return true;
  };

  const settleFinancialEntry = (id: string): boolean => {
    if (!hasAccess('mod6_financeiro', 'edit')) {
      showToast('Acesso negado para liquidar títulos financeiros!', 'error');
      return false;
    }

    setAllFinancialEntries(prev => prev.map(f => {
      if (f.id === id) {
        return {
          ...f,
          status: 'pago',
          paymentDate: new Date().toISOString().substring(0, 10)
        };
      }
      return f;
    }));

    if (isCloudActive() && isSupabaseEnabled()) {
      financialRepository.settle(id).catch(err => {
        console.warn('[FiscalContext] Aviso ao liquidar título no Supabase:', err);
      });
    }

    logAudit('mod6_financeiro', 'TITULO_LIQUIDADO', `Título ${id} liquidado no fluxo de caixa da empresa ${activeBranch.name}`, 'medium');
    showToast('Título liquidado e conciliado com sucesso!', 'success');
    return true;
  };

  const updateSettings = (newSettings: any) => {
    setSettingsState(newSettings);
    logAudit('mod10_utilitarios', 'CONFIGURACOES_ATUALIZADAS', 'Parâmetros fiscais e do sistema alterados', 'high');
    showToast('Configurações do sistema atualizadas!', 'success');
  };

  const resetSystem = () => {
    StorageService.resetAllData();
    window.location.reload();
  };

  const loadDataFromRemote = (data: any) => {
    if (data.branches && Array.isArray(data.branches)) {
      auth.setBranches(data.branches);
      StorageService.setBranches(data.branches);
    }
    if (data.users && Array.isArray(data.users)) {
      auth.setUsers(data.users);
      StorageService.setUsers(data.users);
    }
    if (data.products && Array.isArray(data.products)) {
      inventory.setProducts(data.products);
      StorageService.setProducts(data.products);
    }
    if (data.clients && Array.isArray(data.clients)) {
      sales.setClients(data.clients);
      StorageService.setClients(data.clients);
    }
    if (data.sales && Array.isArray(data.sales)) {
      sales.setSales(data.sales);
      StorageService.setSales(data.sales);
    }
    if (data.financialEntries && Array.isArray(data.financialEntries)) {
      setAllFinancialEntries(data.financialEntries);
      StorageService.setFinancialEntries(data.financialEntries);
    }
    if (data.sngpcTransmissions && Array.isArray(data.sngpcTransmissions)) {
      setAllSngpcTransmissions(data.sngpcTransmissions);
      StorageService.setSngpcTransmissions(data.sngpcTransmissions);
    }
    if (data.clinicalServices && Array.isArray(data.clinicalServices)) {
      setAllClinicalServices(data.clinicalServices);
      StorageService.setClinicalServices(data.clinicalServices);
    }
  };

  const syncToSupabase = async (): Promise<boolean> => {
    try {
      const fullSnapshot = {
        branches: auth.branches,
        users: auth.users,
        products: inventory.allProducts,
        clients: sales.allClients,
        sales: sales.allSales,
        financialEntries: allFinancialEntries,
        sngpcTransmissions: allSngpcTransmissions,
        clinicalServices: allClinicalServices
      };
      const success = await SupabaseService.pushLocalData(fullSnapshot);
      if (success) {
        showToast('Backup e sincronização completa com Supabase PostgreSQL concluídos!', 'success');
        logAudit('mod10_utilitarios', 'SYNC_SUPABASE_SUCESSO', 'Sincronização manual executada pelo painel', 'low');
        return true;
      } else {
        showToast('Erro ao sincronizar com Supabase PostgreSQL. Verifique credenciais.', 'error');
        return false;
      }
    } catch (e: any) {
      showToast(`Falha de conexão com Supabase: ${e.message}`, 'error');
      return false;
    }
  };

  return (
    <FiscalContext.Provider value={{
      sngpcTransmissions,
      allSngpcTransmissions,
      sngpcEntries,
      sngpcLosses,
      sngpcSettings,
      saveSngpcSettings,
      createSngpcTransmission,
      addSngpcEntry,
      deleteSngpcEntry,
      addSngpcLoss,
      deleteSngpcLoss,
      financialEntries,
      allFinancialEntries,
      clinicalServices,
      allClinicalServices,
      settings,
      updateSettings,
      resetSystem,
      transmitSngpcXml,
      addClinicalService,
      saveFinancialEntry,
      settleFinancialEntry,
      isSupabaseModalOpen,
      setIsSupabaseModalOpen,
      loadDataFromRemote,
      syncToSupabase,
      isInstallerModalOpen,
      setIsInstallerModalOpen,
      isCommercialModalOpen,
      setIsCommercialModalOpen,
      isAndroidModalOpen,
      setIsAndroidModalOpen
    }}>
      {children}
    </FiscalContext.Provider>
  );
};

export const useFiscal = () => {
  const context = useContext(FiscalContext);
  if (!context) {
    throw new Error('useFiscal deve ser usado dentro de um FiscalProvider');
  }
  return context;
};
