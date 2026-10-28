-- ============================================================================
-- FARMACORE ERP / UBJFARMA
-- Script 000b: Remove todas as policies farma_* (fix rápido)
-- Execute se aparecer erro "policy already exists"
-- Depois rode novamente o 001_farmacore_complete_schema.sql
-- ============================================================================

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename LIKE 'farma_%'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
    RAISE NOTICE 'Policy removida: % em %', r.policyname, r.tablename;
  END LOOP;
END;
$$;

DO $$
BEGIN
  RAISE NOTICE 'Todas as policies farma_* foram removidas. Execute agora o 001_farmacore_complete_schema.sql';
END;
$$;
