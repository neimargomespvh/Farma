-- ============================================================================
-- FARMACORE ERP / UBJFARMA
-- Script 000: Limpeza do schema antigo (TEXT ids)
-- Execute ESTE arquivo ANTES do 001_farmacore_complete_schema.sql
--
-- ATENÇÃO: Este script APAGA todas as tabelas farma_* existentes.
-- Use apenas em ambiente de desenvolvimento / demonstração.
-- Em produção com dados reais, faça backup antes.
-- ============================================================================

-- Desabilitar temporariamente RLS para facilitar o drop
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
END;
$$;

-- Remover views
DROP VIEW IF EXISTS public.v_stock_summary CASCADE;

-- Remover tabelas na ordem correta (dependências primeiro)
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
DROP TABLE IF EXISTS public.farma_users CASCADE;  -- nome antigo, se existir

-- Remover funções auxiliares antigas (serão recriadas no 001)
DROP FUNCTION IF EXISTS public.set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.generate_sha256(TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.user_branch_ids() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Remover trigger de auth (será recriado)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Confirmação
DO $$
BEGIN
  RAISE NOTICE 'Schema antigo removido com sucesso. Agora execute o arquivo 001_farmacore_complete_schema.sql';
END;
$$;
