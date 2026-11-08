/**
 * Facade Unificado do FarmaCore ERP
 * Composição modular de sub-contextos:
 * - AuthContext: Autenticação, RBAC, auditoria imutável, supervisor override
 * - InventoryContext: Produtos, PEPS/FIFO, entrada XML, inventário físico
 * - SalesContext: PDV, caixa, vendas, clientes, convênios, fidelidade
 * - FiscalContext: SNGPC Anvisa, declarações clínicas RDC 44, financeiro, sync Supabase
 */

import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { 
  User, Branch, Product, Client, Prescriber, Supplier, PBMPlan, 
  AuditLog, CashierSession, SngpcTransmission, SngpcEntry, SngpcLoss, SngpcSettings, FinancialEntry, 
  ClinicalServiceRecord, StockTransfer, PurchaseOrder, Sale, 
  UserRole, ModuleId, PermissionAction, RolePermissions, SubscriptionInfo 
} from '../types/pharmacy';

import { AuthProvider, useAuth, SupervisorRequest } from './AuthContext';
import { InventoryProvider, useInventory } from './InventoryContext';
import { SalesProvider, useSales } from './SalesContext';
import { FiscalProvider, useFiscal } from './FiscalContext';
import { offlineSyncService } from '../services/offlineSync';
import { isSupabaseEnabled } from '../lib/supabaseClient';
import { saleRepository, clientRepository, auditRepository } from '../repositories';

export { useAuth } from './AuthContext';
export { useInventory } from './InventoryContext';
export { useSales } from './SalesContext';
export { useFiscal } from './FiscalContext';

export interface PharmacyContextType {
  // Authentication & RBAC
  isAuthenticated: boolean;
  login: (username: string, password: string, totpCode?: string) => Promise<boolean> | boolean;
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
  saveUser: (user: User) => void;
  deleteUser: (userId: string) => void;
  saveBranch: (branch: Branch) => void;
  deleteBranch: (branchId: string) => void;
  isMasterUser: boolean;
  branchRbacMatrices: Record<string, Record<UserRole, RolePermissions>>;
  updateBranchRbacPermission: (branchId: string, role: UserRole, moduleId: ModuleId, action: PermissionAction, allowed: boolean) => void;
  dataMode: import('../lib/dataMode').DataMode;
  setDataMode: (mode: import('../lib/dataMode').DataMode) => void;
  isCloudActive: boolean;
  session?: any;
  
  // Data State (active branch scoped)
  products: Product[];
  allProducts: Product[];
  clients: Client[];
  allClients: Client[];
  prescribers: Prescriber[];
  suppliers: Supplier[];
  pbms: PBMPlan[];
  auditLogs: AuditLog[];
  cashierSessions: CashierSession[];
  activeCashierSession?: CashierSession;
  sales: Sale[];
  allSales: Sale[];
  sngpcTransmissions: SngpcTransmission[];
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
  transfers: StockTransfer[];
  purchaseOrders: PurchaseOrder[];
  settings: any;

  // Actions
  logAudit: (module: ModuleId, action: string, details: string, severity?: 'low' | 'medium' | 'high' | 'critical') => void;
  
  // Product & Inventory Actions
  saveProduct: (product: Product) => boolean;
  deleteProduct: (id: string) => boolean;
  receiveXmlStock: (xmlItems: { ean: string; name: string; batch: string; expDate: string; qty: number; cost: number }[]) => void;
  writeOffStockLoss: (productId: string, batchNumber: string, quantity: number, reason: string) => boolean;
  adjustInventory: (productId: string, batchNumber: string, countedQty: number, reason: string) => boolean;
  
  // PDV Actions
  openCashier: (terminal: string, initialCash: number) => boolean;
  closeCashier: (finalCountedCash: number) => boolean;
  recordCashierMovement: (type: 'sangria' | 'suprimento', amount: number, reason: string) => boolean;
  processSale: (sale: Omit<Sale, 'id' | 'code' | 'timestamp' | 'operatorId' | 'operatorName' | 'branchId'>) => Sale | null;
  cancelSale: (saleId: string, reason: string) => boolean;

  // Transfers & Purchases
  createTransfer: (originId: string, destinationId: string, productId: string, batchNumber: string, quantity: number) => boolean;
  updateTransferStatus: (transferId: string, newStatus: 'aprovado' | 'em_transito' | 'recebido' | 'rejeitado') => boolean;
  createPurchaseOrder: (order: Omit<PurchaseOrder, 'id' | 'orderNumber' | 'date' | 'createdBy'>) => PurchaseOrder;
  updatePurchaseOrderStatus: (orderId: string, newStatus: 'aprovado' | 'enviado' | 'recebido' | 'cancelado') => boolean;

  // Regulatory & Clinical
  transmitSngpcXml: (transmissionId: string) => Promise<boolean> | boolean;
  addClinicalService: (record: Omit<ClinicalServiceRecord, 'id' | 'declarationNumber' | 'branchId' | 'pharmacistName' | 'pharmacistCrf'>) => ClinicalServiceRecord;

  // Finance & CRM
  saveClient: (client: Client) => boolean;
  saveFinancialEntry: (entry: FinancialEntry) => boolean;
  settleFinancialEntry: (id: string) => boolean;

  // System & Supervisor
  updateSettings: (newSettings: any) => void;
  resetSystem: () => void;
  supervisorRequest: SupervisorRequest | null;
  requestSupervisorOverride: (actionDescription: string, onSuccess: () => void) => void;
  authorizeSupervisorOverride: (password: string) => boolean;
  dismissSupervisorOverride: () => void;

  // Toast notifications
  toast: { message: string; type: 'success' | 'error' | 'info' | 'warning' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;

  // Supabase Cloud Storage
  isSupabaseModalOpen: boolean;
  setIsSupabaseModalOpen: (open: boolean) => void;
  loadDataFromRemote: (data: any) => void;
  syncToSupabase: () => Promise<boolean>;

  // Linux Ubuntu Installer
  isInstallerModalOpen: boolean;
  setIsInstallerModalOpen: (open: boolean) => void;

  // Commercial Presentation Modal
  isCommercialModalOpen: boolean;
  setIsCommercialModalOpen: (open: boolean) => void;

  // Android & Mobile Access Modal
  isAndroidModalOpen: boolean;
  setIsAndroidModalOpen: (open: boolean) => void;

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

const PharmacyContext = createContext<PharmacyContextType | undefined>(undefined);

const PharmacyFacadeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const auth = useAuth();
  const inventory = useInventory();
  const sales = useSales();
  const fiscal = useFiscal();

  useEffect(() => {
    offlineSyncService.setSyncHandler(async (item) => {
      if (!isSupabaseEnabled()) return true;
      try {
        if (item.entityType === 'sale' && item.action === 'create') {
          await saleRepository.recordSale(item.payload, { decrementStock: false });
          return true;
        }
        if (item.entityType === 'client' && (item.action === 'create' || item.action === 'update')) {
          await clientRepository.upsert(item.payload);
          return true;
        }
        if (item.entityType === 'audit' && item.action === 'create') {
          await auditRepository.recordLog(item.payload);
          return true;
        }
        return true;
      } catch (err) {
        console.warn('[OfflineSync] Falha ao sincronizar item com Supabase:', err);
        return false;
      }
    });
  }, []);

  const value: PharmacyContextType = {
    // Auth & RBAC
    isAuthenticated: auth.isAuthenticated,
    login: auth.login,
    logout: auth.logout,
    users: auth.users,
    activeUser: auth.activeUser,
    setActiveUser: auth.setActiveUser,
    branches: auth.branches,
    activeBranch: auth.activeBranch,
    setActiveBranch: auth.setActiveBranch,
    rbacMatrix: auth.rbacMatrix,
    updateRbacPermission: auth.updateRbacPermission,
    hasAccess: auth.hasAccess,
    canAccessModule: auth.canAccessModule,
    auditLogs: auth.auditLogs,
    logAudit: auth.logAudit,
    supervisorRequest: auth.supervisorRequest,
    requestSupervisorOverride: auth.requestSupervisorOverride,
    authorizeSupervisorOverride: auth.authorizeSupervisorOverride,
    dismissSupervisorOverride: auth.dismissSupervisorOverride,
    toast: auth.toast,
    showToast: auth.showToast,
    saveUser: auth.saveUser,
    deleteUser: auth.deleteUser,
    saveBranch: auth.saveBranch,
    deleteBranch: auth.deleteBranch,
    isMasterUser: auth.isMasterUser,
    branchRbacMatrices: auth.branchRbacMatrices,
    updateBranchRbacPermission: auth.updateBranchRbacPermission,
    dataMode: auth.dataMode,
    setDataMode: auth.setDataMode,
    isCloudActive: auth.isCloudActive,
    session: auth.session,

    // Inventory
    products: inventory.products,
    allProducts: inventory.allProducts,
    suppliers: inventory.suppliers,
    transfers: inventory.transfers,
    purchaseOrders: inventory.purchaseOrders,
    saveProduct: inventory.saveProduct,
    deleteProduct: inventory.deleteProduct,
    receiveXmlStock: inventory.receiveXmlStock,
    writeOffStockLoss: inventory.writeOffStockLoss,
    adjustInventory: inventory.adjustInventory,
    createTransfer: inventory.createTransfer,
    updateTransferStatus: inventory.updateTransferStatus,
    createPurchaseOrder: inventory.createPurchaseOrder,
    updatePurchaseOrderStatus: inventory.updatePurchaseOrderStatus,

    // Sales & PDV
    sales: sales.sales,
    allSales: sales.allSales,
    cashierSessions: sales.cashierSessions,
    activeCashierSession: sales.activeCashierSession,
    clients: sales.clients,
    allClients: sales.allClients,
    prescribers: sales.prescribers,
    pbms: sales.pbms,
    openCashier: sales.openCashier,
    closeCashier: sales.closeCashier,
    recordCashierMovement: sales.recordCashierMovement,
    processSale: sales.processSale,
    cancelSale: sales.cancelSale,
    saveClient: sales.saveClient,

    // Fiscal & Cloud
    sngpcTransmissions: fiscal.sngpcTransmissions,
    sngpcEntries: fiscal.sngpcEntries,
    sngpcLosses: fiscal.sngpcLosses,
    sngpcSettings: fiscal.sngpcSettings,
    saveSngpcSettings: fiscal.saveSngpcSettings,
    createSngpcTransmission: fiscal.createSngpcTransmission,
    addSngpcEntry: fiscal.addSngpcEntry,
    deleteSngpcEntry: fiscal.deleteSngpcEntry,
    addSngpcLoss: fiscal.addSngpcLoss,
    deleteSngpcLoss: fiscal.deleteSngpcLoss,
    financialEntries: fiscal.financialEntries,
    allFinancialEntries: fiscal.allFinancialEntries,
    clinicalServices: fiscal.clinicalServices,
    settings: fiscal.settings,
    updateSettings: fiscal.updateSettings,
    resetSystem: fiscal.resetSystem,
    transmitSngpcXml: fiscal.transmitSngpcXml,
    addClinicalService: fiscal.addClinicalService,
    saveFinancialEntry: fiscal.saveFinancialEntry,
    settleFinancialEntry: fiscal.settleFinancialEntry,
    isSupabaseModalOpen: fiscal.isSupabaseModalOpen,
    setIsSupabaseModalOpen: fiscal.setIsSupabaseModalOpen,
    loadDataFromRemote: fiscal.loadDataFromRemote,
    syncToSupabase: fiscal.syncToSupabase,
    isInstallerModalOpen: fiscal.isInstallerModalOpen,
    setIsInstallerModalOpen: fiscal.setIsInstallerModalOpen,
    isCommercialModalOpen: fiscal.isCommercialModalOpen,
    setIsCommercialModalOpen: fiscal.setIsCommercialModalOpen,
    isAndroidModalOpen: fiscal.isAndroidModalOpen,
    setIsAndroidModalOpen: fiscal.setIsAndroidModalOpen,

    // Subscription & Licensing
    subscription: auth.subscription,
    isSubscriptionBlocked: auth.isSubscriptionBlocked,
    isSubscriptionModalOpen: auth.isSubscriptionModalOpen,
    setIsSubscriptionModalOpen: auth.setIsSubscriptionModalOpen,
    renewSubscription: auth.renewSubscription,
    applyLicenseKey: auth.applyLicenseKey,
    applyEmergencyCode: auth.applyEmergencyCode,
    simulateExpiration: auth.simulateExpiration,
    resetSubscription: auth.resetSubscription
  };

  return (
    <PharmacyContext.Provider value={value}>
      {children}
    </PharmacyContext.Provider>
  );
};

export const PharmacyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <AuthProvider>
      <InventoryProvider>
        <SalesProvider>
          <FiscalProvider>
            <PharmacyFacadeProvider>
              {children}
            </PharmacyFacadeProvider>
          </FiscalProvider>
        </SalesProvider>
      </InventoryProvider>
    </AuthProvider>
  );
};

export const usePharmacy = () => {
  const context = useContext(PharmacyContext);
  if (!context) {
    throw new Error('usePharmacy deve ser usado dentro de um PharmacyProvider');
  }
  return context;
};
