import { z } from 'zod';

// Validador matemático de CPF (algoritmo módulo 11 brasileiro)
export function validateCPF(cpf: string): boolean {
  const cleanCPF = cpf.replace(/\D/g, '');
  if (cleanCPF.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cleanCPF)) return false; // Bloqueia 111.111.111-11, etc.

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleanCPF.charAt(i), 10) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cleanCPF.charAt(9), 10)) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleanCPF.charAt(i), 10) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cleanCPF.charAt(10), 10)) return false;

  return true;
}

// Schema de Lote
export const batchItemSchema = z.object({
  id: z.string().min(1, 'ID do lote é obrigatório'),
  batchNumber: z.string().min(1, 'Número do lote é obrigatório'),
  expirationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data de validade inválida (formato AAAA-MM-DD)'),
  quantity: z.number().int().min(0, 'Quantidade não pode ser negativa'),
  costPrice: z.number().positive('Preço de custo deve ser maior que zero'),
  entryDate: z.string().min(1, 'Data de entrada obrigatória'),
  supplierId: z.string().min(1, 'Fornecedor obrigatório')
});

// Schema de Produto
export const productSchema = z.object({
  id: z.string().optional(),
  branchId: z.string().optional(),
  code: z.string().min(2, 'Código do produto obrigatório'),
  ean: z.string().regex(/^\d{8,14}$/, 'EAN deve conter entre 8 e 14 dígitos numéricos'),
  name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  activePrinciple: z.string().min(2, 'Princípio ativo obrigatório'),
  presentation: z.string().min(2, 'Apresentação obrigatória'),
  manufacturer: z.string().min(2, 'Fabricante obrigatório'),
  category: z.enum([
    'controlado_a1',
    'controlado_b1',
    'controlado_c1',
    'antimicrobiano',
    'referencia',
    'generico',
    'similar',
    'mip',
    'correlato'
  ]),
  msRegistration: z.string().refine(val => val.replace(/\D/g, '').length === 13, {
    message: 'Registro MS/Anvisa deve conter exatamente 13 dígitos numéricos'
  }),
  unit: z.string().min(1, 'Unidade obrigatória'),
  costPrice: z.number().min(0.01, 'Preço de custo deve ser positivo'),
  salePrice: z.number().min(0.01, 'Preço de venda deve ser positivo'),
  pmc: z.number().min(0.01, 'PMC (CMED) deve ser positivo'),
  stockMin: z.number().min(0, 'Estoque mínimo não pode ser negativo'),
  stockMax: z.number().min(1, 'Estoque máximo deve ser maior que zero'),
  currentStock: z.number().min(0, 'Estoque atual não pode ser negativo'),
  abcCurve: z.enum(['A', 'B', 'C']),
  requiresPrescription: z.boolean(),
  farmaciaPopular: z.boolean(),
  pbmEligible: z.boolean(),
  ncm: z.string().refine(val => val.replace(/\D/g, '').length === 8, {
    message: 'NCM deve conter 8 dígitos numéricos'
  }),
  cest: z.string().optional().default(''),
  icmsAliquot: z.number().min(0).max(100),
  batches: z.array(batchItemSchema).optional().default([])
}).refine(data => data.salePrice <= data.pmc, {
  message: 'Preço de venda não pode ultrapassar o Preço Máximo ao Consumidor (CMED)',
  path: ['salePrice']
});

// Schema de Cliente
export const clientSchema = z.object({
  id: z.string().optional(),
  branchId: z.string().optional(),
  name: z.string().min(3, 'Nome completo deve ter pelo menos 3 caracteres'),
  cpf: z.string().refine(val => !val || validateCPF(val), {
    message: 'CPF inválido no algoritmo oficial da Receita Federal'
  }),
  phone: z.string().min(8, 'Telefone deve conter DDD + número'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  birthDate: z.string().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  loyaltyPoints: z.number().optional().default(0),
  cashbackBalance: z.number().optional().default(0),
  creditLimit: z.number().optional().default(500),
  convenio: z.string().optional(),
  chronicConditions: z.array(z.string()).optional(),
  continuousMedications: z.array(z.string()).optional(),
  lastPurchaseDate: z.string().optional()
});

// Validador matemático de CNPJ (algoritmo módulo 11 brasileiro)
export function validateCNPJ(cnpj: string): boolean {
  const cleanCNPJ = cnpj.replace(/\D/g, '');
  if (cleanCNPJ.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(cleanCNPJ)) return false;

  let length = cleanCNPJ.length - 2;
  let numbers = cleanCNPJ.substring(0, length);
  const digits = cleanCNPJ.substring(length);
  let sum = 0;
  let pos = length - 7;

  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }

  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(0), 10)) return false;

  length = length + 1;
  numbers = cleanCNPJ.substring(0, length);
  sum = 0;
  pos = length - 7;

  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i), 10) * pos--;
    if (pos < 2) pos = 9;
  }

  result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
  if (result !== parseInt(digits.charAt(1), 10)) return false;

  return true;
}

// Schema de Usuário do Sistema
export const userSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, 'Nome do operador deve ter no mínimo 3 caracteres'),
  username: z.string().min(3, 'Login deve conter pelo menos 3 caracteres')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Login deve conter apenas letras, números, ponto ou traço'),
  password: z.string().min(4, 'A senha deve conter no mínimo 4 caracteres').optional().or(z.literal('')),
  email: z.string().email('E-mail corporativo inválido'),
  role: z.enum(['admin', 'gerente', 'farmaceutico', 'balconista', 'caixa', 'fiscal']),
  branchIds: z.array(z.string()).default([]),
  crf: z.string().optional().default(''),
  twoFactorEnabled: z.boolean().default(false),
  active: z.boolean().default(true)
}).refine(data => {
  if (data.role === 'farmaceutico' && (!data.crf || data.crf.trim().length < 4)) {
    return false;
  }
  return true;
}, {
  message: 'O CRF é obrigatório para o perfil Farmacêutico Responsável Técnico (RDC 44 & SNGPC)',
  path: ['crf']
});

// Schema de Empresa / Filial
export const branchSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(2, 'Código da filial obrigatório (ex: FIL-01)'),
  name: z.string().min(3, 'Razão Social / Nome da Empresa obrigatório'),
  cnpj: z.string().refine(val => validateCNPJ(val), {
    message: 'CNPJ inválido no algoritmo oficial da Receita Federal'
  }),
  address: z.string().min(5, 'Endereço completo obrigatório'),
  city: z.string().min(2, 'Cidade obrigatória'),
  state: z.string().length(2, 'UF deve conter exatamente 2 letras'),
  phone: z.string().min(8, 'Telefone com DDD obrigatório'),
  pharmacistResponsible: z.string().min(3, 'Farmacêutico RT obrigatório'),
  crf: z.string().min(3, 'CRF do responsável obrigatório')
});

// Schema de Item de Venda PDV
export const saleItemSchema = z.object({
  product: z.object({
    id: z.string(),
    code: z.string(),
    ean: z.string(),
    name: z.string(),
    salePrice: z.number().positive(),
    pmc: z.number().positive(),
    category: z.string()
  }),
  quantity: z.number().int().positive('Quantidade deve ser positiva'),
  unitPrice: z.number().positive('Preço unitário deve ser positivo'),
  totalPrice: z.number().positive('Preço total deve ser positivo'),
  discount: z.number().min(0, 'Desconto não pode ser negativo'),
  selectedBatch: z.string().optional()
});

// Schema de Venda PDV Completa
export const saleSchema = z.object({
  id: z.string().optional(),
  code: z.string().optional(),
  branchId: z.string().min(1, 'Filial obrigatória'),
  operatorId: z.string().min(1, 'Operador obrigatório'),
  operatorName: z.string().min(1, 'Nome do operador obrigatório'),
  items: z.array(saleItemSchema).min(1, 'A venda deve conter pelo menos 1 item'),
  subtotal: z.number().min(0),
  discountTotal: z.number().min(0),
  total: z.number().positive('Total da venda deve ser maior que zero'),
  paymentMethod: z.enum(['dinheiro', 'pix', 'cartao_credito', 'cartao_debito', 'convenio', 'farmacia_popular']),
  clientId: z.string().optional(),
  clientCpf: z.string().optional(),
  clientName: z.string().optional(),
  status: z.enum(['concluida', 'cancelada']).default('concluida')
});

// Schema de Movimento de Caixa (Sangria / Suprimento)
export const cashierMovementSchema = z.object({
  type: z.enum(['sangria', 'suprimento']),
  amount: z.number().positive('O valor deve ser maior que zero'),
  reason: z.string().min(3, 'A justificativa do movimento é obrigatória')
});

// Schema de Lançamento Financeiro
export const financialEntrySchema = z.object({
  id: z.string().optional(),
  branchId: z.string().min(1, 'Filial obrigatória'),
  type: z.enum(['receita', 'despesa']),
  category: z.string().min(2, 'Categoria obrigatória'),
  description: z.string().min(3, 'Descrição obrigatória'),
  amount: z.number().positive('O valor deve ser maior que zero'),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data de vencimento inválida (AAAA-MM-DD)'),
  status: z.enum(['pendente', 'pago', 'cancelado']).default('pendente')
});

// Schema de Serviço Clínico (RDC 44)
export const clinicalServiceSchema = z.object({
  patientName: z.string().min(3, 'Nome do paciente obrigatório'),
  patientCpf: z.string().refine(val => !val || validateCPF(val), {
    message: 'CPF do paciente inválido'
  }),
  serviceType: z.enum(['afericao_pressao', 'teste_glicemia', 'aplicacao_injetavel', 'orientacao_farmaceutica', 'afericao_temperatura']),
  notes: z.string().optional().default('')
});

// Schema de Prescritor (CRM/CRO/CRMV)
export const prescriberSchema = z.object({
  name: z.string().min(3, 'Nome do prescritor obrigatório'),
  crm: z.string().min(2, 'Número de registro no conselho obrigatório'),
  crmState: z.string().length(2, 'UF do conselho deve conter 2 letras'),
  specialty: z.string().optional().default('')
});

// Schema de Retenção de Receita Controlada (SNGPC)
export const controlledPrescriptionSchema = z.object({
  prescriptionNumber: z.string().min(1, 'Número da receita obrigatório'),
  prescriptionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data da receita inválida'),
  prescriptionType: z.enum(['receita_branca', 'receita_azul_b', 'receita_amarela_a', 'antimicrobiano']),
  prescriberName: z.string().min(3, 'Nome do prescritor obrigatório'),
  prescriberCrm: z.string().min(2, 'CRM do prescritor obrigatório'),
  prescriberUf: z.string().length(2, 'UF do prescritor obrigatória'),
  buyerName: z.string().min(3, 'Nome do comprador obrigatório'),
  buyerCpf: z.string().min(5, 'CPF do comprador obrigatório'),
  buyerRg: z.string().optional().default(''),
  buyerPhone: z.string().optional().default('')
});

export type UserFormData = z.infer<typeof userSchema>;
export type BranchFormData = z.infer<typeof branchSchema>;
export type SaleFormData = z.infer<typeof saleSchema>;
export type FinancialEntryFormData = z.infer<typeof financialEntrySchema>;
export type CashierMovementFormData = z.infer<typeof cashierMovementSchema>;
export type ProductFormData = z.infer<typeof productSchema>;
export type ClientFormData = z.infer<typeof clientSchema>;
export type PrescriberFormData = z.infer<typeof prescriberSchema>;
export type ControlledPrescriptionFormData = z.infer<typeof controlledPrescriptionSchema>;
