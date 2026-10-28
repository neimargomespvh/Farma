/**
 * Repository de Vendas (PDV) & Baixa PEPS
 * Fonte da verdade: Supabase (farma_sales + farma_batches)
 * Suporte a contingência offline com sincronização em lote.
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import { batchRepository } from './productRepository';
import type { Sale, SaleItem } from '../types/pharmacy';

interface DbSale {
  id: string;
  code: string;
  timestamp: string;
  branch_id: string;
  operator_id: string;
  operator_name: string | null;
  client_id: string | null;
  client_name: string | null;
  client_cpf: string | null;
  items: SaleItem[];
  subtotal: number;
  discount_total: number;
  total: number;
  payment_method: string;
  payment_details: Record<string, unknown> | null;
  nfce_number: string | null;
  nfce_access_key: string | null;
  nfce_qrcode_url: string | null;
  status: 'concluida' | 'cancelada' | 'offline_pendente';
  cancellation_reason: string | null;
  cancelled_by: string | null;
  controlled_data: any;
  created_at?: string;
  updated_at?: string;
}

function mapSale(db: DbSale): Sale {
  return {
    id: db.id,
    code: db.code,
    timestamp: db.timestamp,
    branchId: db.branch_id,
    operatorId: db.operator_id,
    operatorName: db.operator_name || 'Operador',
    clientId: db.client_id || undefined,
    clientName: db.client_name || undefined,
    clientCpf: db.client_cpf || undefined,
    items: Array.isArray(db.items) ? db.items : [],
    subtotal: Number(db.subtotal),
    discountTotal: Number(db.discount_total),
    total: Number(db.total),
    paymentMethod: db.payment_method as any,
    paymentDetails: db.payment_details || undefined,
    nfceNumber: db.nfce_number || undefined,
    nfceAccessKey: db.nfce_access_key || undefined,
    nfceQrCodeUrl: db.nfce_qrcode_url || undefined,
    status: db.status as any,
    cancellationReason: db.cancellation_reason || undefined,
    cancelledBy: db.cancelled_by || undefined,
    controlledData: db.controlled_data || undefined,
  };
}

function toDbSale(sale: Sale): Record<string, unknown> {
  return {
    id: sale.id && sale.id.length === 36 ? sale.id : undefined, // se for UUID válido
    code: sale.code,
    timestamp: sale.timestamp,
    branch_id: sale.branchId,
    operator_id: sale.operatorId,
    operator_name: sale.operatorName || null,
    client_id: sale.clientId || null,
    client_name: sale.clientName || null,
    client_cpf: sale.clientCpf || null,
    items: sale.items,
    subtotal: sale.subtotal,
    discount_total: sale.discountTotal,
    total: sale.total,
    payment_method: sale.paymentMethod,
    payment_details: sale.paymentDetails || null,
    nfce_number: sale.nfceNumber || null,
    nfce_access_key: sale.nfceAccessKey || null,
    nfce_qrcode_url: sale.nfceQrCodeUrl || null,
    status: sale.status || 'concluida',
    cancellation_reason: sale.cancellationReason || null,
    cancelled_by: sale.cancelledBy || null,
    controlled_data: sale.controlledData || null,
  };
}

export const saleRepository = {
  /**
   * Registra uma venda no Supabase e baixa lotes via PEPS/FIFO
   */
  async recordSale(sale: Sale, options: { decrementStock?: boolean } = { decrementStock: true }): Promise<Sale> {
    const sb = requireSupabase();

    // 1. Baixa lotes PEPS se solicitado e se houver itens
    if (options.decrementStock && Array.isArray(sale.items)) {
      for (const item of sale.items) {
        try {
          await batchRepository.consumePeps(item.product.id, sale.branchId, item.quantity);
        } catch (stockErr: any) {
          console.warn(`[saleRepository] Aviso PEPS no produto ${item.product.name}:`, stockErr?.message);
          // Prossegue mesmo se não houver lote cadastrado no Supabase
        }
      }
    }

    // 2. Persiste venda
    const payload = toDbSale(sale);
    const { data, error } = await sb
      .from('farma_sales')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return mapSale(data as DbSale);
  },

  /**
   * Lista histórico de vendas da filial
   */
  async listByBranch(branchId: string, limit: number = 100): Promise<Sale[]> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_sales')
      .select('*')
      .eq('branch_id', branchId)
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data as DbSale[]).map(mapSale);
  },

  /**
   * Cancela uma venda
   */
  async cancelSale(saleId: string, reason: string, cancelledBy: string): Promise<Sale> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_sales')
      .update({
        status: 'cancelada',
        cancellation_reason: reason,
        cancelled_by: cancelledBy,
      })
      .eq('id', saleId)
      .select()
      .single();

    if (error) throw error;
    return mapSale(data as DbSale);
  },

  /**
   * Sincroniza vendas offline acumuladas
   */
  async syncOfflineBatch(sales: Sale[]): Promise<{ synced: number; failed: number; errors: string[] }> {
    if (!isSupabaseEnabled() || sales.length === 0) {
      return { synced: 0, failed: 0, errors: [] };
    }

    let synced = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const sale of sales) {
      try {
        await this.recordSale({ ...sale, status: 'concluida' }, { decrementStock: false });
        synced++;
      } catch (err: any) {
        failed++;
        errors.push(`Venda ${sale.code}: ${err?.message || 'Erro desconhecido'}`);
      }
    }

    return { synced, failed, errors };
  },
};
