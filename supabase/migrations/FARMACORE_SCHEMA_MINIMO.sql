-- =============================================================================
-- FarmaCore / UbjFarma — Schema MÍNIMO para Supabase
-- Projeto alvo: https://lihrkwgqvqkwbcjepkdr.supabase.co
--
-- Como usar:
--   1. Supabase Dashboard → SQL Editor → New query
--   2. Cole TODO este arquivo → Run
--   3. Confira: Table Editor deve listar farma_*
--   4. Authentication → Users → Add user (admin)
--   5. Rode o bloco FINAL "Vincular perfil admin" (ajuste o e-mail)
--
-- Compatível com src/services/supabaseSchema.ts e repositórios do app.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. FILIAIS
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_branches (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL,
  name        TEXT NOT NULL,
  cnpj        TEXT,
  address     TEXT,
  city        TEXT,
  state       TEXT,
  phone       TEXT,
  pharmacist_responsible TEXT,
  crf         TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_farma_branches_code ON public.farma_branches (code);

-- ---------------------------------------------------------------------------
-- 2. USUÁRIOS LOCAIS / ESPELHAMENTO (app offline + sync)
--    Observação: senhas em produção devem vir do Supabase Auth.
--    password aqui é legado/demo; prefira farma_profiles + auth.users.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_users (
  id                  TEXT PRIMARY KEY,
  name                TEXT NOT NULL,
  username            TEXT NOT NULL UNIQUE,
  password            TEXT,
  email               TEXT,
  role                TEXT NOT NULL DEFAULT 'visualizador'
                      CHECK (role IN (
                        'admin','gerente','farmaceutico','caixa',
                        'estoquista','financeiro','visualizador'
                      )),
  branch_ids          JSONB NOT NULL DEFAULT '[]'::jsonb,
  active              BOOLEAN NOT NULL DEFAULT TRUE,
  two_factor_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
  last_login          TIMESTAMPTZ,
  crf                 TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 2b. PERFIS ligados ao Supabase Auth (recomendado)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_profiles (
  id                  UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name                TEXT NOT NULL DEFAULT '',
  username            TEXT,
  email               TEXT,
  role                TEXT NOT NULL DEFAULT 'visualizador'
                      CHECK (role IN (
                        'admin','gerente','farmaceutico','caixa',
                        'estoquista','financeiro','visualizador'
                      )),
  branch_ids          JSONB NOT NULL DEFAULT '[]'::jsonb,
  active              BOOLEAN NOT NULL DEFAULT TRUE,
  two_factor_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
  crf                 TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.farma_handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.farma_profiles (id, name, email, username, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1), 'Usuário'),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'visualizador')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.farma_handle_new_user();

-- ---------------------------------------------------------------------------
-- 3. PRODUTOS
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_products (
  id                   TEXT PRIMARY KEY,
  branch_id            TEXT REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  code                 TEXT,
  ean                  TEXT,
  name                 TEXT NOT NULL,
  active_principle     TEXT,
  presentation         TEXT,
  manufacturer         TEXT,
  category             TEXT NOT NULL DEFAULT 'mip',
  classification       TEXT,
  ms_registration      TEXT,
  unit                 TEXT DEFAULT 'UN',
  cost_price           NUMERIC(12,2) NOT NULL DEFAULT 0,
  sale_price           NUMERIC(12,2) NOT NULL DEFAULT 0,
  pmc                  NUMERIC(12,2) DEFAULT 0,
  stock_min            INTEGER DEFAULT 5,
  stock_max            INTEGER DEFAULT 100,
  current_stock        INTEGER NOT NULL DEFAULT 0,
  abc_curve            TEXT DEFAULT 'B',
  batches              JSONB NOT NULL DEFAULT '[]'::jsonb,
  requires_prescription BOOLEAN NOT NULL DEFAULT FALSE,
  farmacia_popular     BOOLEAN NOT NULL DEFAULT FALSE,
  pbm_eligible         BOOLEAN NOT NULL DEFAULT FALSE,
  ncm                  TEXT,
  cest                 TEXT,
  icms_aliquot         NUMERIC(5,2) DEFAULT 18,
  active               BOOLEAN NOT NULL DEFAULT TRUE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farma_products_ean ON public.farma_products (ean);
CREATE INDEX IF NOT EXISTS idx_farma_products_name ON public.farma_products USING gin (to_tsvector('portuguese', coalesce(name,'') || ' ' || coalesce(active_principle,'')));
CREATE INDEX IF NOT EXISTS idx_farma_products_branch ON public.farma_products (branch_id);

-- ---------------------------------------------------------------------------
-- 4. LOTES (PEPS)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_batches (
  id               TEXT PRIMARY KEY,
  product_id       TEXT NOT NULL REFERENCES public.farma_products(id) ON DELETE CASCADE,
  branch_id        TEXT REFERENCES public.farma_branches(id) ON DELETE CASCADE,
  batch_number     TEXT NOT NULL,
  expiration_date  DATE NOT NULL,
  quantity         INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  cost_price       NUMERIC(12,2) NOT NULL DEFAULT 0,
  entry_date       DATE DEFAULT CURRENT_DATE,
  supplier_id      TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farma_batches_product ON public.farma_batches (product_id);
CREATE INDEX IF NOT EXISTS idx_farma_batches_exp ON public.farma_batches (expiration_date);

-- ---------------------------------------------------------------------------
-- 5. CLIENTES
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_clients (
  id                      TEXT PRIMARY KEY,
  branch_id               TEXT REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name                    TEXT NOT NULL,
  cpf                     TEXT,
  phone                   TEXT,
  email                   TEXT,
  birth_date              TEXT,
  address                 TEXT,
  loyalty_points          NUMERIC(10,2) DEFAULT 0,
  cashback_balance        NUMERIC(10,2) DEFAULT 0,
  credit_limit            NUMERIC(10,2) DEFAULT 0,
  convenio                TEXT,
  chronic_conditions      JSONB DEFAULT '[]'::jsonb,
  continuous_medications  JSONB DEFAULT '[]'::jsonb,
  last_purchase_date      TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farma_clients_cpf ON public.farma_clients (cpf);

-- ---------------------------------------------------------------------------
-- 6. PRESCRITORES / FORNECEDORES / PBM
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_prescribers (
  id          TEXT PRIMARY KEY,
  branch_id   TEXT REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name        TEXT NOT NULL,
  crm         TEXT NOT NULL,
  crm_state   TEXT NOT NULL,
  specialty   TEXT,
  phone       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farma_suppliers (
  id              TEXT PRIMARY KEY,
  branch_id       TEXT REFERENCES public.farma_branches(id) ON DELETE SET NULL,
  name            TEXT NOT NULL,
  cnpj            TEXT,
  trade_name      TEXT,
  contact_name    TEXT,
  phone           TEXT,
  email           TEXT,
  payment_terms   TEXT,
  lead_time_days  INTEGER DEFAULT 1,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farma_pbms (
  id                   TEXT PRIMARY KEY,
  name                 TEXT NOT NULL,
  operator_code        TEXT,
  discount_percentage  NUMERIC(5,2) DEFAULT 0,
  active               BOOLEAN NOT NULL DEFAULT TRUE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 7. PDV — VENDAS + CAIXA
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_sales (
  id                  TEXT PRIMARY KEY,
  code                TEXT NOT NULL,
  timestamp           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  branch_id           TEXT NOT NULL,
  operator_id         TEXT NOT NULL,
  operator_name       TEXT,
  client_id           TEXT,
  client_name         TEXT,
  client_cpf          TEXT,
  items               JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal            NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_total      NUMERIC(12,2) NOT NULL DEFAULT 0,
  total               NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method      TEXT NOT NULL,
  payment_details     JSONB,
  nfce_number         TEXT,
  nfce_access_key     TEXT,
  nfce_qrcode_url     TEXT,
  status              TEXT NOT NULL DEFAULT 'concluida',
  cancellation_reason TEXT,
  cancelled_by        TEXT,
  controlled_data     JSONB,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farma_sales_branch_ts ON public.farma_sales (branch_id, timestamp DESC);

CREATE TABLE IF NOT EXISTS public.farma_cashier_sessions (
  id                  TEXT PRIMARY KEY,
  branch_id           TEXT NOT NULL,
  terminal_number     TEXT NOT NULL,
  operator_id         TEXT NOT NULL,
  operator_name       TEXT,
  opened_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at           TIMESTAMPTZ,
  initial_cash        NUMERIC(12,2) DEFAULT 0,
  cash_sales          NUMERIC(12,2) DEFAULT 0,
  pix_sales           NUMERIC(12,2) DEFAULT 0,
  card_sales          NUMERIC(12,2) DEFAULT 0,
  convenio_sales      NUMERIC(12,2) DEFAULT 0,
  bleed_amount        NUMERIC(12,2) DEFAULT 0,
  supply_amount       NUMERIC(12,2) DEFAULT 0,
  final_counted_cash  NUMERIC(12,2),
  discrepancy         NUMERIC(12,2) DEFAULT 0,
  status              TEXT NOT NULL DEFAULT 'aberto',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 8. SNGPC / FINANCEIRO / CLÍNICO / TRANSFERÊNCIAS / COMPRAS (mínimo)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_sngpc (
  id                         TEXT PRIMARY KEY,
  branch_id                  TEXT NOT NULL,
  period_start               DATE,
  period_end                 DATE,
  generation_date            TIMESTAMPTZ DEFAULT NOW(),
  total_entries              INTEGER DEFAULT 0,
  total_outputs              INTEGER DEFAULT 0,
  xml_hash                   TEXT,
  status                     TEXT DEFAULT 'pendente',
  anvisa_receipt             TEXT,
  days_remaining_to_deadline INTEGER DEFAULT 7,
  pharmacist_responsible     TEXT,
  crf                        TEXT,
  created_at                 TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                 TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farma_financial_entries (
  id               TEXT PRIMARY KEY,
  branch_id        TEXT NOT NULL,
  type             TEXT NOT NULL,          -- pagar | receber
  description      TEXT NOT NULL,
  category         TEXT NOT NULL,
  entity_name      TEXT NOT NULL,
  amount           NUMERIC(12,2) NOT NULL,
  due_date         DATE NOT NULL,
  payment_date     DATE,
  status           TEXT NOT NULL DEFAULT 'aberto',
  document_number  TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farma_clinical_services (
  id           TEXT PRIMARY KEY,
  branch_id    TEXT NOT NULL,
  client_id    TEXT,
  client_name  TEXT,
  service_type TEXT NOT NULL,
  data         JSONB NOT NULL DEFAULT '{}'::jsonb,
  performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  operator_id  TEXT,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farma_transfers (
  id           TEXT PRIMARY KEY,
  from_branch  TEXT NOT NULL,
  to_branch    TEXT NOT NULL,
  product_id   TEXT NOT NULL,
  batch_id     TEXT,
  quantity     INTEGER NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pendente',
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farma_purchase_orders (
  id            TEXT PRIMARY KEY,
  branch_id     TEXT NOT NULL,
  supplier_id   TEXT,
  status        TEXT NOT NULL DEFAULT 'rascunho',
  items         JSONB NOT NULL DEFAULT '[]'::jsonb,
  total         NUMERIC(12,2) DEFAULT 0,
  ordered_at    TIMESTAMPTZ,
  received_at   TIMESTAMPTZ,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 9. AUDITORIA + SETTINGS + RBAC
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farma_audit_logs (
  id          TEXT PRIMARY KEY,
  timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id     TEXT NOT NULL,
  user_name   TEXT NOT NULL,
  user_role   TEXT NOT NULL,
  branch_id   TEXT NOT NULL,
  action      TEXT NOT NULL,
  module      TEXT NOT NULL,
  details     TEXT NOT NULL,
  severity    TEXT NOT NULL DEFAULT 'low',
  prev_hash   TEXT,
  hash        TEXT,
  ip_address  TEXT,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farma_audit_ts ON public.farma_audit_logs (timestamp DESC);

CREATE TABLE IF NOT EXISTS public.farma_settings (
  id         TEXT PRIMARY KEY DEFAULT 'primary',
  data       JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farma_branch_rbac (
  id          TEXT PRIMARY KEY,
  branch_id   TEXT NOT NULL REFERENCES public.farma_branches(id) ON DELETE CASCADE,
  role        TEXT NOT NULL,
  module_id   TEXT NOT NULL,
  can_view    BOOLEAN NOT NULL DEFAULT FALSE,
  can_create  BOOLEAN NOT NULL DEFAULT FALSE,
  can_edit    BOOLEAN NOT NULL DEFAULT FALSE,
  can_delete  BOOLEAN NOT NULL DEFAULT FALSE,
  can_approve BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (branch_id, role, module_id)
);

-- ---------------------------------------------------------------------------
-- 10. RLS — bootstrap (autenticado pode operar; anon só leitura limitada)
--     Aperte políticas por filial quando o app enviar JWT custom claims.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'farma_branches','farma_users','farma_profiles','farma_products','farma_batches',
    'farma_clients','farma_prescribers','farma_suppliers','farma_pbms','farma_sales',
    'farma_cashier_sessions','farma_sngpc','farma_financial_entries','farma_clinical_services',
    'farma_transfers','farma_purchase_orders','farma_audit_logs','farma_settings','farma_branch_rbac'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Remove policies antigas de bootstrap (idempotente)
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename LIKE 'farma_%'
      AND policyname LIKE 'farma_bootstrap_%'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- authenticated: full access (MVP farmácia única / equipe pequena)
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'farma_branches','farma_users','farma_profiles','farma_products','farma_batches',
    'farma_clients','farma_prescribers','farma_suppliers','farma_pbms','farma_sales',
    'farma_cashier_sessions','farma_sngpc','farma_financial_entries','farma_clinical_services',
    'farma_transfers','farma_purchase_orders','farma_audit_logs','farma_settings','farma_branch_rbac'
  ]
  LOOP
    EXECUTE format(
      'CREATE POLICY farma_bootstrap_auth_all ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
      t
    );
  END LOOP;
END $$;

-- service_role já bypassa RLS; anon: leitura de catálogo básico (opcional)
CREATE POLICY farma_bootstrap_anon_read_branches ON public.farma_branches
  FOR SELECT TO anon USING (true);
CREATE POLICY farma_bootstrap_anon_read_products ON public.farma_products
  FOR SELECT TO anon USING (active = true);

-- Perfil: usuário só vê/edita o próprio registro (além da policy all authenticated —
-- em produção troque farma_bootstrap_auth_all em farma_profiles por policies mais rígidas)

-- ---------------------------------------------------------------------------
-- 11. SEED — filial matriz
-- ---------------------------------------------------------------------------
INSERT INTO public.farma_branches (id, code, name, cnpj, address, city, state, phone, pharmacist_responsible, crf)
VALUES (
  'branch-001',
  '001',
  'UbjFarma Matriz',
  '00.000.000/0001-00',
  'Av. Principal, 100',
  'Fortaleza',
  'CE',
  '(85) 3000-0000',
  'Farmacêutico Responsável',
  'CRF-CE 00000'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.farma_settings (id, data)
VALUES (
  'primary',
  jsonb_build_object(
    'companyName', 'UbjFarma',
    'timezone', 'America/Fortaleza',
    'currency', 'BRL',
    'sngpcEnabled', true,
    'nfceEnabled', false
  )
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 12. VIEW estoque resumido
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.farma_v_stock_summary AS
SELECT
  p.id AS product_id,
  p.branch_id,
  p.code,
  p.ean,
  p.name,
  p.current_stock,
  p.stock_min,
  COALESCE(SUM(b.quantity), 0)::INTEGER AS batch_qty,
  MIN(b.expiration_date) AS nearest_expiration
FROM public.farma_products p
LEFT JOIN public.farma_batches b ON b.product_id = p.id
GROUP BY p.id;

-- =============================================================================
-- PÓS-SETUP (rode DEPOIS de criar o usuário no Authentication)
-- =============================================================================
-- 1) Authentication → Users → Add user (e-mail + senha)
-- 2) Descomente e ajuste:
--
-- UPDATE public.farma_profiles
-- SET
--   role = 'admin',
--   name = 'Administrador',
--   username = 'admin',
--   branch_ids = '["branch-001"]'::jsonb,
--   active = true
-- WHERE email = 'neimargomespvh@gmail.com';
--
-- =============================================================================
