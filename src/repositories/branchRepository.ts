/**
 * Repository de Filiais / Empresas (Multi-Empresa)
 * Tabela: farma_branches
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { Branch } from '../types/pharmacy';

interface DbBranch {
  id: string;
  code: string;
  name: string;
  cnpj: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  pharmacist_responsible: string;
  crf: string;
  created_at?: string;
  updated_at?: string;
}

function mapBranch(db: DbBranch): Branch {
  return {
    id: db.id,
    code: db.code,
    name: db.name,
    cnpj: db.cnpj || '',
    address: db.address || '',
    city: db.city || '',
    state: db.state || '',
    phone: db.phone || '',
    pharmacistResponsible: db.pharmacist_responsible || '',
    crf: db.crf || '',
  };
}

function toDbBranch(b: Branch): Record<string, unknown> {
  return {
    id: b.id,
    code: b.code,
    name: b.name,
    cnpj: b.cnpj,
    address: b.address,
    city: b.city,
    state: b.state,
    phone: b.phone,
    pharmacist_responsible: b.pharmacistResponsible,
    crf: b.crf,
  };
}

export const branchRepository = {
  async list(): Promise<Branch[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_branches')
      .select('*')
      .order('code');

    if (error) throw error;
    return (data as DbBranch[]).map(mapBranch);
  },

  async getById(id: string): Promise<Branch | null> {
    if (!isSupabaseEnabled()) return null;
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_branches')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data ? mapBranch(data as DbBranch) : null;
  },

  async upsert(branch: Branch): Promise<Branch> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_branches')
      .upsert(toDbBranch(branch))
      .select()
      .single();

    if (error) throw error;
    return mapBranch(data as DbBranch);
  },

  async delete(id: string): Promise<void> {
    const sb = requireSupabase();
    const { error } = await sb
      .from('farma_branches')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};
