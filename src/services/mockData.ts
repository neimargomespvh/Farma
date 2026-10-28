import { Branch, User, Product, Client, Prescriber, Supplier, PBMPlan, AuditLog, CashierSession, SngpcTransmission, SngpcEntry, SngpcLoss, SngpcSettings, FinancialEntry, ClinicalServiceRecord, StockTransfer, PurchaseOrder } from '../types/pharmacy';

export const INITIAL_BRANCHES: Branch[] = [
  {
    id: 'filial_1',
    code: '001',
    name: 'UbjFarma Matriz - Av. Paulista',
    cnpj: '12.345.678/0001-90',
    address: 'Av. Paulista, 1200 - Bela Vista',
    city: 'São Paulo',
    state: 'SP',
    phone: '(11) 3254-8900',
    pharmacistResponsible: 'Dr. Carlos Eduardo Menezes',
    crf: 'CRF-SP 48.912'
  },
  {
    id: 'filial_2',
    code: '002',
    name: 'UbjFarma Filial - Zona Sul',
    cnpj: '12.345.678/0002-71',
    address: 'Av. Santo Amaro, 3400 - Brooklin',
    city: 'São Paulo',
    state: 'SP',
    phone: '(11) 3845-1200',
    pharmacistResponsible: 'Dra. Renata Meireles Guimarães',
    crf: 'CRF-SP 52.140'
  },
  {
    id: 'filial_3',
    code: '003',
    name: 'UbjFarma Express - Shopping Eldorado',
    cnpj: '12.345.678/0003-52',
    address: 'Av. Rebouças, 3970 - Pinheiros',
    city: 'São Paulo',
    state: 'SP',
    phone: '(11) 3034-7700',
    pharmacistResponsible: 'Dr. Felipe Sato Nakamura',
    crf: 'CRF-SP 61.802'
  }
];

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin',
    name: 'Administrador Master (Admin)',
    username: 'Admin',
    password: '200644',
    email: 'neimargomes@gmail.com',
    role: 'admin',
    branchIds: [],
    active: true,
    twoFactorEnabled: true,
    lastLogin: '2026-10-12 12:00'
  },
  {
    id: 'usr_gerente',
    name: 'Vanessa Souza (Gerente Operacional)',
    username: 'vanessa.gerente',
    password: '1234',
    email: 'vanessa.souza@ubjfarma.com.br',
    role: 'gerente',
    branchIds: ['filial_1', 'filial_2', 'filial_3'],
    active: true,
    twoFactorEnabled: true,
    lastLogin: '2026-10-12 08:15'
  },
  {
    id: 'usr_farmaceutico',
    name: 'Dr. Carlos Eduardo (Farmacêutico RT)',
    username: 'carlos.farmaceutico',
    password: '1234',
    email: 'carlos.menezes@ubjfarma.com.br',
    role: 'farmaceutico',
    branchIds: ['filial_1'],
    active: true,
    twoFactorEnabled: true,
    crf: 'CRF-SP 48.912',
    lastLogin: '2026-10-12 08:45'
  },
  {
    id: 'usr_caixa',
    name: 'Mariana Silva (Operadora de Caixa)',
    username: 'mariana.caixa',
    password: '1234',
    email: 'mariana.silva@ubjfarma.com.br',
    role: 'caixa',
    branchIds: ['filial_1'],
    active: true,
    twoFactorEnabled: false,
    lastLogin: '2026-10-12 09:00'
  },
  {
    id: 'usr_estoquista',
    name: 'Lucas Rocha (Estoquista / Conferente)',
    username: 'lucas.estoque',
    password: '1234',
    email: 'lucas.rocha@ubjfarma.com.br',
    role: 'estoquista',
    branchIds: ['filial_1', 'filial_2'],
    active: true,
    twoFactorEnabled: false,
    lastLogin: '2026-10-12 07:50'
  },
  {
    id: 'usr_financeiro',
    name: 'Fernanda Lima (Analista Financeiro)',
    username: 'fernanda.financeiro',
    password: '1234',
    email: 'fernanda.lima@ubjfarma.com.br',
    role: 'financeiro',
    branchIds: [],
    active: true,
    twoFactorEnabled: true,
    lastLogin: '2026-10-12 08:00'
  },
  {
    id: 'usr_visualizador',
    name: 'Dra. Beatriz Ramos (Auditora Externa)',
    username: 'beatriz.auditoria',
    password: '1234',
    email: 'beatriz.ramos@auditfarma.com.br',
    role: 'visualizador',
    branchIds: [],
    active: true,
    twoFactorEnabled: true,
    lastLogin: '2026-10-11 16:20'
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod_1',
    code: 'MED-001',
    ean: '7896004702131',
    name: 'Losartana Potássica 50mg',
    activePrinciple: 'Losartana Potássica (DCB 05481)',
    presentation: 'Caixa c/ 30 Comprimidos Revestidos',
    manufacturer: 'EMS Genéricos',
    category: 'generico',
    msRegistration: '1.0235.0841.001-2',
    unit: 'CX',
    costPrice: 4.20,
    salePrice: 12.50,
    pmc: 24.80,
    stockMin: 30,
    stockMax: 200,
    currentStock: 85,
    abcCurve: 'A',
    requiresPrescription: true,
    farmaciaPopular: true,
    pbmEligible: true,
    ncm: '3004.90.99',
    cest: '13.004.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b1', batchNumber: 'L-24091A', expirationDate: '2027-04-30', quantity: 50, costPrice: 4.20, entryDate: '2026-05-10', supplierId: 'sup_1' },
      { id: 'b2', batchNumber: 'L-24118B', expirationDate: '2026-11-20', quantity: 35, costPrice: 4.15, entryDate: '2026-06-15', supplierId: 'sup_1' } // Expirando em breve
    ]
  },
  {
    id: 'prod_2',
    code: 'MED-002',
    ean: '7891317441029',
    name: 'Amoxicilina + Clavulanato 875/125mg',
    activePrinciple: 'Amoxicilina Tri-hidratada + Clavulanato de Potássio',
    presentation: 'Caixa c/ 14 Comprimidos Revestidos',
    manufacturer: 'Eurofarma Laboratórios',
    category: 'antimicrobiano',
    msRegistration: '1.0043.0722.002-1',
    unit: 'CX',
    costPrice: 38.50,
    salePrice: 78.90,
    pmc: 112.40,
    stockMin: 20,
    stockMax: 100,
    currentStock: 42,
    abcCurve: 'A',
    requiresPrescription: true,
    farmaciaPopular: false,
    pbmEligible: true,
    ncm: '3004.10.15',
    cest: '13.002.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b3', batchNumber: 'AMX-9821', expirationDate: '2027-08-31', quantity: 42, costPrice: 38.50, entryDate: '2026-07-01', supplierId: 'sup_2' }
    ]
  },
  {
    id: 'prod_3',
    code: 'MED-003',
    ean: '7896422401824',
    name: 'Clonazepam 2mg (Rivotril Genérico)',
    activePrinciple: 'Clonazepam (DCB 02446)',
    presentation: 'Caixa c/ 30 Comprimidos - Tarja Preta',
    manufacturer: 'Medley Farmacêutica',
    category: 'controlado_b1',
    msRegistration: '1.0181.0450.003-8',
    unit: 'CX',
    costPrice: 6.80,
    salePrice: 18.90,
    pmc: 32.50,
    stockMin: 15,
    stockMax: 80,
    currentStock: 28,
    abcCurve: 'B',
    requiresPrescription: true,
    farmaciaPopular: false,
    pbmEligible: true,
    ncm: '3004.90.79',
    cest: '13.003.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b4', batchNumber: 'CNZ-2044', expirationDate: '2026-12-15', quantity: 28, costPrice: 6.80, entryDate: '2026-04-10', supplierId: 'sup_1' } // Expirando em ~60 dias
    ]
  },
  {
    id: 'prod_4',
    code: 'MED-004',
    ean: '7899547510234',
    name: 'Ritalina 10mg (Metilfenidato)',
    activePrinciple: 'Cloridrato de Metilfenidato (DCB 05928)',
    presentation: 'Caixa c/ 60 Comprimidos - Tarja Preta',
    manufacturer: 'Novartis Pharma',
    category: 'controlado_a1',
    msRegistration: '1.0068.0080.001-7',
    unit: 'CX',
    costPrice: 58.00,
    salePrice: 94.50,
    pmc: 125.00,
    stockMin: 10,
    stockMax: 50,
    currentStock: 14,
    abcCurve: 'B',
    requiresPrescription: true,
    farmaciaPopular: false,
    pbmEligible: false,
    ncm: '3004.90.69',
    cest: '13.003.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b5', batchNumber: 'RIT-88102', expirationDate: '2027-10-30', quantity: 14, costPrice: 58.00, entryDate: '2026-08-01', supplierId: 'sup_2' }
    ]
  },
  {
    id: 'prod_5',
    code: 'MED-005',
    ean: '7896714201018',
    name: 'Dipirona Monoidratada 500mg',
    activePrinciple: 'Dipirona Monoidratada (DCB 03290)',
    presentation: 'Caixa c/ 20 Comprimidos',
    manufacturer: 'Neo Química',
    category: 'mip',
    msRegistration: '1.5584.0125.004-9',
    unit: 'CX',
    costPrice: 1.80,
    salePrice: 6.90,
    pmc: 12.00,
    stockMin: 50,
    stockMax: 300,
    currentStock: 160,
    abcCurve: 'A',
    requiresPrescription: false,
    farmaciaPopular: false,
    pbmEligible: false,
    ncm: '3004.90.99',
    cest: '13.004.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b6', batchNumber: 'DP-2026A', expirationDate: '2028-01-30', quantity: 160, costPrice: 1.80, entryDate: '2026-09-01', supplierId: 'sup_3' }
    ]
  },
  {
    id: 'prod_6',
    code: 'MED-006',
    ean: '7891058017309',
    name: 'Dorflex 36 Comprimidos',
    activePrinciple: 'Dipirona + Orfenadrina + Cafeína',
    presentation: 'Blister c/ 36 Comprimidos',
    manufacturer: 'Sanofi Medley',
    category: 'mip',
    msRegistration: '1.1300.0183.010-4',
    unit: 'CX',
    costPrice: 14.50,
    salePrice: 26.90,
    pmc: 38.00,
    stockMin: 40,
    stockMax: 200,
    currentStock: 74,
    abcCurve: 'A',
    requiresPrescription: false,
    farmaciaPopular: false,
    pbmEligible: true,
    ncm: '3004.90.99',
    cest: '13.004.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b7', batchNumber: 'DFX-4591', expirationDate: '2027-05-15', quantity: 74, costPrice: 14.50, entryDate: '2026-06-20', supplierId: 'sup_1' }
    ]
  },
  {
    id: 'prod_7',
    code: 'MED-007',
    ean: '7891721021480',
    name: 'Glifage XR 500mg (Metformina)',
    activePrinciple: 'Cloridrato de Metformina (DCB 05799)',
    presentation: 'Caixa c/ 30 Comprimidos Liberação Prolongada',
    manufacturer: 'Merck S/A',
    category: 'referencia',
    msRegistration: '1.0089.0340.001-9',
    unit: 'CX',
    costPrice: 6.90,
    salePrice: 14.90,
    pmc: 26.50,
    stockMin: 30,
    stockMax: 150,
    currentStock: 52,
    abcCurve: 'A',
    requiresPrescription: true,
    farmaciaPopular: true,
    pbmEligible: true,
    ncm: '3004.90.69',
    cest: '13.004.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b8', batchNumber: 'GLF-902A', expirationDate: '2027-09-30', quantity: 52, costPrice: 6.90, entryDate: '2026-08-10', supplierId: 'sup_1' }
    ]
  },
  {
    id: 'prod_8',
    code: 'MED-008',
    ean: '7897705202859',
    name: 'Ozempic 1mg/dose Sistema Caneta 3ml',
    activePrinciple: 'Semaglutida (DCB 10642)',
    presentation: 'Caneta Injetora Preenchida + 4 Agulhas NovoFine',
    manufacturer: 'Novo Nordisk Farmacêutica',
    category: 'referencia',
    msRegistration: '1.1766.0033.002-3',
    unit: 'UN',
    costPrice: 840.00,
    salePrice: 1049.00,
    pmc: 1290.00,
    stockMin: 3,
    stockMax: 15,
    currentStock: 4,
    abcCurve: 'A',
    requiresPrescription: true,
    farmaciaPopular: false,
    pbmEligible: true,
    ncm: '3004.39.99',
    cest: '13.005.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b9', batchNumber: 'OZP-7731B', expirationDate: '2027-03-31', quantity: 4, costPrice: 840.00, entryDate: '2026-09-12', supplierId: 'sup_2' }
    ]
  },
  {
    id: 'prod_9',
    code: 'MED-009',
    ean: '7891107103429',
    name: 'Seringa Descartável c/ Agulha 1ml (Insulina)',
    activePrinciple: 'Polipropileno Grau Médico / Aço Inoxidável',
    presentation: 'Embalagem Individual Estéril 100 UI',
    manufacturer: 'BD Plastipak',
    category: 'correlato',
    msRegistration: '1.0033.0010.001-1',
    unit: 'UN',
    costPrice: 0.45,
    salePrice: 1.80,
    pmc: 3.50,
    stockMin: 100,
    stockMax: 500,
    currentStock: 240,
    abcCurve: 'C',
    requiresPrescription: false,
    farmaciaPopular: false,
    pbmEligible: false,
    ncm: '9018.31.11',
    cest: '13.010.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b10', batchNumber: 'BD-8802', expirationDate: '2029-01-30', quantity: 240, costPrice: 0.45, entryDate: '2026-07-22', supplierId: 'sup_4' }
    ]
  },
  {
    id: 'prod_10',
    code: 'MED-010',
    ean: '7892850001021',
    name: 'Tiras Reagentes de Glicemia Guide c/ 50',
    activePrinciple: 'Enzima FAD Glicose Desidrogenase',
    presentation: 'Frasco c/ 50 Tiras Reagentes',
    manufacturer: 'Roche Diabetes Care',
    category: 'correlato',
    msRegistration: '8.0102.5100.001-0',
    unit: 'CX',
    costPrice: 62.00,
    salePrice: 108.00,
    pmc: 145.00,
    stockMin: 10,
    stockMax: 60,
    currentStock: 18,
    abcCurve: 'B',
    requiresPrescription: false,
    farmaciaPopular: false,
    pbmEligible: true,
    ncm: '3822.00.90',
    cest: '13.012.00',
    icmsAliquot: 18,
    batches: [
      { id: 'b11', batchNumber: 'RCH-4410', expirationDate: '2027-02-28', quantity: 18, costPrice: 62.00, entryDate: '2026-06-30', supplierId: 'sup_2' }
    ]
  }
];

export const INITIAL_CLIENTS: Client[] = [
  {
    id: 'cli_1',
    name: 'Maria Helena dos Santos',
    cpf: '123.456.789-00',
    phone: '(11) 98765-4321',
    email: 'helena.santos@gmail.com',
    birthDate: '1962-04-18',
    address: 'Rua Bela Cintra, 450 - Consolação, São Paulo - SP',
    loyaltyPoints: 340,
    cashbackBalance: 24.50,
    creditLimit: 500.00,
    convenio: 'Bradesco Saúde Especial',
    chronicConditions: ['Hipertensão Arterial', 'Diabetes Mellitus Tipo 2'],
    continuousMedications: ['Losartana Potássica 50mg', 'Glifage XR 500mg'],
    lastPurchaseDate: '2026-09-15'
  },
  {
    id: 'cli_2',
    name: 'Carlos Alberto Pinheiro',
    cpf: '987.654.321-11',
    phone: '(11) 97123-9988',
    email: 'carlos.pinheiro@terra.com.br',
    birthDate: '1975-11-29',
    address: 'Av. Brigadeiro Luis Antonio, 2300 - Jardins, São Paulo - SP',
    loyaltyPoints: 890,
    cashbackBalance: 68.00,
    creditLimit: 1200.00,
    convenio: 'Amil Blue 500',
    chronicConditions: ['Transtorno de Ansiedade Generalizada'],
    continuousMedications: ['Clonazepam 2mg'],
    lastPurchaseDate: '2026-09-20'
  },
  {
    id: 'cli_3',
    name: 'Fernanda Paes Siqueira',
    cpf: '456.789.012-34',
    phone: '(11) 99432-1100',
    email: 'fernanda.paes@outlook.com',
    birthDate: '1990-07-03',
    address: 'Rua Augusta, 1850 - Cerqueira César, São Paulo - SP',
    loyaltyPoints: 120,
    cashbackBalance: 12.00,
    creditLimit: 300.00,
    chronicConditions: [],
    continuousMedications: [],
    lastPurchaseDate: '2026-10-02'
  }
];

export const INITIAL_PRESCRIBERS: Prescriber[] = [
  {
    id: 'med_1',
    name: 'Dr. Alexandre Pires de Oliveira',
    crm: '142890',
    crmState: 'SP',
    specialty: 'Cardiologia e Hipertensão',
    phone: '(11) 3140-9000'
  },
  {
    id: 'med_2',
    name: 'Dra. Juliana Mansur Barbosa',
    crm: '168320',
    crmState: 'SP',
    specialty: 'Psiquiatria Clínica',
    phone: '(11) 3288-4500'
  },
  {
    id: 'med_3',
    name: 'Dr. Thiago Rezende Costa',
    crm: '155412',
    crmState: 'SP',
    specialty: 'Endocrinologia e Metabologia',
    phone: '(11) 3064-1234'
  },
  {
    id: 'med_4',
    name: 'Dra. Camila Fontes Prado',
    crm: '134901',
    crmState: 'SP',
    specialty: 'Clínica Médica e Medicina de Família',
    phone: '(11) 3385-6700'
  }
];

export const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup_1',
    name: 'Distribuidora SantaCruz S/A',
    cnpj: '61.940.292/0001-38',
    tradeName: 'SantaCruz Farma',
    contactName: 'Eduardo Martins (Gerente de Contas)',
    phone: '(11) 4004-9090',
    email: 'pedidos@santacruz.com.br',
    paymentTerms: '28 / 35 / 42 ddl',
    leadTimeDays: 1
  },
  {
    id: 'sup_2',
    name: 'Profarma Distribuidora de Produtos Farmacêuticos',
    cnpj: '45.453.214/0001-51',
    tradeName: 'Profarma Distribuição',
    contactName: 'Luciana Brandão',
    phone: '(11) 3300-8800',
    email: 'atendimento@profarma.com.br',
    paymentTerms: '21 / 28 ddl',
    leadTimeDays: 1
  },
  {
    id: 'sup_3',
    name: 'Panpharma Distribuidora de Medicamentos',
    cnpj: '02.421.421/0001-11',
    tradeName: 'Panpharma',
    contactName: 'Rodrigo Campos',
    phone: '(11) 2174-5000',
    email: 'cotacao@panpharma.com.br',
    paymentTerms: '30 / 60 ddl',
    leadTimeDays: 2
  },
  {
    id: 'sup_4',
    name: 'GAM Distribuidora Hospitalar e Farma',
    cnpj: '85.045.340/0001-89',
    tradeName: 'GAM Farma',
    contactName: 'Sabrina Nogueira',
    phone: '(48) 3461-1200',
    email: 'vendas@gam.com.br',
    paymentTerms: '30 ddl',
    leadTimeDays: 3
  }
];

export const INITIAL_PBMS: PBMPlan[] = [
  { id: 'pbm_1', name: 'Vidalink PBM', operatorCode: 'VDL-01', discountPercentage: 35, active: true },
  { id: 'pbm_2', name: 'e-Pharma Soluções', operatorCode: 'EPH-02', discountPercentage: 40, active: true },
  { id: 'pbm_3', name: 'Funcional Card', operatorCode: 'FNC-03', discountPercentage: 30, active: true },
  { id: 'pbm_4', name: 'Orizon Saúde', operatorCode: 'ORZ-04', discountPercentage: 25, active: true }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log_1',
    timestamp: '2026-10-12 09:25:14',
    userId: 'usr_admin',
    userName: 'Roberto Almeida',
    userRole: 'admin',
    branchId: 'filial_1',
    action: 'LOGIN_SISTEMA',
    module: 'mod0_seguranca',
    details: 'Autenticação bem-sucedida com duplo fator (2FA TOTP)',
    severity: 'low'
  },
  {
    id: 'log_2',
    timestamp: '2026-10-12 09:12:05',
    userId: 'usr_farmaceutico',
    userName: 'Dr. Carlos Eduardo',
    userRole: 'farmaceutico',
    branchId: 'filial_1',
    action: 'SNGPC_LIVRO_GERADO',
    module: 'mod5_fiscal',
    details: 'Gerado livro de registro específico de psicotrópicos (Portaria 344/98 Lista B1)',
    severity: 'medium'
  },
  {
    id: 'log_3',
    timestamp: '2026-10-12 08:50:33',
    userId: 'usr_caixa',
    userName: 'Mariana Silva',
    userRole: 'caixa',
    branchId: 'filial_1',
    action: 'ABERTURA_CAIXA',
    module: 'mod2_pdv',
    details: 'Abertura do Caixa PDV 01 - Fundo de troco R$ 200,00 registrado',
    severity: 'low'
  },
  {
    id: 'log_4',
    timestamp: '2026-10-11 17:40:19',
    userId: 'usr_gerente',
    userName: 'Vanessa Souza',
    userRole: 'gerente',
    branchId: 'filial_1',
    action: 'CANCELAMENTO_VENDA_AUTORIZADO',
    module: 'mod2_pdv',
    details: 'Autorização por senha gerencial: Venda cupom #10842 cancelada (cliente desistiu de item)',
    severity: 'high'
  }
];

export const INITIAL_CASHIER_SESSIONS: CashierSession[] = [
  {
    id: 'cx_sess_1',
    branchId: 'filial_1',
    terminalNumber: 'PDV-01',
    operatorId: 'usr_caixa',
    operatorName: 'Mariana Silva',
    openedAt: '2026-10-12 08:50',
    initialCash: 200.00,
    cashSales: 345.50,
    pixSales: 612.90,
    cardSales: 1480.00,
    convenioSales: 180.00,
    bleedAmount: 0.00,
    supplyAmount: 0.00,
    status: 'aberto'
  }
];

export const INITIAL_SNGPC_TRANSMISSIONS: SngpcTransmission[] = [
  {
    id: 'sngpc_001',
    periodStart: '2026-10-01',
    periodEnd: '2026-10-07',
    generationDate: '2026-10-08 14:30',
    totalEntries: 4,
    totalOutputs: 22,
    xmlHash: 'e7f89b14d23a490192ecfa8294a0d9e5',
    status: 'transmitido_sucesso',
    anvisaReceipt: 'REC-ANV-20261008-98442',
    daysRemainingToDeadline: 0,
    pharmacistResponsible: 'Dr. Carlos Eduardo Menezes',
    crf: 'CRF-SP 48.912'
  },
  {
    id: 'sngpc_002',
    periodStart: '2026-10-08',
    periodEnd: '2026-10-12',
    generationDate: '2026-10-12 09:00',
    totalEntries: 2,
    totalOutputs: 11,
    xmlHash: 'c4a17d83f98012431aa92e01b7a6d812',
    status: 'pendente',
    daysRemainingToDeadline: 3, // Alerta: prazo legal de 1 a 7 dias!
    pharmacistResponsible: 'Dr. Carlos Eduardo Menezes',
    crf: 'CRF-SP 48.912'
  }
];

export const INITIAL_FINANCIAL_ENTRIES: FinancialEntry[] = [
  {
    id: 'fin_1',
    type: 'pagar',
    description: 'NF-e 89120 - Distribuidora SantaCruz (Medicamentos Diversos)',
    category: 'Mercadorias / Estoque',
    entityName: 'Distribuidora SantaCruz S/A',
    amount: 14850.00,
    dueDate: '2026-10-25',
    status: 'aberto',
    branchId: 'filial_1',
    documentNumber: 'NF 89120/1'
  },
  {
    id: 'fin_2',
    type: 'pagar',
    description: 'NF-e 44102 - Profarma (Antimicrobianos e Especiais)',
    category: 'Mercadorias / Estoque',
    entityName: 'Profarma Distribuidora',
    amount: 8940.00,
    dueDate: '2026-10-18',
    status: 'aberto',
    branchId: 'filial_1',
    documentNumber: 'NF 44102/1'
  },
  {
    id: 'fin_3',
    type: 'pagar',
    description: 'Aluguel do Imóvel Comercial - Av. Paulista',
    category: 'Despesas Fixas / Ocupação',
    entityName: 'Imobiliária Jardins Paulista',
    amount: 12500.00,
    dueDate: '2026-10-15',
    status: 'aberto',
    branchId: 'filial_1',
    documentNumber: 'ALUG-OUT26'
  },
  {
    id: 'fin_4',
    type: 'receber',
    description: 'Repasse Faturamento PBM Vidalink - Lote 09/2026',
    category: 'PBM / Convênio',
    entityName: 'Vidalink PBM',
    amount: 6850.40,
    dueDate: '2026-10-14',
    status: 'aberto',
    branchId: 'filial_1',
    documentNumber: 'VDL-REC-0926'
  },
  {
    id: 'fin_5',
    type: 'receber',
    description: 'Reembolso Ministério da Saúde - Farmácia Popular do Brasil',
    category: 'Farmácia Popular',
    entityName: 'Fundo Nacional de Saúde (MS)',
    amount: 4120.90,
    dueDate: '2026-10-20',
    status: 'aberto',
    branchId: 'filial_1',
    documentNumber: 'FPB-SET26'
  }
];

export const INITIAL_CLINICAL_SERVICES: ClinicalServiceRecord[] = [
  {
    id: 'clin_1',
    serviceType: 'pressao_arterial',
    date: '2026-10-11 15:30',
    patientName: 'Maria Helena dos Santos',
    patientCpf: '123.456.789-00',
    patientPhone: '(11) 98765-4321',
    pharmacistName: 'Dr. Carlos Eduardo Menezes',
    pharmacistCrf: 'CRF-SP 48.912',
    branchId: 'filial_1',
    values: {
      systolic: 128,
      diastolic: 82,
      heartRate: 74,
      notes: 'Pressão dentro da meta terapêutica para paciente em uso de Losartana 50mg. Orientada sobre adesão aos horários.'
    },
    suppliesConsumed: [
      { name: 'Álcool 70% Sachê Descartável', quantity: 1 }
    ],
    declarationNumber: 'DSF-2026-00412'
  },
  {
    id: 'clin_2',
    serviceType: 'glicemia_capilar',
    date: '2026-10-12 09:15',
    patientName: 'Maria Helena dos Santos',
    patientCpf: '123.456.789-00',
    patientPhone: '(11) 98765-4321',
    pharmacistName: 'Dr. Carlos Eduardo Menezes',
    pharmacistCrf: 'CRF-SP 48.912',
    branchId: 'filial_1',
    values: {
      bloodGlucose: 108,
      glucoseState: 'jejum',
      notes: 'Glicemia de jejum excelente (108 mg/dL). Paciente em uso contínuo de Metformina.'
    },
    suppliesConsumed: [
      { name: 'Tira Reagente Guide Accu-Chek', quantity: 1 },
      { name: 'Lanceta Descartável BD', quantity: 1 },
      { name: 'Algodão c/ Álcool', quantity: 1 }
    ],
    declarationNumber: 'DSF-2026-00413'
  }
];

export const INITIAL_TRANSFERS: StockTransfer[] = [
  {
    id: 'transf_1',
    originBranchId: 'filial_1',
    destinationBranchId: 'filial_2',
    productId: 'prod_1',
    productName: 'Losartana Potássica 50mg',
    batchNumber: 'L-24091A',
    quantity: 20,
    requestedBy: 'Vanessa Souza',
    requestDate: '2026-10-11 11:00',
    status: 'aprovado',
    approvedBy: 'Roberto Almeida'
  }
];

export const INITIAL_PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: 'po_001',
    orderNumber: 'PED-2026-089',
    date: '2026-10-10 14:00',
    supplierId: 'sup_1',
    supplierName: 'Distribuidora SantaCruz S/A',
    branchId: 'filial_1',
    items: [
      { productId: 'prod_1', productName: 'Losartana Potássica 50mg', quantity: 100, unitPrice: 4.10, total: 410.00 },
      { productId: 'prod_6', productName: 'Dorflex 36 Comprimidos', quantity: 50, unitPrice: 14.20, total: 710.00 }
    ],
    totalAmount: 1120.00,
    status: 'aprovado',
    createdBy: 'Dr. Carlos Eduardo',
    approvedBy: 'Vanessa Souza'
  }
];

export const INITIAL_SNGPC_ENTRIES: SngpcEntry[] = [
  {
    id: 'sngpc_ent_1',
    branchId: 'filial_1',
    invoiceNumber: '000349182',
    invoiceSeries: '1',
    invoiceDate: '2026-10-09',
    supplierCnpj: '43.212.890/0001-33',
    supplierName: 'Distribuidora SantaCruz S/A',
    productId: 'prod_3',
    productName: 'Clonazepam 2mg (Rivotril Genérico)',
    msRegistration: '1.0181.0450.003-8',
    batchNumber: 'CNZ-2044',
    expirationDate: '2026-12-15',
    quantity: 30,
    receivedAt: '2026-10-09 10:30'
  },
  {
    id: 'sngpc_ent_2',
    branchId: 'filial_1',
    invoiceNumber: '000189021',
    invoiceSeries: '1',
    invoiceDate: '2026-10-10',
    supplierCnpj: '61.123.456/0001-88',
    supplierName: 'Profarma Distribuidora',
    productId: 'prod_4',
    productName: 'Ritalina 10mg (Metilfenidato)',
    msRegistration: '1.0068.0080.001-7',
    batchNumber: 'RIT-88102',
    expirationDate: '2027-10-30',
    quantity: 20,
    receivedAt: '2026-10-10 14:15'
  }
];

export const INITIAL_SNGPC_LOSSES: SngpcLoss[] = [
  {
    id: 'sngpc_loss_1',
    branchId: 'filial_1',
    productId: 'prod_3',
    productName: 'Clonazepam 2mg (Rivotril Genérico)',
    msRegistration: '1.0181.0450.003-8',
    batchNumber: 'CNZ-2044',
    quantity: 2,
    reason: 'avaria',
    date: '2026-10-10',
    justification: 'Frasco quebrado durante conferência física de descarregamento na antecâmara de controlados.',
    pharmacistName: 'Dr. Carlos Eduardo Menezes',
    pharmacistCrf: 'CRF-SP 48.912'
  }
];

export const INITIAL_SNGPC_SETTINGS: SngpcSettings = {
  anvisaEnvironment: 'producao',
  transmitterCpf: '048.912.384-90',
  transmitterEmail: 'rt.farmaceutico@ubjfarma.com.br',
  technicalResponsible: 'Dr. Carlos Eduardo Menezes',
  crf: '48.912',
  crfUf: 'SP',
  lastSuccessfulTransmissionDate: '2026-10-08',
  autoValidateBeforeSend: true
};

