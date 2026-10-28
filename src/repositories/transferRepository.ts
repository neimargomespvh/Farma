/**
 * Repository de Transferências Entre Filiais
 * Tabela: farma_transfers
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { StockTransfer } from '../types/pharmacy';

interface DbTransfer {
  id: string;
  origin_branch_id: string;
  destination_branch_id: string;
  product_id: string;
  product_name: string;
  batch_number: string | null;
  quantity: number;
  requested_by: string;
  request_date: string;
  status: 'pendente' | 'aprovado' | 'em_transito' | 'recebido' | 'rejeitado';
  approved_by: string | null;
  created_at?: string;
  updated_at?: string;
}

function mapTransfer(db: DbTransfer): StockTransfer {
  return {
    id: db.id,
    originBranchId: db.origin_branch_id,
    destinationBranchId: db.destination_branch_id,
    productId: db.product_id,
    productName: db.product_name,
    batchNumber: db.batch_number || '',
    quantity: Number(db.quantity || 0),
    requestedBy: db.requested_by,
    requestDate: db.request_date,
    status: db.status,
    approvedBy: db.approved_by || undefined,
  };
}

function toDbTransfer(t: StockTransfer): Record<string, unknown> {
  return {
    id: t.id,
    origin_branch_id: t.originBranchId,
    destination_branch_id: t.destinationBranchId,
    product_id: t.productId,
    product_name: t.productName,
    batch_number: t.batchNumber || null,
    quantity: t.quantity,
    requested_by: t.requestedBy,
    request_date: t.requestDate,
    status: t.status,
    approved_by: t.approvedBy || null,
  };
}

export const transferRepository = {
  async list(): Promise<StockTransfer[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_transfers')
      .select('*')
      .order('request_date', { ascending: false });

    if (error) throw error;
    return (data as DbTransfer[]).map(mapTransfer);
  },

  async upsert(transfer: StockTransfer): Promise<StockTransfer> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_transfers')
      .upsert(toDbTransfer(transfer))
      .select()
      .single();

    if (error) throw error;
    return mapTransfer(data as DbTransfer);
  },

  async create(data: Omit<StockTransfer, 'id' | 'status' | 'requestDate'>): Promise<StockTransfer> {
    const transfer: StockTransfer = {
      ...data,
      id: `tr_${Date.now()}`,
      requestDate: new Date().toISOString().substring(0, 10),
      status: 'pendente'
    };
    return this.upsert(transfer);
  },

  async updateStatus(transferId: string, status: StockTransfer['status']): Promise<void> {
    if (!isSupabaseEnabled()) return;
    const sb = requireSupabase();
    await sb
      .from('farma_transfers')
      .update({ status })
      .eq('id', transferId);
  }
};
