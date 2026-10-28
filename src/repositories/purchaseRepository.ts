/**
 * Repository de Pedidos de Compra
 * Tabela: farma_purchase_orders
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { PurchaseOrder } from '../types/pharmacy';

interface DbPurchaseOrder {
  id: string;
  order_number: string;
  date: string;
  supplier_id: string;
  supplier_name: string;
  branch_id: string;
  items: any[];
  total_amount: number;
  status: 'rascunho' | 'aprovado' | 'enviado' | 'recebido' | 'cancelado';
  created_by: string;
  approved_by: string | null;
  created_at?: string;
  updated_at?: string;
}

function mapPurchase(db: DbPurchaseOrder): PurchaseOrder {
  return {
    id: db.id,
    orderNumber: db.order_number,
    date: db.date,
    supplierId: db.supplier_id,
    supplierName: db.supplier_name,
    branchId: db.branch_id,
    items: Array.isArray(db.items) ? db.items : [],
    totalAmount: Number(db.total_amount || 0),
    status: db.status,
    createdBy: db.created_by,
    approvedBy: db.approved_by || undefined,
  };
}

function toDbPurchase(po: PurchaseOrder): Record<string, unknown> {
  return {
    id: po.id,
    order_number: po.orderNumber,
    date: po.date,
    supplier_id: po.supplierId,
    supplier_name: po.supplierName,
    branch_id: po.branchId,
    items: po.items,
    total_amount: po.totalAmount,
    status: po.status,
    created_by: po.createdBy,
    approved_by: po.approvedBy || null,
  };
}

export const purchaseRepository = {
  async list(branchId?: string): Promise<PurchaseOrder[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    let query = sb.from('farma_purchase_orders').select('*').order('date', { ascending: false });
    if (branchId) {
      query = query.eq('branch_id', branchId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data as DbPurchaseOrder[]).map(mapPurchase);
  },

  async upsert(order: PurchaseOrder): Promise<PurchaseOrder> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_purchase_orders')
      .upsert(toDbPurchase(order))
      .select()
      .single();

    if (error) throw error;
    return mapPurchase(data as DbPurchaseOrder);
  },

  async create(data: Omit<PurchaseOrder, 'id' | 'orderNumber' | 'date' | 'status'>): Promise<PurchaseOrder> {
    const order: PurchaseOrder = {
      ...data,
      id: `po_${Date.now()}`,
      orderNumber: `PED-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().substring(0, 10),
      status: 'aprovado'
    };
    return this.upsert(order);
  },

  async updateStatus(orderId: string, status: PurchaseOrder['status']): Promise<void> {
    if (!isSupabaseEnabled()) return;
    const sb = requireSupabase();
    await sb
      .from('farma_purchase_orders')
      .update({ status })
      .eq('id', orderId);
  }
};
