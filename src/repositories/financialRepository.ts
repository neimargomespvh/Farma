/**
 * Repository do Financeiro (Contas a Pagar e Receber, Fluxo de Caixa)
 * Tabela: farma_financial_entries
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { FinancialEntry } from '../types/pharmacy';

interface DbFinancialEntry {
  id: string;
  branch_id: string;
  type: 'pagar' | 'receber';
  description: string;
  category: string;
  entity_name: string;
  amount: number;
  due_date: string;
  payment_date: string | null;
  status: 'aberto' | 'pago' | 'vencido' | 'cancelado';
  document_number: string | null;
  created_at?: string;
  updated_at?: string;
}

function mapFinancial(db: DbFinancialEntry): FinancialEntry {
  return {
    id: db.id,
    branchId: db.branch_id,
    type: db.type,
    description: db.description,
    category: db.category as any,
    entityName: db.entity_name,
    amount: Number(db.amount || 0),
    dueDate: db.due_date,
    paymentDate: db.payment_date || undefined,
    status: db.status,
    documentNumber: db.document_number || undefined,
  };
}

function toDbFinancial(fe: FinancialEntry): Record<string, unknown> {
  return {
    id: fe.id,
    branch_id: fe.branchId,
    type: fe.type,
    description: fe.description,
    category: fe.category,
    entity_name: fe.entityName,
    amount: fe.amount,
    due_date: fe.dueDate,
    payment_date: fe.paymentDate || null,
    status: fe.status,
    document_number: fe.documentNumber || null,
  };
}

export const financialRepository = {
  async list(branchId?: string): Promise<FinancialEntry[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    let query = sb.from('farma_financial_entries').select('*').order('due_date', { ascending: false });
    if (branchId) {
      query = query.eq('branch_id', branchId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data as DbFinancialEntry[]).map(mapFinancial);
  },

  async upsert(entry: FinancialEntry): Promise<FinancialEntry> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_financial_entries')
      .upsert(toDbFinancial(entry))
      .select()
      .single();

    if (error) throw error;
    return mapFinancial(data as DbFinancialEntry);
  },

  async settle(id: string, paymentDate?: string): Promise<void> {
    const sb = requireSupabase();
    const { error } = await sb
      .from('farma_financial_entries')
      .update({
        status: 'pago',
        payment_date: paymentDate || new Date().toISOString().substring(0, 10),
      })
      .eq('id', id);

    if (error) throw error;
  }
};
