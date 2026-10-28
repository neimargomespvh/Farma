/**
 * Esquema completo de banco de dados PostgreSQL para Supabase
 * FarmaCore ERP / UbjFarma
 * Conexão: db.evcbrtpqhbiiliiklhbe.supabase.co:5432
 */

export const SUPABASE_DEFAULT_HOST = 'db.evcbrtpqhbiiliiklhbe.supabase.co';
export const SUPABASE_DEFAULT_PORT = 5432;
export const SUPABASE_DEFAULT_USER = 'postgres';
export const SUPABASE_DEFAULT_DATABASE = 'postgres';
export const SUPABASE_DEFAULT_PROJECT_REF = 'evcbrtpqhbiiliiklhbe';

export const SUPABASE_SQL_SCHEMA = `
-- ============================================================
-- SCHEMA FARMACÊUTICO COMPLETO PARA SUPABASE
-- Projeto: FarmaCore / UbjFarma
-- Host: db.evcbrtpqhbiiliiklhbe.supabase.co:5432
-- ============================================================

-- Habilitar extensões úteis
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABELA DE FILIAIS (BRANCHES)
CREATE TABLE IF NOT EXISTS farma_branches (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  cnpj TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  phone TEXT,
  pharmacist_responsible TEXT,
  crf TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABELA DE USUÁRIOS E PERFIS RBAC
CREATE TABLE IF NOT EXISTS farma_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  email TEXT,
  role TEXT NOT NULL,
  branch_ids JSONB DEFAULT '[]'::jsonb,
  active BOOLEAN DEFAULT TRUE,
  two_factor_enabled BOOLEAN DEFAULT FALSE,
  last_login TIMESTAMPTZ,
  crf TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABELA DE PRODUTOS E MEDICAMENTOS
CREATE TABLE IF NOT EXISTS farma_products (
  id TEXT PRIMARY KEY,
  code TEXT,
  ean TEXT NOT NULL,
  name TEXT NOT NULL,
  active_principle TEXT,
  presentation TEXT,
  manufacturer TEXT,
  category TEXT NOT NULL,
  ms_registration TEXT,
  unit TEXT DEFAULT 'UN',
  cost_price NUMERIC(12,2) DEFAULT 0.00,
  sale_price NUMERIC(12,2) DEFAULT 0.00,
  pmc NUMERIC(12,2) DEFAULT 0.00,
  stock_min INTEGER DEFAULT 5,
  stock_max INTEGER DEFAULT 100,
  current_stock INTEGER DEFAULT 0,
  abc_curve TEXT DEFAULT 'B',
  batches JSONB DEFAULT '[]'::jsonb,
  requires_prescription BOOLEAN DEFAULT FALSE,
  farmacia_popular BOOLEAN DEFAULT FALSE,
  pbm_eligible BOOLEAN DEFAULT FALSE,
  ncm TEXT,
  cest TEXT,
  icms_aliquot NUMERIC(5,2) DEFAULT 18.00,
  branch_id TEXT REFERENCES farma_branches(id),
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3b. TABELA DE LOTES DE MEDICAMENTOS (PEPS / RDC 44 ANVISA)
CREATE TABLE IF NOT EXISTS farma_batches (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES farma_products(id) ON DELETE CASCADE,
  branch_id TEXT REFERENCES farma_branches(id) ON DELETE CASCADE,
  batch_number TEXT NOT NULL,
  expiration_date DATE NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  cost_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  entry_date DATE DEFAULT CURRENT_DATE,
  supplier_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABELA DE CLIENTES E PACIENTES (CRM/FIDELIDADE)
CREATE TABLE IF NOT EXISTS farma_clients (
  id TEXT PRIMARY KEY,
  branch_id TEXT REFERENCES farma_branches(id),
  name TEXT NOT NULL,
  cpf TEXT,
  phone TEXT,
  email TEXT,
  birth_date TEXT,
  address TEXT,
  loyalty_points NUMERIC(10,2) DEFAULT 0,
  cashback_balance NUMERIC(10,2) DEFAULT 0,
  credit_limit NUMERIC(10,2) DEFAULT 0,
  convenio TEXT,
  chronic_conditions JSONB DEFAULT '[]'::jsonb,
  continuous_medications JSONB DEFAULT '[]'::jsonb,
  last_purchase_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABELA DE MÉDICOS E PRESCRITORES (CRM)
CREATE TABLE IF NOT EXISTS farma_prescribers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  crm TEXT NOT NULL,
  crm_state TEXT NOT NULL,
  specialty TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABELA DE FORNECEDORES E DISTRIBUIDORAS
CREATE TABLE IF NOT EXISTS farma_suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  cnpj TEXT,
  trade_name TEXT,
  contact_name TEXT,
  phone TEXT,
  email TEXT,
  payment_terms TEXT,
  lead_time_days INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TABELA DE PBMS E CONVÊNIOS
CREATE TABLE IF NOT EXISTS farma_pbms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  operator_code TEXT,
  discount_percentage NUMERIC(5,2) DEFAULT 0.00,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. TABELA DE VENDAS E NFC-E (PDV)
CREATE TABLE IF NOT EXISTS farma_sales (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  branch_id TEXT NOT NULL,
  operator_id TEXT NOT NULL,
  operator_name TEXT,
  client_id TEXT,
  client_name TEXT,
  client_cpf TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(12,2) NOT NULL,
  discount_total NUMERIC(12,2) DEFAULT 0.00,
  total NUMERIC(12,2) NOT NULL,
  payment_method TEXT NOT NULL,
  payment_details JSONB,
  nfce_number TEXT,
  nfce_access_key TEXT,
  nfce_qrcode_url TEXT,
  status TEXT DEFAULT 'concluida',
  cancellation_reason TEXT,
  cancelled_by TEXT,
  controlled_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. TABELA DE SESSÕES DE CAIXA (ABERTURA/FECHAMENTO/SANGRIA)
CREATE TABLE IF NOT EXISTS farma_cashier_sessions (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL,
  terminal_number TEXT NOT NULL,
  operator_id TEXT NOT NULL,
  operator_name TEXT,
  opened_at TIMESTAMPTZ NOT NULL,
  closed_at TIMESTAMPTZ,
  initial_cash NUMERIC(12,2) DEFAULT 0.00,
  cash_sales NUMERIC(12,2) DEFAULT 0.00,
  pix_sales NUMERIC(12,2) DEFAULT 0.00,
  card_sales NUMERIC(12,2) DEFAULT 0.00,
  convenio_sales NUMERIC(12,2) DEFAULT 0.00,
  bleed_amount NUMERIC(12,2) DEFAULT 0.00,
  supply_amount NUMERIC(12,2) DEFAULT 0.00,
  final_counted_cash NUMERIC(12,2),
  discrepancy NUMERIC(12,2) DEFAULT 0.00,
  status TEXT DEFAULT 'aberto',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. TABELA DE SNGPC ANVISA (RDC 22/2014)
CREATE TABLE IF NOT EXISTS farma_sngpc (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL,
  period_start DATE,
  period_end DATE,
  generation_date TIMESTAMPTZ DEFAULT NOW(),
  total_entries INTEGER DEFAULT 0,
  total_outputs INTEGER DEFAULT 0,
  xml_hash TEXT,
  status TEXT DEFAULT 'pendente',
  anvisa_receipt TEXT,
  days_remaining_to_deadline INTEGER DEFAULT 7,
  pharmacist_responsible TEXT,
  crf TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. TABELA FINANCEIRA (CONTAS A PAGAR E RECEBER)
CREATE TABLE IF NOT EXISTS farma_financial_entries (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  due_date DATE NOT NULL,
  payment_date DATE,
  status TEXT DEFAULT 'aberto',
  document_number TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. TABELA DE SERVIÇOS FARMACÊUTICOS RDC 44 (DSF)
CREATE TABLE IF NOT EXISTS farma_clinical_services (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL,
  service_type TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  patient_name TEXT NOT NULL,
  patient_cpf TEXT NOT NULL,
  patient_phone TEXT,
  pharmacist_name TEXT NOT NULL,
  pharmacist_crf TEXT NOT NULL,
  values JSONB DEFAULT '{}'::jsonb,
  supplies_consumed JSONB DEFAULT '[]'::jsonb,
  declaration_number TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. TABELA DE TRANSFERÊNCIAS ENTRE FILIAIS
CREATE TABLE IF NOT EXISTS farma_transfers (
  id TEXT PRIMARY KEY,
  origin_branch_id TEXT NOT NULL,
  destination_branch_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  batch_number TEXT,
  quantity INTEGER NOT NULL,
  requested_by TEXT NOT NULL,
  request_date TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'pendente',
  approved_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. TABELA DE PEDIDOS DE COMPRA
CREATE TABLE IF NOT EXISTS farma_purchase_orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  supplier_id TEXT NOT NULL,
  supplier_name TEXT NOT NULL,
  branch_id TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC(12,2) NOT NULL,
  status TEXT DEFAULT 'rascunho',
  created_by TEXT NOT NULL,
  approved_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. TABELA DE TRILHA DE AUDITORIA FORENSE (LGPD & ANVISA)
CREATE TABLE IF NOT EXISTS farma_audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  branch_id TEXT NOT NULL,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  details TEXT NOT NULL,
  severity TEXT DEFAULT 'low',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. TABELA DE CONFIGURAÇÕES E PARÂMETROS
CREATE TABLE IF NOT EXISTS farma_settings (
  id TEXT PRIMARY KEY DEFAULT 'primary',
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. TABELA DE MATRIZ RBAC POR FILIAL
CREATE TABLE IF NOT EXISTS farma_branch_rbac (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL REFERENCES farma_branches(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  module_id TEXT NOT NULL,
  can_view BOOLEAN DEFAULT FALSE,
  can_create BOOLEAN DEFAULT FALSE,
  can_edit BOOLEAN DEFAULT FALSE,
  can_delete BOOLEAN DEFAULT FALSE,
  can_approve BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(branch_id, role, module_id)
);

-- ÍNDICES DE PERFORMANCE E PESQUISA
CREATE INDEX IF NOT EXISTS idx_farma_products_ean ON farma_products(ean);
CREATE INDEX IF NOT EXISTS idx_farma_products_name ON farma_products(name);
CREATE INDEX IF NOT EXISTS idx_farma_batches_product ON farma_batches(product_id);
CREATE INDEX IF NOT EXISTS idx_farma_batches_exp ON farma_batches(expiration_date);
CREATE INDEX IF NOT EXISTS idx_farma_sales_timestamp ON farma_sales(timestamp);
CREATE INDEX IF NOT EXISTS idx_farma_sales_branch ON farma_sales(branch_id);
CREATE INDEX IF NOT EXISTS idx_farma_audit_timestamp ON farma_audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_farma_clients_cpf ON farma_clients(cpf);

-- ROW LEVEL SECURITY (RLS) - POLÍTICAS DE ACESSO POR FILIAL E MASTER
ALTER TABLE farma_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE farma_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE farma_financial_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE farma_branch_rbac ENABLE ROW LEVEL SECURITY;

-- Política: Usuário Master (Admin) possui acesso irrestrito a todas as filiais
-- Usuários locais operam exclusivamente na sua filial cadastrada
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'master_full_access_sales') THEN
    CREATE POLICY master_full_access_sales ON farma_sales
      FOR ALL USING (
        current_setting('request.jwt.claim.role', true) = 'admin' OR
        branch_id = current_setting('request.jwt.claim.branch_id', true)
      );
  END IF;
END $$;
`;
