-- ============================================================================
-- FARMACORE ERP / UBJFARMA
-- SQL COMPLETO E LIMPO — cole este arquivo inteiro no SQL Editor do Supabase
-- Versão: 1.2.0 | 2026-10-23
--
-- CORREÇÃO: funções is_admin/user_branch_ids são criadas DEPOIS das tabelas
-- ============================================================================

-- ============================================================================
-- PASSO 0: LIMPEZA
-- ============================================================================

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename LIKE 'farma_%'
  ) LOOP
    EXECUTE format('ALTER TABLE IF EXISTS public.%I DISABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;

  FOR r IN (
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public' AND tablename LIKE 'farma_%'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END;
$$;

DROP VIEW IF EXISTS public.v_stock_summary CASCADE;

DROP TABLE IF EXISTS public.farma_audit_logs CASCADE;
DROP TABLE IF EXISTS public.farma_rbac_overrides CASCADE;
DROP TABLE IF EXISTS public.farma_settings CASCADE;
DROP TABLE IF EXISTS public.farma_purchase_orders CASCADE;
DROP TABLE IF EXISTS public.farma_transfers CASCADE;
DROP TABLE IF EXISTS public.farma_clinical_services CASCADE;
DROP TABLE IF EXISTS public.farma_financial_entries CASCADE;
DROP TABLE IF EXISTS public.farma_sngpc CASCADE;
DROP TABLE IF EXISTS public.farma_cashier_sessions CASCADE;
DROP TABLE IF EXISTS public.farma_sales CASCADE;
DROP TABLE IF EXISTS public.farma_batches CASCADE;
DROP TABLE IF EXISTS public.farma_pbms CASCADE;
DROP TABLE IF EXISTS public.farma_suppliers CASCADE;
DROP TABLE IF EXISTS public.farma_prescribers CASCADE;
DROP TABLE IF EXISTS public.farma_clients CASCADE;
DROP TABLE IF EXISTS public.farma_products CASCADE;
DROP TABLE IF EXISTS public.farma_profiles CASCADE;
DROP TABLE IF EXISTS public.farma_branches CASCADE;
DROP TABLE IF EXISTS public.farma_users CASCADE;

DROP FUNCTION IF EXISTS public.set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.generate_sha256(TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.user_branch_ids() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- ============================================================================
-- PASSO 1: EXTENSÕES + FUNÇÕES BÁSICAS (sem depender de tabelas)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.generate_sha256(input TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN encode(digest(input, 'sha256'), 'hex');
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- PASSO 2: TABELAS
-- ============================================================================

CREATE TABLE public.farma_branches (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code                   TEXT NOT NULL,
  name                   TEXT NOT NULL,
  cnpj                   TEXT,
  address                TEXT,
  city                   TEXT,
  state                  TEXT CHECK (state IS NULL OR char_length(state) = 2),
  phone                  TEXT,
  pharmacist_responsible TEXT,
  crf                    TEXT,
  active                 BOOLEAN NOT NULL DEFAULT true,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_profiles (
  id                     UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  username               TEXT UNIQUE NOT NULL,
  email                  TEXT,
  role                   TEXT NOT NULL CHECK (role IN (
                           'admin','gerente','farmaceutico','caixa',
                           'estoquista','financeiro','visualizador'
                         )),
  branch_ids             UUID[] NOT NULL DEFAULT '{}',
  active                 BOOLEAN NOT NULL DEFAULT true,
  two_factor_enabled     BOOLEAN NOT NULL DEFAULT false,
  totp_secret            TEXT,
  crf                    TEXT,
  last_login             TIMESTAMPTZ,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_products (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id              UUID REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  code                   TEXT,
  ean                    TEXT NOT NULL,
  name                   TEXT NOT NULL,
  active_principle       TEXT,
  presentation           TEXT,
  manufacturer           TEXT,
  category               TEXT NOT NULL CHECK (category IN (
                           'controlado_a1','controlado_b1','controlado_c1',
                           'antimicrobiano','referencia','generico',
                           'similar','mip','correlato'
                         )),
  ms_registration        TEXT,
  unit                   TEXT NOT NULL DEFAULT 'UN',
  cost_price             NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  sale_price             NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  pmc                    NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  stock_min              INTEGER NOT NULL DEFAULT 5,
  stock_max              INTEGER NOT NULL DEFAULT 100,
  abc_curve              TEXT NOT NULL DEFAULT 'B' CHECK (abc_curve IN ('A','B','C')),
  requires_prescription  BOOLEAN NOT NULL DEFAULT false,
  farmacia_popular       BOOLEAN NOT NULL DEFAULT false,
  pbm_eligible           BOOLEAN NOT NULL DEFAULT false,
  ncm                    TEXT,
  cest                   TEXT,
  icms_aliquot           NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  active                 BOOLEAN NOT NULL DEFAULT true,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_batches (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id             UUID NOT NULL REFERENCES public.farma_products(id) ON DELETE CASCADE,
  branch_id              UUID NOT NULL REFERENCES public.farma_branches(id) ON DELETE CASCADE,
  batch_number           TEXT NOT NULL,
  expiration_date        DATE NOT NULL,
  quantity               INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  cost_price             NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  entry_date             DATE NOT NULL DEFAULT CURRENT_DATE,
  supplier_id            UUID,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, branch_id, batch_number)
);

CREATE TABLE public.farma_clients (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id              UUID REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name                   TEXT NOT NULL,
  cpf                    TEXT,
  phone                  TEXT,
  email                  TEXT,
  birth_date             DATE,
  address                TEXT,
  loyalty_points         NUMERIC(10,2) NOT NULL DEFAULT 0,
  cashback_balance       NUMERIC(10,2) NOT NULL DEFAULT 0,
  credit_limit           NUMERIC(10,2) NOT NULL DEFAULT 0,
  convenio               TEXT,
  chronic_conditions     JSONB NOT NULL DEFAULT '[]'::jsonb,
  continuous_medications JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_purchase_date     TIMESTAMPTZ,
  active                 BOOLEAN NOT NULL DEFAULT true,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_prescribers (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id              UUID REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name                   TEXT NOT NULL,
  crm                    TEXT NOT NULL,
  crm_state              TEXT NOT NULL CHECK (char_length(crm_state) = 2),
  specialty              TEXT,
  phone                  TEXT,
  active                 BOOLEAN NOT NULL DEFAULT true,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_suppliers (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id              UUID REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name                   TEXT NOT NULL,
  cnpj                   TEXT,
  trade_name             TEXT,
  contact_name           TEXT,
  phone                  TEXT,
  email                  TEXT,
  payment_terms          TEXT,
  lead_time_days         INTEGER NOT NULL DEFAULT 1,
  active                 BOOLEAN NOT NULL DEFAULT true,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_pbms (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                   TEXT NOT NULL,
  operator_code          TEXT,
  discount_percentage    NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  active                 BOOLEAN NOT NULL DEFAULT true,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_sales (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code                   TEXT NOT NULL,
  timestamp              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  branch_id              UUID NOT NULL REFERENCES public.farma_branches(id),
  operator_id            UUID NOT NULL REFERENCES public.farma_profiles(id),
  operator_name          TEXT,
  client_id              UUID REFERENCES public.farma_clients(id) ON DELETE SET NULL,
  client_name            TEXT,
  client_cpf             TEXT,
  items                  JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal               NUMERIC(12,2) NOT NULL,
  discount_total         NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  total                  NUMERIC(12,2) NOT NULL,
  payment_method         TEXT NOT NULL CHECK (payment_method IN (
                           'dinheiro','pix','cartao_credito','cartao_debito',
                           'convenio','farmacia_popular'
                         )),
  payment_details        JSONB,
  nfce_number            TEXT,
  nfce_access_key        TEXT,
  nfce_qrcode_url        TEXT,
  status                 TEXT NOT NULL DEFAULT 'concluida' CHECK (status IN (
                           'concluida','cancelada','offline_pendente'
                         )),
  cancellation_reason    TEXT,
  cancelled_by           UUID REFERENCES public.farma_profiles(id),
  controlled_data        JSONB,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_cashier_sessions (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id              UUID NOT NULL REFERENCES public.farma_branches(id),
  terminal_number        TEXT NOT NULL,
  operator_id            UUID NOT NULL REFERENCES public.farma_profiles(id),
  operator_name          TEXT,
  opened_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at              TIMESTAMPTZ,
  initial_cash           NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  cash_sales             NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  pix_sales              NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  card_sales             NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  convenio_sales         NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  bleed_amount           NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  supply_amount          NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  final_counted_cash     NUMERIC(12,2),
  discrepancy            NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  status                 TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','fechado')),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_sngpc (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id              UUID NOT NULL REFERENCES public.farma_branches(id),
  period_start           DATE NOT NULL,
  period_end             DATE NOT NULL,
  generation_date        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_entries          INTEGER NOT NULL DEFAULT 0,
  total_outputs          INTEGER NOT NULL DEFAULT 0,
  xml_content            TEXT,
  xml_hash               TEXT,
  status                 TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN (
                           'pendente','enviado','homologado','rejeitado'
                         )),
  anvisa_receipt         TEXT,
  days_remaining_to_deadline INTEGER DEFAULT 7,
  pharmacist_responsible TEXT,
  crf                    TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_financial_entries (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id              UUID NOT NULL REFERENCES public.farma_branches(id),
  type                   TEXT NOT NULL CHECK (type IN ('pagar','receber')),
  description            TEXT NOT NULL,
  category               TEXT NOT NULL,
  entity_name            TEXT NOT NULL,
  amount                 NUMERIC(12,2) NOT NULL,
  due_date               DATE NOT NULL,
  payment_date           DATE,
  status                 TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','pago','cancelado')),
  document_number        TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_clinical_services (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_id              UUID NOT NULL REFERENCES public.farma_branches(id),
  service_type           TEXT NOT NULL,
  date                   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  patient_name           TEXT NOT NULL,
  patient_cpf            TEXT NOT NULL,
  patient_phone          TEXT,
  pharmacist_name        TEXT NOT NULL,
  pharmacist_crf         TEXT NOT NULL,
  values                 JSONB NOT NULL DEFAULT '{}'::jsonb,
  supplies_consumed      JSONB NOT NULL DEFAULT '[]'::jsonb,
  declaration_number     TEXT NOT NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_transfers (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  origin_branch_id       UUID NOT NULL REFERENCES public.farma_branches(id),
  destination_branch_id  UUID NOT NULL REFERENCES public.farma_branches(id),
  product_id             UUID NOT NULL REFERENCES public.farma_products(id),
  product_name           TEXT NOT NULL,
  batch_number           TEXT,
  quantity               INTEGER NOT NULL CHECK (quantity > 0),
  requested_by           UUID NOT NULL REFERENCES public.farma_profiles(id),
  request_date           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status                 TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN (
                           'pendente','aprovado','enviado','recebido','cancelado'
                         )),
  approved_by            UUID REFERENCES public.farma_profiles(id),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_purchase_orders (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number           TEXT NOT NULL,
  date                   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  supplier_id            UUID NOT NULL REFERENCES public.farma_suppliers(id),
  supplier_name          TEXT NOT NULL,
  branch_id              UUID NOT NULL REFERENCES public.farma_branches(id),
  items                  JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount           NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  status                 TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN (
                           'rascunho','enviado','aprovado','recebido','cancelado'
                         )),
  created_by             UUID NOT NULL REFERENCES public.farma_profiles(id),
  approved_by            UUID REFERENCES public.farma_profiles(id),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_audit_logs (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id                UUID NOT NULL,
  user_name              TEXT NOT NULL,
  user_role              TEXT NOT NULL,
  branch_id              UUID NOT NULL,
  action                 TEXT NOT NULL,
  module                 TEXT NOT NULL,
  details                TEXT NOT NULL,
  severity               TEXT NOT NULL DEFAULT 'low' CHECK (severity IN (
                           'low','medium','high','critical'
                         )),
  prev_hash              TEXT,
  hash                   TEXT NOT NULL,
  ip_address             TEXT,
  user_agent             TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_settings (
  id                     TEXT PRIMARY KEY DEFAULT 'primary',
  data                   JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.farma_rbac_overrides (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role                   TEXT NOT NULL,
  module_id              TEXT NOT NULL,
  can_view               BOOLEAN NOT NULL DEFAULT false,
  can_create             BOOLEAN NOT NULL DEFAULT false,
  can_edit               BOOLEAN NOT NULL DEFAULT false,
  can_delete             BOOLEAN NOT NULL DEFAULT false,
  can_approve            BOOLEAN NOT NULL DEFAULT false,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role, module_id)
);

-- ============================================================================
-- PASSO 3: FUNÇÕES QUE DEPENDEM DE farma_profiles (tabela já existe)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.farma_profiles
    WHERE id = auth.uid() AND role = 'admin' AND active = true
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.user_branch_ids()
RETURNS UUID[] AS $$
  SELECT COALESCE(
    (SELECT branch_ids FROM public.farma_profiles WHERE id = auth.uid() AND active = true),
    '{}'::uuid[]
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================================
-- PASSO 4: ÍNDICES
-- ============================================================================

CREATE INDEX idx_farma_products_ean        ON public.farma_products (ean);
CREATE INDEX idx_farma_products_branch     ON public.farma_products (branch_id);
CREATE INDEX idx_farma_products_category   ON public.farma_products (category);
CREATE INDEX idx_farma_batches_product_exp ON public.farma_batches (product_id, expiration_date);
CREATE INDEX idx_farma_batches_branch      ON public.farma_batches (branch_id);
CREATE INDEX idx_farma_batches_exp         ON public.farma_batches (expiration_date) WHERE quantity > 0;
CREATE INDEX idx_farma_sales_branch_ts     ON public.farma_sales (branch_id, timestamp DESC);
CREATE INDEX idx_farma_sales_operator      ON public.farma_sales (operator_id);
CREATE INDEX idx_farma_sales_status        ON public.farma_sales (status);
CREATE INDEX idx_farma_clients_cpf         ON public.farma_clients (cpf);
CREATE INDEX idx_farma_clients_branch      ON public.farma_clients (branch_id);
CREATE INDEX idx_farma_audit_branch_ts     ON public.farma_audit_logs (branch_id, timestamp DESC);
CREATE INDEX idx_farma_audit_user          ON public.farma_audit_logs (user_id);
CREATE INDEX idx_farma_cashier_branch      ON public.farma_cashier_sessions (branch_id, status);
CREATE INDEX idx_farma_sngpc_branch        ON public.farma_sngpc (branch_id, period_end DESC);
CREATE INDEX idx_farma_financial_branch    ON public.farma_financial_entries (branch_id, due_date);

-- ============================================================================
-- PASSO 5: TRIGGERS updated_at
-- ============================================================================

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'farma_branches','farma_profiles','farma_products','farma_batches',
    'farma_clients','farma_prescribers','farma_suppliers','farma_pbms',
    'farma_sales','farma_cashier_sessions','farma_sngpc',
    'farma_financial_entries','farma_clinical_services','farma_transfers',
    'farma_purchase_orders','farma_settings','farma_rbac_overrides'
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
-- PASSO 6: RLS
-- ============================================================================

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

CREATE POLICY "profiles_select_own_or_admin" ON public.farma_profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "profiles_update_own_or_admin" ON public.farma_profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "profiles_insert_admin" ON public.farma_profiles FOR INSERT
  WITH CHECK (public.is_admin());
CREATE POLICY "profiles_delete_admin" ON public.farma_profiles FOR DELETE
  USING (public.is_admin());

CREATE POLICY "branches_select" ON public.farma_branches FOR SELECT
  USING (public.is_admin() OR id = ANY (public.user_branch_ids()));
CREATE POLICY "branches_write_admin" ON public.farma_branches FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "products_select" ON public.farma_products FOR SELECT
  USING (public.is_admin() OR branch_id IS NULL OR branch_id = ANY (public.user_branch_ids()));
CREATE POLICY "products_insert" ON public.farma_products FOR INSERT
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));
CREATE POLICY "products_update" ON public.farma_products FOR UPDATE
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));
CREATE POLICY "products_delete" ON public.farma_products FOR DELETE
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "batches_select" ON public.farma_batches FOR SELECT
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));
CREATE POLICY "batches_write" ON public.farma_batches FOR ALL
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "clients_select" ON public.farma_clients FOR SELECT
  USING (public.is_admin() OR branch_id IS NULL OR branch_id = ANY (public.user_branch_ids()));
CREATE POLICY "clients_write" ON public.farma_clients FOR ALL
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "prescribers_all" ON public.farma_prescribers FOR ALL
  USING (public.is_admin() OR branch_id IS NULL OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "suppliers_all" ON public.farma_suppliers FOR ALL
  USING (public.is_admin() OR branch_id IS NULL OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "pbms_select" ON public.farma_pbms FOR SELECT TO authenticated USING (true);
CREATE POLICY "pbms_write_admin" ON public.farma_pbms FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "sales_select" ON public.farma_sales FOR SELECT
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));
CREATE POLICY "sales_insert" ON public.farma_sales FOR INSERT
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));
CREATE POLICY "sales_update" ON public.farma_sales FOR UPDATE
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "cashier_all" ON public.farma_cashier_sessions FOR ALL
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "sngpc_all" ON public.farma_sngpc FOR ALL
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "financial_all" ON public.farma_financial_entries FOR ALL
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "clinical_all" ON public.farma_clinical_services FOR ALL
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "transfers_select" ON public.farma_transfers FOR SELECT
  USING (
    public.is_admin()
    OR origin_branch_id = ANY (public.user_branch_ids())
    OR destination_branch_id = ANY (public.user_branch_ids())
  );
CREATE POLICY "transfers_write" ON public.farma_transfers FOR ALL
  USING (public.is_admin() OR origin_branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR origin_branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "purchase_orders_all" ON public.farma_purchase_orders FOR ALL
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()))
  WITH CHECK (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));

CREATE POLICY "audit_select" ON public.farma_audit_logs FOR SELECT
  USING (public.is_admin() OR branch_id = ANY (public.user_branch_ids()));
CREATE POLICY "audit_insert" ON public.farma_audit_logs FOR INSERT
  TO authenticated WITH CHECK (true);
CREATE POLICY "audit_no_update" ON public.farma_audit_logs FOR UPDATE USING (false);
CREATE POLICY "audit_no_delete" ON public.farma_audit_logs FOR DELETE USING (false);

CREATE POLICY "settings_admin" ON public.farma_settings FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "rbac_admin" ON public.farma_rbac_overrides FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================================
-- PASSO 7: TRIGGER signup → profile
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- PASSO 8: VIEW estoque
-- ============================================================================

CREATE OR REPLACE VIEW public.v_stock_summary AS
SELECT
  p.id AS product_id,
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

-- ============================================================================
-- FIM — Schema criado com sucesso
-- ============================================================================
