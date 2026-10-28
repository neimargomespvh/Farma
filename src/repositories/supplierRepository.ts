/**
 * Repository de Fornecedores e Distribuidoras
 * Tabela: farma_suppliers
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { Supplier } from '../types/pharmacy';

interface DbSupplier {
  id: string;
  name: string;
  cnpj: string;
  trade_name: string;
  contact_name: string;
  phone: string;
  email: string;
  payment_terms: string;
  lead_time_days: number;
  created_at?: string;
  updated_at?: string;
}

function mapSupplier(db: DbSupplier): Supplier {
  return {
    id: db.id,
    name: db.name,
    cnpj: db.cnpj || '',
    tradeName: db.trade_name || '',
    contactName: db.contact_name || '',
    phone: db.phone || '',
    email: db.email || '',
    paymentTerms: db.payment_terms || '',
    leadTimeDays: Number(db.lead_time_days || 1),
  };
}

function toDbSupplier(s: Supplier): Record<string, unknown> {
  return {
    id: s.id,
    name: s.name,
    cnpj: s.cnpj,
    trade_name: s.tradeName,
    contact_name: s.contactName,
    phone: s.phone,
    email: s.email,
    payment_terms: s.paymentTerms,
    lead_time_days: s.leadTimeDays,
  };
}

export const supplierRepository = {
  async list(): Promise<Supplier[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_suppliers')
      .select('*')
      .order('name');

    if (error) throw error;
    return (data as DbSupplier[]).map(mapSupplier);
  },

  async upsert(supplier: Supplier): Promise<Supplier> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_suppliers')
      .upsert(toDbSupplier(supplier))
      .select()
      .single();

    if (error) throw error;
    return mapSupplier(data as DbSupplier);
  }
};
