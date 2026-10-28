import { 
  Branch, User, Product, Client, Prescriber, Supplier, PBMPlan, 
  AuditLog, CashierSession, SngpcTransmission, SngpcEntry, SngpcLoss, SngpcSettings, FinancialEntry, 
  ClinicalServiceRecord, StockTransfer, PurchaseOrder, Sale,
  RolePermissions, UserRole
} from '../types/pharmacy';
import { 
  INITIAL_BRANCHES, INITIAL_USERS, INITIAL_PRODUCTS, INITIAL_CLIENTS, 
  INITIAL_PRESCRIBERS, INITIAL_SUPPLIERS, INITIAL_PBMS, INITIAL_AUDIT_LOGS, 
  INITIAL_CASHIER_SESSIONS, INITIAL_SNGPC_TRANSMISSIONS, INITIAL_SNGPC_ENTRIES,
  INITIAL_SNGPC_LOSSES, INITIAL_SNGPC_SETTINGS, INITIAL_FINANCIAL_ENTRIES, 
  INITIAL_CLINICAL_SERVICES, INITIAL_TRANSFERS, INITIAL_PURCHASE_ORDERS 
} from './mockData';
import { RBAC_MATRIX } from './rbacConfig';

const STORAGE_KEYS = {
  BRANCHES: 'farmacore_branches_v1',
  USERS: 'farmacore_users_v1',
  PRODUCTS: 'farmacore_products_v1',
  CLIENTS: 'farmacore_clients_v1',
  PRESCRIBERS: 'farmacore_prescribers_v1',
  SUPPLIERS: 'farmacore_suppliers_v1',
  PBMS: 'farmacore_pbms_v1',
  AUDIT_LOGS: 'farmacore_audit_logs_v1',
  CASHIER_SESSIONS: 'farmacore_cashier_v1',
  SNGPC: 'farmacore_sngpc_v1',
  FINANCIAL: 'farmacore_financial_v1',
  CLINICAL: 'farmacore_clinical_v1',
  TRANSFERS: 'farmacore_transfers_v1',
  PURCHASE_ORDERS: 'farmacore_purchase_orders_v1',
  SALES: 'farmacore_sales_v1',
  ACTIVE_USER_ID: 'farmacore_active_user_id_v1',
  ACTIVE_BRANCH_ID: 'farmacore_active_branch_id_v1',
  CUSTOM_RBAC: 'farmacore_custom_rbac_v1',
  BRANCH_RBAC: 'farmacore_branch_rbac_v1',
  SETTINGS: 'farmacore_system_settings_v1'
};

function safeGet<T>(key: string, defaultValue: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
  } catch (err) {
    console.warn(`Error reading key ${key} from localStorage`, err);
    return defaultValue;
  }
}

function safeSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Error writing key ${key} to localStorage`, err);
  }
}

export const StorageService = {
  getBranches: (): Branch[] => safeGet(STORAGE_KEYS.BRANCHES, INITIAL_BRANCHES),
  setBranches: (branches: Branch[]) => safeSet(STORAGE_KEYS.BRANCHES, branches),

  getUsers: (): User[] => safeGet(STORAGE_KEYS.USERS, INITIAL_USERS),
  setUsers: (users: User[]) => safeSet(STORAGE_KEYS.USERS, users),

  getProducts: (): Product[] => safeGet(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS),
  setProducts: (products: Product[]) => safeSet(STORAGE_KEYS.PRODUCTS, products),

  getClients: (): Client[] => safeGet(STORAGE_KEYS.CLIENTS, INITIAL_CLIENTS),
  setClients: (clients: Client[]) => safeSet(STORAGE_KEYS.CLIENTS, clients),

  getPrescribers: (): Prescriber[] => safeGet(STORAGE_KEYS.PRESCRIBERS, INITIAL_PRESCRIBERS),
  setPrescribers: (prescribers: Prescriber[]) => safeSet(STORAGE_KEYS.PRESCRIBERS, prescribers),

  getSuppliers: (): Supplier[] => safeGet(STORAGE_KEYS.SUPPLIERS, INITIAL_SUPPLIERS),
  setSuppliers: (suppliers: Supplier[]) => safeSet(STORAGE_KEYS.SUPPLIERS, suppliers),

  getPBMs: (): PBMPlan[] => safeGet(STORAGE_KEYS.PBMS, INITIAL_PBMS),
  setPBMs: (pbms: PBMPlan[]) => safeSet(STORAGE_KEYS.PBMS, pbms),

  getAuditLogs: (): AuditLog[] => safeGet(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS),
  setAuditLogs: (logs: AuditLog[]) => safeSet(STORAGE_KEYS.AUDIT_LOGS, logs),

  getCashierSessions: (): CashierSession[] => safeGet(STORAGE_KEYS.CASHIER_SESSIONS, INITIAL_CASHIER_SESSIONS),
  setCashierSessions: (sessions: CashierSession[]) => safeSet(STORAGE_KEYS.CASHIER_SESSIONS, sessions),

  getSngpcTransmissions: (): SngpcTransmission[] => safeGet(STORAGE_KEYS.SNGPC, INITIAL_SNGPC_TRANSMISSIONS),
  setSngpcTransmissions: (items: SngpcTransmission[]) => safeSet(STORAGE_KEYS.SNGPC, items),

  getSngpcEntries: (): SngpcEntry[] => safeGet('farmacore_sngpc_entries_v1', INITIAL_SNGPC_ENTRIES),
  setSngpcEntries: (items: SngpcEntry[]) => safeSet('farmacore_sngpc_entries_v1', items),

  getSngpcLosses: (): SngpcLoss[] => safeGet('farmacore_sngpc_losses_v1', INITIAL_SNGPC_LOSSES),
  setSngpcLosses: (items: SngpcLoss[]) => safeSet('farmacore_sngpc_losses_v1', items),

  getSngpcSettings: (): SngpcSettings => safeGet('farmacore_sngpc_settings_v1', INITIAL_SNGPC_SETTINGS),
  setSngpcSettings: (settings: SngpcSettings) => safeSet('farmacore_sngpc_settings_v1', settings),

  getFinancialEntries: (): FinancialEntry[] => safeGet(STORAGE_KEYS.FINANCIAL, INITIAL_FINANCIAL_ENTRIES),
  setFinancialEntries: (entries: FinancialEntry[]) => safeSet(STORAGE_KEYS.FINANCIAL, entries),

  getClinicalServices: (): ClinicalServiceRecord[] => safeGet(STORAGE_KEYS.CLINICAL, INITIAL_CLINICAL_SERVICES),
  setClinicalServices: (records: ClinicalServiceRecord[]) => safeSet(STORAGE_KEYS.CLINICAL, records),

  getTransfers: (): StockTransfer[] => safeGet(STORAGE_KEYS.TRANSFERS, INITIAL_TRANSFERS),
  setTransfers: (transfers: StockTransfer[]) => safeSet(STORAGE_KEYS.TRANSFERS, transfers),

  getPurchaseOrders: (): PurchaseOrder[] => safeGet(STORAGE_KEYS.PURCHASE_ORDERS, INITIAL_PURCHASE_ORDERS),
  setPurchaseOrders: (orders: PurchaseOrder[]) => safeSet(STORAGE_KEYS.PURCHASE_ORDERS, orders),

  getSales: (): Sale[] => safeGet(STORAGE_KEYS.SALES, []),
  setSales: (sales: Sale[]) => safeSet(STORAGE_KEYS.SALES, sales),

  getActiveUserId: (): string => safeGet(STORAGE_KEYS.ACTIVE_USER_ID, 'usr_admin'),
  setActiveUserId: (id: string) => safeSet(STORAGE_KEYS.ACTIVE_USER_ID, id),

  getIsAuthenticated: (): boolean => safeGet('ubjfarma_is_authenticated_v1', false),
  setIsAuthenticated: (val: boolean) => safeSet('ubjfarma_is_authenticated_v1', val),

  getActiveBranchId: (): string => safeGet(STORAGE_KEYS.ACTIVE_BRANCH_ID, 'filial_1'),
  setActiveBranchId: (id: string) => safeSet(STORAGE_KEYS.ACTIVE_BRANCH_ID, id),

  getCustomRbac: (): Record<UserRole, RolePermissions> => safeGet(STORAGE_KEYS.CUSTOM_RBAC, RBAC_MATRIX),
  setCustomRbac: (matrix: Record<UserRole, RolePermissions>) => safeSet(STORAGE_KEYS.CUSTOM_RBAC, matrix),

  getBranchRbac: (): Record<string, Record<UserRole, RolePermissions>> => safeGet(STORAGE_KEYS.BRANCH_RBAC, {}),
  setBranchRbac: (matrices: Record<string, Record<UserRole, RolePermissions>>) => safeSet(STORAGE_KEYS.BRANCH_RBAC, matrices),

  getSettings: () => safeGet(STORAGE_KEYS.SETTINGS, {
    nfceEnvironment: 'producao',
    cscToken: '000001',
    cscId: '000001',
    certExpiresAt: '2027-12-31',
    thermalPrinterWidth: '80mm',
    autoBackupEnabled: true,
    sngpcAutoCheck: true,
    offlineMode: false,
    requireSupervisorForCancellation: true
  }),
  setSettings: (settings: any) => safeSet(STORAGE_KEYS.SETTINGS, settings),

  resetAllData: () => {
    localStorage.clear();
  }
};
