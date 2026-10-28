/**
 * Repository de Serviços Farmacêuticos Clínicos (RDC 44/2009 Anvisa & DSF)
 * Tabela: farma_clinical_services
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { ClinicalServiceRecord } from '../types/pharmacy';

interface DbClinicalService {
  id: string;
  branch_id: string;
  service_type: string;
  date: string;
  patient_name: string;
  patient_cpf: string;
  patient_phone: string | null;
  pharmacist_name: string;
  pharmacist_crf: string;
  values: Record<string, unknown>;
  supplies_consumed: any[];
  declaration_number: string;
  created_at?: string;
  updated_at?: string;
}

function mapClinical(db: DbClinicalService): ClinicalServiceRecord {
  return {
    id: db.id,
    branchId: db.branch_id,
    serviceType: db.service_type as any,
    date: db.date,
    patientName: db.patient_name,
    patientCpf: db.patient_cpf,
    patientPhone: db.patient_phone || undefined,
    pharmacistName: db.pharmacist_name,
    pharmacistCrf: db.pharmacist_crf,
    values: db.values || {},
    suppliesConsumed: Array.isArray(db.supplies_consumed) ? db.supplies_consumed : [],
    declarationNumber: db.declaration_number,
  };
}

function toDbClinical(cs: ClinicalServiceRecord): Record<string, unknown> {
  return {
    id: cs.id,
    branch_id: cs.branchId,
    service_type: cs.serviceType,
    date: cs.date,
    patient_name: cs.patientName,
    patient_cpf: cs.patientCpf,
    patient_phone: cs.patientPhone || null,
    pharmacist_name: cs.pharmacistName,
    pharmacist_crf: cs.pharmacistCrf,
    values: cs.values || {},
    supplies_consumed: cs.suppliesConsumed || [],
    declaration_number: cs.declarationNumber,
  };
}

export const clinicalRepository = {
  async list(branchId?: string): Promise<ClinicalServiceRecord[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    let query = sb.from('farma_clinical_services').select('*').order('date', { ascending: false });
    if (branchId) {
      query = query.eq('branch_id', branchId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data as DbClinicalService[]).map(mapClinical);
  },

  async create(record: ClinicalServiceRecord): Promise<ClinicalServiceRecord> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_clinical_services')
      .insert(toDbClinical(record))
      .select()
      .single();

    if (error) throw error;
    return mapClinical(data as DbClinicalService);
  }
};
