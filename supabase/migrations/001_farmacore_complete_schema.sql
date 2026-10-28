-- ============================================================================
-- FARMACORE ERP / UBJFARMA
-- Migração Completa: Schema + Índices + RLS + Triggers
-- Versão: 1.0.0
-- Data: 2026-10-21
--
-- Como usar:
-- 1. Abra o SQL Editor do seu projeto Supabase
-- 2. Cole e execute este script completo
-- 3. Verifique se não houve erros
-- 4. Configure as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no frontend
-- ============================================================================

-- ============================================================================
-- 1. EXTENSÕES
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 2. FUNÇÕES AUXILIARES
-- ============================================================================

-- Atualiza automaticamente a coluna updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Gera hash SHA-256 (para auditoria)
CREATE OR REPLACE FUNCTION public.generate_sha256(input TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN encode(digest(input, 'sha256'), 'hex');
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- 3. TABELAS PRINCIPAIS
-- ============================================================================

-- -----------------------------------------------------------------------------
-- 3.1 FILIAIS (BRANCHES)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_branches (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code                  TEXT NOT NULL,
  name                  TEXT NOT NULL,
  cnpj                  TEXT,
  address               TEXT,
  city                  TEXT,
  state                 TEXT CHECK (state IS NULL OR char_length(state) = 2),
  phone                 TEXT,
  pharmacist_responsible TEXT,
  crf                   TEXT,
  active                BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.farma_branches IS 'Filiais / Unidades da rede farmacêutica';

-- -----------------------------------------------------------------------------
-- 3.2 PERFIS DE USUÁRIO (vinculados ao auth.users do Supabase)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_profiles (
  id                    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name                  TEXT NOT NULL,
  username              TEXT UNIQUE NOT NULL,
  email                 TEXT,
  role                  TEXT NOT NULL CHECK (role IN (
                          'admin', 'gerente', 'farmaceutico', 'caixa',
                          'estoquista', 'financeiro', 'visualizador'
                        )),
  branch_ids            UUID[] NOT NULL DEFAULT '{}',
  active                BOOLEAN NOT NULL DEFAULT true,
  two_factor_enabled    BOOLEAN NOT NULL DEFAULT false,
  totp_secret           TEXT,                    -- armazenar criptografado em produção
  crf                   TEXT,                    -- para farmacêuticos
  last_login            TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.farma_profiles IS 'Perfis de usuário vinculados ao auth.users. Nunca armazenar senha aqui.';

-- -----------------------------------------------------------------------------
-- 3.3 PRODUTOS / MEDICAMENTOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_products (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id             UUID REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  code                  TEXT,
  ean                   TEXT NOT NULL,
  name                  TEXT NOT NULL,
  active_principle      TEXT,
  presentation          TEXT,
  manufacturer          TEXT,
  category              TEXT NOT NULL CHECK (category IN (
                          'controlado_a1', 'controlado_b1', 'controlado_c1',
                          'antimicrobiano', 'referencia', 'generico',
                          'similar', 'mip', 'correlato'
                        )),
  ms_registration       TEXT,                    -- Registro MS 13 dígitos
  unit                  TEXT NOT NULL DEFAULT 'UN',
  cost_price            NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  sale_price            NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  pmc                   NUMERIC(12,2) NOT NULL DEFAULT 0.00,  -- Preço Máximo ao Consumidor (CMED)
  stock_min             INTEGER NOT NULL DEFAULT 5,
  stock_max             INTEGER NOT NULL DEFAULT 100,
  abc_curve             TEXT NOT NULL DEFAULT 'B' CHECK (abc_curve IN ('A', 'B', 'C')),
  requires_prescription BOOLEAN NOT NULL DEFAULT false,
  farmacia_popular      BOOLEAN NOT NULL DEFAULT false,
  pbm_eligible          BOOLEAN NOT NULL DEFAULT false,
  ncm                   TEXT,
  cest                  TEXT,
  icms_aliquot          NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  active                BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.farma_products IS 'Cadastro de produtos e medicamentos. Estoque físico fica em farma_batches.';

-- -----------------------------------------------------------------------------
-- 3.4 LOTES (normalizado – essencial para PEPS/FIFO)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_batches (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id            UUID NOT NULL REFERENCES public.farma_products(id) ON DELETE CASCADE,
  branch_id             UUID NOT NULL REFERENCES public.farma_branches(id) ON DELETE CASCADE,
  batch_number          TEXT NOT NULL,
  expiration_date       DATE NOT NULL,
  quantity              INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  cost_price            NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  entry_date            DATE NOT NULL DEFAULT CURRENT_DATE,
  supplier_id           UUID,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, branch_id, batch_number)
);

COMMENT ON TABLE public.farma_batches IS 'Lotes por produto e filial. Base do controle PEPS/FIFO e validade.';

-- -----------------------------------------------------------------------------
-- 3.5 CLIENTES / PACIENTES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_clients (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id             UUID REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name                  TEXT NOT NULL,
  cpf                   TEXT,
  phone                 TEXT,
  email                 TEXT,
  birth_date            DATE,
  address               TEXT,
  loyalty_points        NUMERIC(10,2) NOT NULL DEFAULT 0,
  cashback_balance      NUMERIC(10,2) NOT NULL DEFAULT 0,
  credit_limit          NUMERIC(10,2) NOT NULL DEFAULT 0,
  convenio              TEXT,
  chronic_conditions    JSONB NOT NULL DEFAULT '[]'::jsonb,
  continuous_medications JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_purchase_date    TIMESTAMPTZ,
  active                BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.6 PRESCRITORES (médicos)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_prescribers (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id             UUID REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name                  TEXT NOT NULL,
  crm                   TEXT NOT NULL,
  crm_state             TEXT NOT NULL CHECK (char_length(crm_state) = 2),
  specialty             TEXT,
  phone                 TEXT,
  active                BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.7 FORNECEDORES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_suppliers (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id             UUID REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name                  TEXT NOT NULL,
  cnpj                  TEXT,
  trade_name            TEXT,
  contact_name          TEXT,
  phone                 TEXT,
  email                 TEXT,
  payment_terms         TEXT,
  lead_time_days        INTEGER NOT NULL DEFAULT 1,
  active                BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.8 PBMs / CONVÊNIOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_pbms (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                  TEXT NOT NULL,
  operator_code         TEXT,
  discount_percentage   NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  active                BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.9 VENDAS (PDV)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_sales (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code                  TEXT NOT NULL,
  timestamp             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  branch_id             UUID NOT NULL REFERENCES public.farma_branches(id),
  operator_id           UUID NOT NULL REFERENCES public.farma_profiles(id),
  operator_name         TEXT,
  client_id             UUID REFERENCES public.farma_clients(id) ON DELETE SET NULL,
  client_name           TEXT,
  client_cpf            TEXT,
  items                 JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal              NUMERIC(12,2) NOT NULL,
  discount_total        NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  total                 NUMERIC(12,2) NOT NULL,
  payment_method        TEXT NOT NULL CHECK (payment_method IN (
                          'dinheiro', 'pix', 'cartao_credito', 'cartao_debito',
                          'convenio', 'farmacia_popular'
                        )),
  payment_details       JSONB,
  nfce_number           TEXT,
  nfce_access_key       TEXT,
  nfce_qrcode_url       TEXT,
  status                TEXT NOT NULL DEFAULT 'concluida' CHECK (status IN (
                          'concluida', 'cancelada', 'offline_pendente'
                        )),
  cancellation_reason   TEXT,
  cancelled_by          UUID REFERENCES public.farma_profiles(id),
  controlled_data       JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON COLUMN public.farma_sales.items IS 'Array JSON de itens da venda (produto, lote, qtd, preços). Normalizar futuramente se necessário.';

-- -----------------------------------------------------------------------------
-- 3.10 SESSÕES DE CAIXA
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_cashier_sessions (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id             UUID NOT NULL REFERENCES public.farma_branches(id),
  terminal_number       TEXT NOT NULL,
  operator_id           UUID NOT NULL REFERENCES public.farma_profiles(id),
  operator_name         TEXT,
  opened_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at             TIMESTAMPTZ,
  initial_cash          NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  cash_sales            NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  pix_sales             NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  card_sales            NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  convenio_sales        NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  bleed_amount          NUMERIC(12,2) NOT NULL DEFAULT 0.00,  -- sangria
  supply_amount         NUMERIC(12,2) NOT NULL DEFAULT 0.00,  -- suprimento
  final_counted_cash    NUMERIC(12,2),
  discrepancy           NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  status                TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto', 'fechado')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.11 SNGPC (Anvisa)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_sngpc (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id             UUID NOT NULL REFERENCES public.farma_branches(id),
  period_start          DATE NOT NULL,
  period_end            DATE NOT NULL,
  generation_date       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_entries         INTEGER NOT NULL DEFAULT 0,
  total_outputs         INTEGER NOT NULL DEFAULT 0,
  xml_content           TEXT,                    -- XML completo (opcional)
  xml_hash              TEXT,                    -- SHA-256 do XML
  status                TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN (
                          'pendente', 'enviado', 'homologado', 'rejeitado'
                        )),
  anvisa_receipt        TEXT,
  days_remaining_to_deadline INTEGER DEFAULT 7,
  pharmacist_responsible TEXT,
  crf                   TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.12 LANÇAMENTOS FINANCEIROS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_financial_entries (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id             UUID NOT NULL REFERENCES public.farma_branches(id),
  type                  TEXT NOT NULL CHECK (type IN ('pagar', 'receber')),
  description           TEXT NOT NULL,
  category              TEXT NOT NULL,
  entity_name           TEXT NOT NULL,
  amount                NUMERIC(12,2) NOT NULL,
  due_date              DATE NOT NULL,
  payment_date          DATE,
  status                TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto', 'pago', 'cancelado')),
  document_number       TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.13 SERVIÇOS FARMACÊUTICOS (RDC 44)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_clinical_services (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id             UUID NOT NULL REFERENCES public.farma_branches(id),
  service_type          TEXT NOT NULL,
  date                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  patient_name          TEXT NOT NULL,
  patient_cpf           TEXT NOT NULL,
  patient_phone         TEXT,
  pharmacist_name       TEXT NOT NULL,
  pharmacist_crf        TEXT NOT NULL,
  values                JSONB NOT NULL DEFAULT '{}'::jsonb,
  supplies_consumed     JSONB NOT NULL DEFAULT '[]'::jsonb,
  declaration_number    TEXT NOT NULL,           -- número do DSF
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.14 TRANSFERÊNCIAS ENTRE FILIAIS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_transfers (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  origin_branch_id      UUID NOT NULL REFERENCES public.farma_branches(id),
  destination_branch_id UUID NOT NULL REFERENCES public.farma_branches(id),
  product_id            UUID NOT NULL REFERENCES public.farma_products(id),
  product_name          TEXT NOT NULL,
  batch_number          TEXT,
  quantity              INTEGER NOT NULL CHECK (quantity > 0),
  requested_by          UUID NOT NULL REFERENCES public.farma_profiles(id),
  request_date          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status                TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN (
                          'pendente', 'aprovado', 'enviado', 'recebido', 'cancelado'
                        )),
  approved_by           UUID REFERENCES public.farma_profiles(id),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.15 PEDIDOS DE COMPRA
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_purchase_orders (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number          TEXT NOT NULL,
  date                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  supplier_id           UUID NOT NULL REFERENCES public.farma_suppliers(id),
  supplier_name         TEXT NOT NULL,
  branch_id             UUID NOT NULL REFERENCES public.farma_branches(id),
  items                 JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount          NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  status                TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN (
                          'rascunho', 'enviado', 'aprovado', 'recebido', 'cancelado'
                        )),
  created_by            UUID NOT NULL REFERENCES public.farma_profiles(id),
  approved_by           UUID REFERENCES public.farma_profiles(id),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.16 TRILHA DE AUDITORIA (com hash chain)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_audit_logs (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id               UUID NOT NULL,
  user_name             TEXT NOT NULL,
  user_role             TEXT NOT NULL,
  branch_id             UUID NOT NULL,
  action                TEXT NOT NULL,
  module                TEXT NOT NULL,
  details               TEXT NOT NULL,
  severity              TEXT NOT NULL DEFAULT 'low' CHECK (severity IN (
                          'low', 'medium', 'high', 'critical'
                        )),
  prev_hash             TEXT,
  hash                  TEXT NOT NULL,
  ip_address            TEXT,
  user_agent            TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.farma_audit_logs IS 'Trilha de auditoria imutável com hash chain SHA-256 (não é blockchain).';

-- -----------------------------------------------------------------------------
-- 3.17 CONFIGURAÇÕES DO SISTEMA
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_settings (
  id                    TEXT PRIMARY KEY DEFAULT 'primary',
  data                  JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3.18 MATRIZ RBAC CUSTOMIZADA (opcional – sobrescreve a matriz padrão)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_rbac_overrides (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role                  TEXT NOT NULL,
  module_id             TEXT NOT NULL,
  can_view              BOOLEAN NOT NULL DEFAULT false,
  can_create            BOOLEAN NOT NULL DEFAULT false,
  can_edit              BOOLEAN NOT NULL DEFAULT false,
  can_delete            BOOLEAN NOT NULL DEFAULT false,
  can_approve           BOOLEAN NOT NULL DEFAULT false,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role, module_id)
);

-- ============================================================================
-- 4. ÍNDICES DE PERFORMANCE
-- ============================================================================

-- Produtos
CREATE INDEX IF NOT EXISTS idx_farma_products_ean        ON public.farma_products (ean);
CREATE INDEX IF NOT EXISTS idx_farma_products_branch     ON public.farma_products (branch_id);
CREATE INDEX IF NOT EXISTS idx_farma_products_category   ON public.farma_products (category);
CREATE INDEX IF NOT EXISTS idx_farma_products_name       ON public.farma_products USING gin (to_tsvector('portuguese', name));

-- Lotes (PEPS/FIFO e validade)
CREATE INDEX IF NOT EXISTS idx_farma_batches_product_exp ON public.farma_batches (product_id, expiration_date);
CREATE INDEX IF NOT EXISTS idx_farma_batches_branch      ON public.farma_batches (branch_id);
CREATE INDEX IF NOT EXISTS idx_farma_batches_exp         ON public.farma_batches (expiration_date) WHERE quantity > 0;

-- Vendas
CREATE INDEX IF NOT EXISTS idx_farma_sales_branch_ts     ON public.farma_sales (branch_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_farma_sales_operator      ON public.farma_sales (operator_id);
CREATE INDEX IF NOT EXISTS idx_farma_sales_status        ON public.farma_sales (status);
CREATE INDEX IF NOT EXISTS idx_farma_sales_client        ON public.farma_sales (client_id);

-- Clientes
CREATE INDEX IF NOT EXISTS idx_farma_clients_cpf         ON public.farma_clients (cpf);
CREATE INDEX IF NOT EXISTS idx_farma_clients_branch      ON public.farma_clients (branch_id);

-- Auditoria
CREATE INDEX IF NOT EXISTS idx_farma_audit_branch_ts     ON public.farma_audit_logs (branch_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_farma_audit_user          ON public.farma_audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_farma_audit_module        ON public.farma_audit_logs (module);

-- Caixa
CREATE INDEX IF NOT EXISTS idx_farma_cashier_branch      ON public.farma_cashier_sessions (branch_id, status);

-- SNGPC
CREATE INDEX IF NOT EXISTS idx_farma_sngpc_branch        ON public.farma_sngpc (branch_id, period_end DESC);

-- Financeiro
CREATE INDEX IF NOT EXISTS idx_farma_financial_branch    ON public.farma_financial_entries (branch_id, due_date);
CREATE INDEX IF NOT EXISTS idx_farma_financial_status    ON public.farma_financial_entries (status);

-- ============================================================================
-- 5. TRIGGERS updated_at
-- ============================================================================

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'farma_branches', 'farma_profiles', 'farma_products', 'farma_batches',
    'farma_clients', 'farma_prescribers', 'farma_suppliers', 'farma_pbms',
    'farma_sales', 'farma_cashier_sessions', 'farma_sngpc',
    'farma_financial_entries', 'farma_clinical_services', 'farma_transfers',
    'farma_purchase_orders', 'farma_settings', 'farma_rbac_overrides'
  ]
  LOOP
    EXECUTE format('
      DROP TRIGGER IF EXISTS trg_%s_updated_at ON public.%I;
      CREATE TRIGGER trg_%s_updated_at
        BEFORE UPDATE ON public.%I
        FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
    ', t, t, t, t);
  END LOOP;
END;
$$;

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Habilitar RLS em todas as tabelas sensíveis
ALTER TABLE public.farma_branches           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_products           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_batches            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_clients            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_prescribers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_suppliers          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_pbms               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_sales              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_cashier_sessions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_sngpc              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_financial_entries  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_clinical_services  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_transfers          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_purchase_orders    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_audit_logs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_settings           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farma_rbac_overrides     ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Função auxiliar: verifica se o usuário atual é admin
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.farma_profiles
    WHERE id = auth.uid() AND role = 'admin' AND active = true
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- -----------------------------------------------------------------------------
-- Função auxiliar: retorna as filiais do usuário atual
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.user_branch_ids()
RETURNS UUID[] AS $$
  SELECT COALESCE(branch_ids, '{}') FROM public.farma_profiles
  WHERE id = auth.uid() AND active = true;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- -----------------------------------------------------------------------------
-- Políticas: farma_profiles
-- -----------------------------------------------------------------------------
-- -----------------------------------------------------------------------------
-- Remover policies existentes (idempotência)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename LIKE 'farma_%'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END;
$$;

-- -----------------------------------------------------------------------------
-- Políticas: farma_profiles
-- -----------------------------------------------------------------------------
CREATE POLICY "profiles_select_own_or_admin"
  ON public.farma_profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_update_own_or_admin"
  ON public.farma_profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_insert_admin"
  ON public.farma_profiles FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "profiles_delete_admin"
  ON public.farma_profiles FOR DELETE
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- Políticas genéricas por filial (reutilizáveis)
-- -----------------------------------------------------------------------------

-- BRANCHES
CREATE POLICY "branches_select"
  ON public.farma_branches FOR SELECT
  USING (
    public.is_admin()
    OR id = ANY (public.user_branch_ids())
  );

CREATE POLICY "branches_write_admin"
  ON public.farma_branches FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- PRODUCTS
CREATE POLICY "products_select"
  ON public.farma_products FOR SELECT
  USING (
    public.is_admin()
    OR branch_id IS NULL
    OR branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "products_insert"
  ON public.farma_products FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "products_update"
  ON public.farma_products FOR UPDATE
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "products_delete"
  ON public.farma_products FOR DELETE
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- BATCHES
CREATE POLICY "batches_select"
  ON public.farma_batches FOR SELECT
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "batches_write"
  ON public.farma_batches FOR ALL
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- CLIENTS
CREATE POLICY "clients_select"
  ON public.farma_clients FOR SELECT
  USING (
    public.is_admin()
    OR branch_id IS NULL
    OR branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "clients_write"
  ON public.farma_clients FOR ALL
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- PRESCRIBERS
CREATE POLICY "prescribers_all"
  ON public.farma_prescribers FOR ALL
  USING (
    public.is_admin()
    OR branch_id IS NULL
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- SUPPLIERS
CREATE POLICY "suppliers_all"
  ON public.farma_suppliers FOR ALL
  USING (
    public.is_admin()
    OR branch_id IS NULL
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- PBMS (global – todos autenticados leem, só admin escreve)
CREATE POLICY "pbms_select"
  ON public.farma_pbms FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "pbms_write_admin"
  ON public.farma_pbms FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- SALES
CREATE POLICY "sales_select"
  ON public.farma_sales FOR SELECT
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "sales_insert"
  ON public.farma_sales FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "sales_update"
  ON public.farma_sales FOR UPDATE
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- CASHIER
CREATE POLICY "cashier_all"
  ON public.farma_cashier_sessions FOR ALL
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- SNGPC
CREATE POLICY "sngpc_all"
  ON public.farma_sngpc FOR ALL
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- FINANCIAL
CREATE POLICY "financial_all"
  ON public.farma_financial_entries FOR ALL
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- CLINICAL SERVICES
CREATE POLICY "clinical_all"
  ON public.farma_clinical_services FOR ALL
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- TRANSFERS
CREATE POLICY "transfers_select"
  ON public.farma_transfers FOR SELECT
  USING (
    public.is_admin()
    OR origin_branch_id = ANY (public.user_branch_ids())
    OR destination_branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "transfers_write"
  ON public.farma_transfers FOR ALL
  USING (
    public.is_admin()
    OR origin_branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR origin_branch_id = ANY (public.user_branch_ids())
  );

-- PURCHASE ORDERS
CREATE POLICY "purchase_orders_all"
  ON public.farma_purchase_orders FOR ALL
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  )
  WITH CHECK (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

-- AUDIT LOGS (somente leitura para não-admins; insert liberado para autenticados)
CREATE POLICY "audit_select"
  ON public.farma_audit_logs FOR SELECT
  USING (
    public.is_admin()
    OR branch_id = ANY (public.user_branch_ids())
  );

CREATE POLICY "audit_insert"
  ON public.farma_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Impedir update/delete de auditoria (imutabilidade)
CREATE POLICY "audit_no_update"
  ON public.farma_audit_logs FOR UPDATE
  USING (false);

CREATE POLICY "audit_no_delete"
  ON public.farma_audit_logs FOR DELETE
  USING (false);

-- SETTINGS (somente admin)
CREATE POLICY "settings_admin"
  ON public.farma_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RBAC OVERRIDES (somente admin)
CREATE POLICY "rbac_admin"
  ON public.farma_rbac_overrides FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 7. TRIGGER: criar perfil automaticamente após signup no Auth
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.farma_profiles (id, name, username, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'visualizador')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 8. VIEW ÚTIL: estoque consolidado por produto + filial
-- ============================================================================
CREATE OR REPLACE VIEW public.v_stock_summary AS
SELECT
  p.id            AS product_id,
  p.branch_id,
  p.ean,
  p.name,
  p.category,
  p.stock_min,
  p.stock_max,
  COALESCE(SUM(b.quantity), 0)::INTEGER AS current_stock,
  MIN(b.expiration_date) FILTER (WHERE b.quantity > 0) AS nearest_expiration
FROM public.farma_products p
LEFT JOIN public.farma_batches b ON b.product_id = p.id AND b.branch_id = p.branch_id
WHERE p.active = true
GROUP BY p.id, p.branch_id, p.ean, p.name, p.category, p.stock_min, p.stock_max;

COMMENT ON VIEW public.v_stock_summary IS 'Estoque atual e próxima validade por produto/filial (base para alertas e PEPS).';

-- ============================================================================
-- 9. DADOS INICIAIS (opcional – descomente se quiser seed mínimo)
-- ============================================================================
/*
-- Exemplo de filial
INSERT INTO public.farma_branches (id, code, name, cnpj, city, state)
VALUES (
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  '001',
  'UbjFarma Matriz',
  '00.000.000/0001-00',
  'Fortaleza',
  'CE'
) ON CONFLICT DO NOTHING;
*/

-- ============================================================================
-- FIM DA MIGRAÇÃO
-- ============================================================================
-- Próximos passos:
-- 1. No frontend: configurar VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
-- 2. Criar o primeiro usuário admin pelo painel Authentication do Supabase
-- 3. Atualizar o registro em farma_profiles definindo role = 'admin' e branch_ids
-- 4. Implementar os repositories e trocar o StorageService gradualmente
-- ============================================================================
