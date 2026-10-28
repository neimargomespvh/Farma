/**
 * Repository de Convênios & PBMs
 * Tabela: farma_pbms
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { PBMPlan } from '../types/pharmacy';

interface DbPbm {
  id: string;
  name: string;
  operator_code: string;
  discount_percentage: number;
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

function mapPbm(db: DbPbm): PBMPlan {
  return {
    id: db.id,
    name: db.name,
    operatorCode: db.operator_code,
    discountPercentage: Number(db.discount_percentage || 0),
    active: db.active !== false,
  };
}

function toDbPbm(p: PBMPlan): Record<string, unknown> {
  return {
    id: p.id,
    name: p.name,
    operator_code: p.operatorCode,
    discount_percentage: p.discountPercentage,
    active: p.active,
  };
}

export const pbmRepository = {
  async list(): Promise<PBMPlan[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_pbms')
      .select('*')
      .order('name');

    if (error) throw error;
    return (data as DbPbm[]).map(mapPbm);
  },

  async upsert(pbm: PBMPlan): Promise<PBMPlan> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_pbms')
      .upsert(toDbPbm(pbm))
      .select()
      .single();

    if (error) throw error;
    return mapPbm(data as DbPbm);
  }
};
