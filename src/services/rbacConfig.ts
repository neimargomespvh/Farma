import { RoleDefinition, RolePermissions, UserRole, ModuleId, PermissionAction } from '../types/pharmacy';

export const SYSTEM_ROLES: RoleDefinition[] = [
  {
    id: 'admin',
    name: 'Administrador Master',
    description: 'Acesso irrestrito a todos os módulos, configurações globais, auditoria e segurança.',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200'
  },
  {
    id: 'gerente',
    name: 'Gerente de Loja / Geral',
    description: 'Gestão operacional completa da unidade, aprovações de compras, inventário e auditoria.',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  {
    id: 'farmaceutico',
    name: 'Farmacêutico Responsável Técnico (CRF)',
    description: 'Responsabilidade técnica legal, SNGPC Anvisa, dispensação controlada e Serviços RDC 44.',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 'caixa',
    name: 'Operador de Caixa',
    description: 'Operações de frente de caixa (PDV), emissão de NFC-e, consulta de clientes e fidelidade.',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  {
    id: 'estoquista',
    name: 'Estoquista / Conferente',
    description: 'Entrada de mercadorias via XML, conferência de lotes e validades, transferências e inventário.',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  {
    id: 'financeiro',
    name: 'Analista Financeiro',
    description: 'Gestão de contas a pagar/receber, DRE gerencial, conciliação bancária OFX e comissões.',
    badgeColor: 'bg-violet-50 text-violet-700 border-violet-200'
  },
  {
    id: 'visualizador',
    name: 'Visualizador / Auditor Externo',
    description: 'Acesso somente leitura para auditoria externa, investidores e contabilidade.',
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-200'
  }
];

export const MODULE_DEFINITIONS: { id: ModuleId; title: string; subtitle: string; icon: string }[] = [
  { id: 'mod0_seguranca', title: 'Módulo 0 - Segurança & RBAC', subtitle: 'Usuários, Perfis, Permissões Granulares & Logs', icon: 'ShieldCheck' },
  { id: 'mod1_cadastros', title: 'Módulo 1 - Cadastros & Configurações', subtitle: 'Produtos, Clientes, Médicos, Fornecedores & Fiscal', icon: 'FolderKanban' },
  { id: 'mod2_pdv', title: 'Módulo 2 - PDV (Frente de Caixa)', subtitle: 'Venda Rápida, Controlados, PBM, Farmácia Popular & NFC-e', icon: 'ShoppingCart' },
  { id: 'mod3_estoque', title: 'Módulo 3 - Estoque & Inventário', subtitle: 'Lotes/PEPS, XML NF-e, Alertas Vencimento, Curva ABC', icon: 'Boxes' },
  { id: 'mod4_compras', title: 'Módulo 4 - Compras & Cotação', subtitle: 'Sugestão Inteligente, Comparativo Fornecedores & MCC', icon: 'Truck' },
  { id: 'mod5_fiscal', title: 'Módulo 5 - Fiscal & Regulatório', subtitle: 'SNGPC Anvisa, Farmácia Popular, NFC-e/SAT & SPED', icon: 'Landmark' },
  { id: 'mod6_financeiro', title: 'Módulo 6 - Financeiro & DRE', subtitle: 'Contas Pagar/Receber, Fluxo de Caixa, DRE & Comissões', icon: 'DollarSign' },
  { id: 'mod7_crm', title: 'Módulo 7 - CRM & Fidelização', subtitle: 'Histórico Paciente, Recompra WhatsApp & Programas', icon: 'Users' },
  { id: 'mod8_servicos', title: 'Módulo 8 - Serviços Farmacêuticos', subtitle: 'RDC 44 Anvisa, Aferições, Injetáveis & Emissão DSF', icon: 'Stethoscope' },
  { id: 'mod9_multiloja', title: 'Módulo 9 - Multiloja & BI com IA', subtitle: 'Visão Consolidada de Filiais, BI com IA & Omnichannel', icon: 'Building2' },
  { id: 'mod10_utilitarios', title: 'Módulo 10 - Utilitários & Sistema', subtitle: 'Backups, Atualizações, Hardware PDV & Logs Auditoria', icon: 'Wrench' }
];

export const RBAC_MATRIX: Record<UserRole, RolePermissions> = {
  admin: {
    mod0_seguranca: { view: true, create: true, edit: true, delete: true, approve: true },
    mod1_cadastros: { view: true, create: true, edit: true, delete: true, approve: true },
    mod2_pdv: { view: true, create: true, edit: true, delete: true, approve: true },
    mod3_estoque: { view: true, create: true, edit: true, delete: true, approve: true },
    mod4_compras: { view: true, create: true, edit: true, delete: true, approve: true },
    mod5_fiscal: { view: true, create: true, edit: true, delete: true, approve: true },
    mod6_financeiro: { view: true, create: true, edit: true, delete: true, approve: true },
    mod7_crm: { view: true, create: true, edit: true, delete: true, approve: true },
    mod8_servicos: { view: true, create: true, edit: true, delete: true, approve: true },
    mod9_multiloja: { view: true, create: true, edit: true, delete: true, approve: true },
    mod10_utilitarios: { view: true, create: true, edit: true, delete: true, approve: true },
  },
  gerente: {
    mod0_seguranca: { view: true, create: true, edit: true, delete: false, approve: true },
    mod1_cadastros: { view: true, create: true, edit: true, delete: false, approve: true },
    mod2_pdv: { view: true, create: true, edit: true, delete: true, approve: true },
    mod3_estoque: { view: true, create: true, edit: true, delete: false, approve: true },
    mod4_compras: { view: true, create: true, edit: true, delete: false, approve: true },
    mod5_fiscal: { view: true, create: true, edit: true, delete: false, approve: true },
    mod6_financeiro: { view: true, create: true, edit: true, delete: false, approve: true },
    mod7_crm: { view: true, create: true, edit: true, delete: false, approve: true },
    mod8_servicos: { view: true, create: false, edit: false, delete: false, approve: false },
    mod9_multiloja: { view: true, create: false, edit: false, delete: false, approve: false }, // sua loja
    mod10_utilitarios: { view: true, create: false, edit: false, delete: false, approve: false },
  },
  farmaceutico: {
    mod0_seguranca: { view: false, create: false, edit: false, delete: false, approve: false },
    mod1_cadastros: { view: true, create: false, edit: false, delete: false, approve: false }, // consulta/sugere
    mod2_pdv: { view: true, create: true, edit: true, delete: false, approve: true }, // venda / controlados
    mod3_estoque: { view: true, create: false, edit: false, delete: false, approve: false },
    mod4_compras: { view: true, create: true, edit: false, delete: false, approve: false }, // sugerir
    mod5_fiscal: { view: true, create: true, edit: true, delete: false, approve: true }, // SNGPC e livros
    mod6_financeiro: { view: true, create: false, edit: false, delete: false, approve: false }, // resumo
    mod7_crm: { view: true, create: false, edit: false, delete: false, approve: false },
    mod8_servicos: { view: true, create: true, edit: true, delete: true, approve: true }, // RDC 44 exclusivo
    mod9_multiloja: { view: true, create: false, edit: false, delete: false, approve: false },
    mod10_utilitarios: { view: false, create: false, edit: false, delete: false, approve: false },
  },
  caixa: {
    mod0_seguranca: { view: false, create: false, edit: false, delete: false, approve: false },
    mod1_cadastros: { view: true, create: false, edit: false, delete: false, approve: false }, // somente consulta de preço/estoque
    mod2_pdv: { view: true, create: true, edit: false, delete: false, approve: false }, // venda normal (cancelar exige supervisor)
    mod3_estoque: { view: true, create: false, edit: false, delete: false, approve: false }, // consulta rápida
    mod4_compras: { view: false, create: false, edit: false, delete: false, approve: false },
    mod5_fiscal: { view: false, create: false, edit: false, delete: false, approve: false },
    mod6_financeiro: { view: false, create: false, edit: false, delete: false, approve: false },
    mod7_crm: { view: true, create: true, edit: false, delete: false, approve: false }, // consulta e cadastra cliente no caixa
    mod8_servicos: { view: false, create: false, edit: false, delete: false, approve: false },
    mod9_multiloja: { view: false, create: false, edit: false, delete: false, approve: false },
    mod10_utilitarios: { view: false, create: false, edit: false, delete: false, approve: false },
  },
  estoquista: {
    mod0_seguranca: { view: false, create: false, edit: false, delete: false, approve: false },
    mod1_cadastros: { view: true, create: false, edit: false, delete: false, approve: false }, // visualiza produtos
    mod2_pdv: { view: false, create: false, edit: false, delete: false, approve: false },
    mod3_estoque: { view: true, create: true, edit: true, delete: false, approve: false }, // entrada, contagem (baixas exigem gerente)
    mod4_compras: { view: true, create: false, edit: false, delete: false, approve: false }, // recebe mercadoria
    mod5_fiscal: { view: false, create: false, edit: false, delete: false, approve: false },
    mod6_financeiro: { view: false, create: false, edit: false, delete: false, approve: false },
    mod7_crm: { view: false, create: false, edit: false, delete: false, approve: false },
    mod8_servicos: { view: false, create: false, edit: false, delete: false, approve: false },
    mod9_multiloja: { view: false, create: false, edit: false, delete: false, approve: false },
    mod10_utilitarios: { view: false, create: false, edit: false, delete: false, approve: false },
  },
  financeiro: {
    mod0_seguranca: { view: false, create: false, edit: false, delete: false, approve: false },
    mod1_cadastros: { view: false, create: false, edit: false, delete: false, approve: false },
    mod2_pdv: { view: false, create: false, edit: false, delete: false, approve: false },
    mod3_estoque: { view: true, create: false, edit: false, delete: false, approve: false }, // consulta valor estoque
    mod4_compras: { view: true, create: false, edit: false, delete: false, approve: false }, // consulta pedidos para previsão
    mod5_fiscal: { view: true, create: false, edit: false, delete: false, approve: false }, // consulta notas e impostos
    mod6_financeiro: { view: true, create: true, edit: true, delete: true, approve: true }, // total
    mod7_crm: { view: false, create: false, edit: false, delete: false, approve: false },
    mod8_servicos: { view: false, create: false, edit: false, delete: false, approve: false },
    mod9_multiloja: { view: true, create: false, edit: false, delete: false, approve: false }, // visão consolidada
    mod10_utilitarios: { view: false, create: false, edit: false, delete: false, approve: false },
  },
  visualizador: {
    mod0_seguranca: { view: false, create: false, edit: false, delete: false, approve: false },
    mod1_cadastros: { view: true, create: false, edit: false, delete: false, approve: false },
    mod2_pdv: { view: false, create: false, edit: false, delete: false, approve: false },
    mod3_estoque: { view: true, create: false, edit: false, delete: false, approve: false },
    mod4_compras: { view: true, create: false, edit: false, delete: false, approve: false },
    mod5_fiscal: { view: true, create: false, edit: false, delete: false, approve: false },
    mod6_financeiro: { view: true, create: false, edit: false, delete: false, approve: false },
    mod7_crm: { view: true, create: false, edit: false, delete: false, approve: false },
    mod8_servicos: { view: true, create: false, edit: false, delete: false, approve: false },
    mod9_multiloja: { view: true, create: false, edit: false, delete: false, approve: false },
    mod10_utilitarios: { view: false, create: false, edit: false, delete: false, approve: false },
  }
};

export function checkPermission(
  role: UserRole, 
  moduleId: ModuleId, 
  action: PermissionAction, 
  customMatrix?: Record<UserRole, RolePermissions>
): boolean {
  if (moduleId === 'dashboard') return true;
  const matrix = customMatrix || RBAC_MATRIX;
  const rolePerms = matrix[role];
  if (!rolePerms) return false;
  const modulePerms = rolePerms[moduleId];
  if (!modulePerms) return false;
  return !!modulePerms[action];
}
