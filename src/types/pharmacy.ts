export type UserRole = 
  | 'admin' 
  | 'gerente' 
  | 'farmaceutico' 
  | 'caixa' 
  | 'estoquista' 
  | 'financeiro' 
  | 'visualizador';

export interface RoleDefinition {
  id: UserRole;
  name: string;
  description: string;
  badgeColor: string;
}

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve';

export type ModuleId = 
  | 'dashboard'
  | 'mod0_seguranca'
  | 'mod1_cadastros'
  | 'mod2_pdv'
  | 'mod3_estoque'
  | 'mod4_compras'
  | 'mod5_fiscal'
  | 'mod6_financeiro'
  | 'mod7_crm'
  | 'mod8_servicos'
  | 'mod9_multiloja'
  | 'mod10_utilitarios';

export interface RolePermissions {
  [moduleId: string]: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
    approve: boolean;
  };
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  cnpj: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  pharmacistResponsible: string;
  crf: string;
}

export interface User {
  id: string;
  name: string;
  username: string;
  password?: string;
  email: string;
  role: UserRole;
  branchIds: string[]; // empty means all branches
  active: boolean;
  twoFactorEnabled: boolean;
  lastLogin?: string;
  crf?: string; // For pharmacists
}

export type AuditSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  branchId: string;
  action: string;
  module: ModuleId;
  details: string;
  severity: AuditSeverity;
  prevHash?: string;
  hash?: string;
  ipAddress?: string;
  userAgent?: string;
}

export type ProductClassification = 
  | 'controlado_a1' 
  | 'controlado_b1' 
  | 'controlado_c1' 
  | 'antimicrobiano' 
  | 'referencia' 
  | 'generico' 
  | 'similar' 
  | 'mip' 
  | 'correlato';

export interface BatchItem {
  id: string;
  batchNumber: string;
  expirationDate: string; // YYYY-MM-DD
  quantity: number;
  costPrice: number;
  entryDate: string;
  supplierId: string;
}

export interface Product {
  id: string;
  branchId?: string; // Vinculação à empresa/filial proprietária do cadastro e estoque
  code: string;
  ean: string;
  name: string;
  activePrinciple: string; // Princípio ativo (DCB)
  presentation: string; // Ex: 50mg Caixa c/ 30 Comprimidos
  manufacturer: string; // EMS, Eurofarma, Medley, Ache, Neo Química
  category: ProductClassification;
  classification?: string;
  msRegistration: string; // Reg. MS / Anvisa (13 dígitos)
  unit: string; // CX, UN, FR, BL
  costPrice: number; // Preço de Custo
  salePrice: number; // Preço de Venda
  pmc: number; // Preço Máximo ao Consumidor (CMED)
  stockMin: number;
  stockMax: number;
  currentStock: number;
  abcCurve: 'A' | 'B' | 'C';
  batches: BatchItem[];
  requiresPrescription: boolean;
  farmaciaPopular: boolean;
  pbmEligible: boolean;
  ncm: string;
  cest: string;
  icmsAliquot: number;
}

export interface Client {
  id: string;
  branchId?: string; // Vinculação à empresa/filial do cliente
  name: string;
  cpf: string;
  phone: string;
  email: string;
  birthDate: string;
  address: string;
  loyaltyPoints: number;
  cashbackBalance: number;
  creditLimit: number;
  convenio?: string;
  chronicConditions?: string[];
  continuousMedications?: string[];
  lastPurchaseDate?: string;
}

export interface Prescriber {
  id: string;
  branchId?: string;
  name: string;
  crm: string;
  crmState: string;
  specialty: string;
  phone?: string;
}

export interface Supplier {
  id: string;
  branchId?: string;
  name: string;
  cnpj: string;
  tradeName: string;
  contactName: string;
  phone: string;
  email: string;
  paymentTerms: string; // Ex: 28/35/42 ddl
  leadTimeDays: number;
}

export interface PBMPlan {
  id: string;
  name: string; // Vidalink, e-Pharma, Funcional Card, Orizon
  operatorCode: string;
  discountPercentage: number;
  active: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
  selectedBatch?: string;
  pbmApplied?: string;
  farmaciaPopularApplied?: boolean;
}

export interface ControlledPrescriptionData {
  prescriptionNumber: string;
  prescriptionDate: string;
  prescriptionType: 'receita_branca' | 'receita_azul_b' | 'receita_amarela_a' | 'antimicrobiano';
  prescriberName: string;
  prescriberCrm: string;
  prescriberUf: string;
  buyerName: string;
  buyerCpf: string;
  buyerRg: string;
  buyerPhone: string;
}

export type PaymentMethod = 'dinheiro' | 'pix' | 'cartao_credito' | 'cartao_debito' | 'convenio' | 'farmacia_popular';

export type SaleItem = CartItem;

export interface Sale {
  id: string;
  code: string;
  timestamp: string;
  branchId: string;
  operatorId: string;
  operatorName: string;
  clientId?: string;
  clientName?: string;
  clientCpf?: string;
  items: CartItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentDetails?: {
    cashReceived?: number;
    change?: number;
    pixTxId?: string;
    cardAuth?: string;
    installments?: number;
  };
  nfceNumber?: string;
  nfceAccessKey?: string;
  nfceQrCodeUrl?: string;
  status: 'concluida' | 'cancelada' | 'offline_pendente';
  cancellationReason?: string;
  cancelledBy?: string;
  controlledData?: ControlledPrescriptionData;
}

export interface CashierSession {
  id: string;
  branchId: string;
  terminalNumber: string;
  operatorId: string;
  operatorName: string;
  openedAt: string;
  closedAt?: string;
  initialCash: number; // Suprimento inicial
  cashSales: number;
  pixSales: number;
  cardSales: number;
  convenioSales: number;
  bleedAmount: number; // Sangria
  supplyAmount: number; // Suprimento adicional
  finalCountedCash?: number;
  discrepancy?: number;
  status: 'aberto' | 'fechado';
}

export interface StockTransfer {
  id: string;
  originBranchId: string;
  destinationBranchId: string;
  productId: string;
  productName: string;
  batchNumber: string;
  quantity: number;
  requestedBy: string;
  requestDate: string;
  status: 'pendente' | 'aprovado' | 'em_transito' | 'recebido' | 'rejeitado';
  approvedBy?: string;
}

export interface PurchaseQuoteSupplierPrice {
  supplierId: string;
  supplierName: string;
  unitPrice: number;
  deliveryDays: number;
  paymentTerms: string;
  availableStock: number;
  selected?: boolean;
}

export interface PurchaseQuoteItem {
  productId: string;
  productName: string;
  ean: string;
  requestedQty: number;
  currentStock: number;
  supplierPrices: PurchaseQuoteSupplierPrice[];
  bestSupplierId?: string;
}

export interface PurchaseOrder {
  id: string;
  orderNumber: string;
  date: string;
  supplierId: string;
  supplierName: string;
  branchId: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[];
  totalAmount: number;
  status: 'rascunho' | 'aguardando_aprovacao' | 'aprovado' | 'enviado' | 'recebido' | 'cancelado';
  createdBy: string;
  approvedBy?: string;
}

export interface SngpcEntry {
  id: string;
  branchId: string;
  invoiceNumber: string;
  invoiceSeries?: string;
  invoiceDate: string;
  supplierCnpj: string;
  supplierName: string;
  productId: string;
  productName: string;
  msRegistration: string;
  batchNumber: string;
  expirationDate: string;
  quantity: number;
  receivedAt: string;
}

export interface SngpcLoss {
  id: string;
  branchId: string;
  productId: string;
  productName: string;
  msRegistration: string;
  batchNumber: string;
  quantity: number;
  reason: 'vencimento' | 'avaria' | 'furto_roubo' | 'apreensao_sanitaria' | 'coleta_controle_qualidade' | 'perda_processo';
  date: string;
  policeReportNumber?: string;
  justification: string;
  pharmacistName: string;
  pharmacistCrf: string;
}

export interface SngpcSettings {
  anvisaEnvironment: 'producao' | 'homologacao';
  transmitterCpf: string;
  transmitterPassword?: string;
  transmitterEmail: string;
  technicalResponsible: string;
  crf: string;
  crfUf: string;
  lastSuccessfulTransmissionDate?: string;
  autoValidateBeforeSend: boolean;
}

export interface SngpcTransmission {
  id: string;
  branchId?: string; // Vinculação à empresa/filial da transmissão SNGPC
  periodStart: string;
  periodEnd: string;
  generationDate: string;
  totalEntries: number;
  totalOutputs: number;
  totalLosses?: number;
  xmlHash: string;
  status: 'pendente' | 'validado' | 'transmitido_sucesso' | 'rejeitado_anvisa';
  anvisaReceipt?: string;
  transmissionProtocol?: string;
  daysRemainingToDeadline: number;
  pharmacistResponsible: string;
  crf: string;
  transmissionDate?: string;
  validationErrors?: string[];
  xmlContent?: string;
  notes?: string;
}

export interface FinancialEntry {
  id: string;
  type: 'pagar' | 'receber';
  description: string;
  category: string;
  entityName: string; // Fornecedor ou Cliente/PBM
  amount: number;
  dueDate: string;
  paymentDate?: string;
  status: 'aberto' | 'pago' | 'vencido' | 'cancelado';
  branchId: string;
  documentNumber?: string;
}

export interface ClinicalServiceRecord {
  id: string;
  serviceType: 'pressao_arterial' | 'glicemia_capilar' | 'injetavel' | 'teste_rapido' | 'antropometria';
  date: string;
  patientName: string;
  patientCpf: string;
  patientPhone: string;
  pharmacistName: string;
  pharmacistCrf: string;
  branchId: string;
  values: {
    systolic?: number;
    diastolic?: number;
    heartRate?: number;
    bloodGlucose?: number;
    glucoseState?: 'jejum' | 'pos_prandial';
    injectableMedication?: string;
    batchNumber?: string;
    applicationSite?: string;
    rapidTestType?: string;
    rapidTestResult?: string;
    weightKg?: number;
    heightCm?: number;
    notes?: string;
  };
  suppliesConsumed: {
    name: string;
    quantity: number;
  }[];
  declarationNumber: string; // DSF
}

export type SubscriptionStatus = 
  | 'active' 
  | 'expiring_soon' 
  | 'grace_period' 
  | 'expired' 
  | 'suspended' 
  | 'tampered';

export interface SubscriptionInfo {
  id: string;
  planId: 'basic' | 'pro' | 'enterprise';
  planName: string;
  cnpj: string;
  customerName: string;
  status: SubscriptionStatus;
  startDate: string; // ISO date YYYY-MM-DD
  expirationDate: string; // ISO date YYYY-MM-DD
  gracePeriodDays: number; // tolerância em dias (ex: 3 dias)
  daysRemaining: number;
  isExpired: boolean;
  isBlocked: boolean;
  maxBranches: number;
  maxUsers: number;
  licenseKey: string;
  signature: string;
  lastVerifiedTimestamp: number;
  tamperDetected?: boolean;
  tamperReason?: string;
  monthlyFee: number;
  autoRenew: boolean;
  supportPhone: string;
  supportEmail: string;
  pixKey: string;
  notes?: string;
}
