/**
 * Repository do SNGPC Anvisa (Portaria 344/98 & RDC 22/2014)
 * Tabela: farma_sngpc
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { SngpcTransmission } from '../types/pharmacy';

interface DbSngpc {
  id: string;
  branch_id: string;
  period_start: string;
  period_end: string;
  generation_date: string;
  total_entries: number;
  total_outputs: number;
  xml_hash: string;
  status: 'pendente' | 'transmitido_sucesso' | 'rejeitado_anvisa';
  anvisa_receipt: string | null;
  days_remaining_to_deadline: number;
  pharmacist_responsible: string;
  crf: string;
  created_at?: string;
  updated_at?: string;
}

function mapSngpc(db: DbSngpc): SngpcTransmission {
  return {
    id: db.id,
    branchId: db.branch_id,
    periodStart: db.period_start,
    periodEnd: db.period_end,
    generationDate: db.generation_date,
    totalEntries: Number(db.total_entries || 0),
    totalOutputs: Number(db.total_outputs || 0),
    xmlHash: db.xml_hash,
    status: db.status,
    anvisaReceipt: db.anvisa_receipt || undefined,
    daysRemainingToDeadline: Number(db.days_remaining_to_deadline || 7),
    pharmacistResponsible: db.pharmacist_responsible,
    crf: db.crf,
  };
}

function toDbSngpc(s: SngpcTransmission): Record<string, unknown> {
  return {
    id: s.id,
    branch_id: s.branchId,
    period_start: s.periodStart,
    period_end: s.periodEnd,
    generation_date: s.generationDate,
    total_entries: s.totalEntries,
    total_outputs: s.totalOutputs,
    xml_hash: s.xmlHash,
    status: s.status,
    anvisa_receipt: s.anvisaReceipt || null,
    days_remaining_to_deadline: s.daysRemainingToDeadline,
    pharmacist_responsible: s.pharmacistResponsible,
    crf: s.crf,
  };
}

export const sngpcRepository = {
  async list(branchId?: string): Promise<SngpcTransmission[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    let query = sb.from('farma_sngpc').select('*').order('generation_date', { ascending: false });
    if (branchId) {
      query = query.eq('branch_id', branchId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data as DbSngpc[]).map(mapSngpc);
  },

  async upsert(record: SngpcTransmission): Promise<SngpcTransmission> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_sngpc')
      .upsert(toDbSngpc(record))
      .select()
      .single();

    if (error) throw error;
    return mapSngpc(data as DbSngpc);
  },

  async updateReceipt(id: string, receipt: string, xmlHash: string): Promise<void> {
    if (!isSupabaseEnabled()) return;
    const sb = requireSupabase();
    await sb
      .from('farma_sngpc')
      .update({ anvisa_receipt: receipt, xml_hash: xmlHash, status: 'transmitido_sucesso' })
      .eq('id', id);
  }
};
