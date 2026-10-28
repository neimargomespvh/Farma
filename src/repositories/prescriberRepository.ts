/**
 * Repository de Médicos e Prescritores (CRM)
 * Tabela: farma_prescribers
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { Prescriber } from '../types/pharmacy';

interface DbPrescriber {
  id: string;
  name: string;
  crm: string;
  crm_state: string;
  specialty: string;
  phone: string | null;
  created_at?: string;
  updated_at?: string;
}

function mapPrescriber(db: DbPrescriber): Prescriber {
  return {
    id: db.id,
    name: db.name,
    crm: db.crm,
    crmState: db.crm_state,
    specialty: db.specialty,
    phone: db.phone || '',
  };
}

function toDbPrescriber(p: Prescriber): Record<string, unknown> {
  return {
    id: p.id,
    name: p.name,
    crm: p.crm,
    crm_state: p.crmState,
    specialty: p.specialty,
    phone: p.phone || null,
  };
}

export const prescriberRepository = {
  async list(): Promise<Prescriber[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_prescribers')
      .select('*')
      .order('name');

    if (error) throw error;
    return (data as DbPrescriber[]).map(mapPrescriber);
  },

  async upsert(prescriber: Prescriber): Promise<Prescriber> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_prescribers')
      .upsert(toDbPrescriber(prescriber))
      .select()
      .single();

    if (error) throw error;
    return mapPrescriber(data as DbPrescriber);
  }
};
