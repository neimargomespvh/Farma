/**
 * Repository de Sessões de Caixa (PDV Frente de Caixa)
 * Tabela: farma_cashier_sessions
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { CashierSession } from '../types/pharmacy';

interface DbCashierSession {
  id: string;
  branch_id: string;
  terminal_number: string;
  operator_id: string;
  operator_name: string;
  opened_at: string;
  closed_at: string | null;
  initial_cash: number;
  cash_sales: number;
  pix_sales: number;
  card_sales: number;
  convenio_sales: number;
  bleed_amount: number;
  supply_amount: number;
  final_counted_cash: number | null;
  discrepancy: number | null;
  status: 'aberto' | 'fechado';
  created_at?: string;
  updated_at?: string;
}

function mapCashier(db: DbCashierSession): CashierSession {
  return {
    id: db.id,
    branchId: db.branch_id,
    terminalNumber: db.terminal_number,
    operatorId: db.operator_id,
    operatorName: db.operator_name,
    openedAt: db.opened_at,
    closedAt: db.closed_at || undefined,
    initialCash: Number(db.initial_cash || 0),
    cashSales: Number(db.cash_sales || 0),
    pixSales: Number(db.pix_sales || 0),
    cardSales: Number(db.card_sales || 0),
    convenioSales: Number(db.convenio_sales || 0),
    bleedAmount: Number(db.bleed_amount || 0),
    supplyAmount: Number(db.supply_amount || 0),
    finalCountedCash: db.final_counted_cash !== null ? Number(db.final_counted_cash) : undefined,
    discrepancy: db.discrepancy !== null ? Number(db.discrepancy) : undefined,
    status: db.status,
  };
}

function toDbCashier(cs: CashierSession): Record<string, unknown> {
  return {
    id: cs.id,
    branch_id: cs.branchId,
    terminal_number: cs.terminalNumber,
    operator_id: cs.operatorId,
    operator_name: cs.operatorName,
    opened_at: cs.openedAt,
    closed_at: cs.closedAt || null,
    initial_cash: cs.initialCash,
    cash_sales: cs.cashSales,
    pix_sales: cs.pixSales,
    card_sales: cs.cardSales,
    convenio_sales: cs.convenioSales,
    bleed_amount: cs.bleedAmount,
    supply_amount: cs.supplyAmount,
    final_counted_cash: cs.finalCountedCash ?? null,
    discrepancy: cs.discrepancy ?? null,
    status: cs.status,
  };
}

export const cashierRepository = {
  async list(branchId?: string, limit: number = 50): Promise<CashierSession[]> {
    if (!isSupabaseEnabled()) return [];
    const sb = requireSupabase();
    let query = sb.from('farma_cashier_sessions').select('*').order('opened_at', { ascending: false }).limit(limit);
    if (branchId) {
      query = query.eq('branch_id', branchId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data as DbCashierSession[]).map(mapCashier);
  },

  async getActiveSession(branchId: string): Promise<CashierSession | null> {
    if (!isSupabaseEnabled()) return null;
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_cashier_sessions')
      .select('*')
      .eq('branch_id', branchId)
      .eq('status', 'aberto')
      .order('opened_at', { ascending: false })
      .maybeSingle();

    if (error) throw error;
    return data ? mapCashier(data as DbCashierSession) : null;
  },

  async upsert(session: CashierSession): Promise<CashierSession> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_cashier_sessions')
      .upsert(toDbCashier(session))
      .select()
      .single();

    if (error) throw error;
    return mapCashier(data as DbCashierSession);
  },

  async openSession(params: {
    branchId: string;
    terminalNumber: string;
    operatorId: string;
    operatorName: string;
    initialCash: number;
  }): Promise<CashierSession> {
    const session: CashierSession = {
      id: `cx_${Date.now()}`,
      branchId: params.branchId,
      terminalNumber: params.terminalNumber,
      operatorId: params.operatorId,
      operatorName: params.operatorName,
      openedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      initialCash: params.initialCash,
      cashSales: 0,
      pixSales: 0,
      cardSales: 0,
      convenioSales: 0,
      bleedAmount: 0,
      supplyAmount: 0,
      status: 'aberto'
    };
    return this.upsert(session);
  },

  async closeSession(sessionId: string, finalCountedCash: number): Promise<void> {
    if (!isSupabaseEnabled()) return;
    const sb = requireSupabase();
    await sb
      .from('farma_cashier_sessions')
      .update({
        closed_at: new Date().toISOString().replace('T', ' ').substring(0, 16),
        final_counted_cash: finalCountedCash,
        status: 'fechado'
      })
      .eq('id', sessionId);
  }
};
