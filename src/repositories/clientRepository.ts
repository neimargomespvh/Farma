/**
 * Repository de Clientes & CRM
 * Fonte da verdade: Supabase (farma_clients) com fallback transparente
 */

import { requireSupabase } from '../lib/supabaseClient';
import type { Client } from '../types/pharmacy';

interface DbClient {
  id: string;
  branch_id: string | null;
  name: string;
  cpf: string | null;
  phone: string | null;
  email: string | null;
  birth_date: string | null;
  address: string | null;
  loyalty_points: number;
  cashback_balance: number;
  credit_limit: number;
  convenio: string | null;
  chronic_conditions: string[];
  continuous_medications: string[];
  last_purchase_date: string | null;
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

function mapClient(db: DbClient): Client {
  return {
    id: db.id,
    branchId: db.branch_id || undefined,
    name: db.name,
    cpf: db.cpf || '',
    phone: db.phone || '',
    email: db.email || '',
    birthDate: db.birth_date || '',
    address: db.address || '',
    loyaltyPoints: Number(db.loyalty_points || 0),
    cashbackBalance: Number(db.cashback_balance || 0),
    creditLimit: Number(db.credit_limit || 0),
    convenio: db.convenio || '',
    chronicConditions: Array.isArray(db.chronic_conditions) ? db.chronic_conditions : [],
    continuousMedications: Array.isArray(db.continuous_medications) ? db.continuous_medications : [],
    lastPurchaseDate: db.last_purchase_date || undefined,
  };
}

function toDbClient(client: Partial<Client> & { name: string }): Record<string, unknown> {
  return {
    branch_id: client.branchId || null,
    name: client.name,
    cpf: client.cpf || null,
    phone: client.phone || null,
    email: client.email || null,
    birth_date: client.birthDate || null,
    address: client.address || null,
    loyalty_points: client.loyaltyPoints ?? 0,
    cashback_balance: client.cashbackBalance ?? 0,
    credit_limit: client.creditLimit ?? 0,
    convenio: client.convenio || null,
    chronic_conditions: client.chronicConditions || [],
    continuous_medications: client.continuousMedications || [],
    last_purchase_date: client.lastPurchaseDate || null,
    active: true,
  };
}

export const clientRepository = {
  /**
   * Lista clientes de uma filial (ou todos se branchId não especificado)
   */
  async list(branchId?: string): Promise<Client[]> {
    const sb = requireSupabase();
    let query = sb.from('farma_clients').select('*').eq('active', true).order('name');
    if (branchId) {
      query = query.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data as DbClient[]).map(mapClient);
  },

  /**
   * Busca cliente por CPF
   */
  async findByCpf(cpf: string, branchId?: string): Promise<Client | null> {
    const sb = requireSupabase();
    let query = sb.from('farma_clients').select('*').eq('cpf', cpf).eq('active', true);
    if (branchId) {
      query = query.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }
    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    return data ? mapClient(data as DbClient) : null;
  },

  /**
   * Cria novo cliente
   */
  async create(client: Omit<Client, 'id'>): Promise<Client> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_clients')
      .insert(toDbClient(client))
      .select()
      .single();

    if (error) throw error;
    return mapClient(data as DbClient);
  },

  /**
   * Atualiza dados cadastrais
   */
  async update(clientId: string, patch: Partial<Client>): Promise<Client> {
    const sb = requireSupabase();
    const dbPatch: Record<string, unknown> = {};

    if (patch.name !== undefined) dbPatch.name = patch.name;
    if (patch.cpf !== undefined) dbPatch.cpf = patch.cpf;
    if (patch.phone !== undefined) dbPatch.phone = patch.phone;
    if (patch.email !== undefined) dbPatch.email = patch.email;
    if (patch.birthDate !== undefined) dbPatch.birth_date = patch.birthDate;
    if (patch.address !== undefined) dbPatch.address = patch.address;
    if (patch.loyaltyPoints !== undefined) dbPatch.loyalty_points = patch.loyaltyPoints;
    if (patch.cashbackBalance !== undefined) dbPatch.cashback_balance = patch.cashbackBalance;
    if (patch.creditLimit !== undefined) dbPatch.credit_limit = patch.creditLimit;
    if (patch.convenio !== undefined) dbPatch.convenio = patch.convenio;
    if (patch.chronicConditions !== undefined) dbPatch.chronic_conditions = patch.chronicConditions;
    if (patch.continuousMedications !== undefined) dbPatch.continuous_medications = patch.continuousMedications;
    if (patch.lastPurchaseDate !== undefined) dbPatch.last_purchase_date = patch.lastPurchaseDate;

    const { data, error } = await sb
      .from('farma_clients')
      .update(dbPatch)
      .eq('id', clientId)
      .select()
      .single();

    if (error) throw error;
    return mapClient(data as DbClient);
  },

  /**
   * Insere ou atualiza cliente por ID
   */
  async upsert(client: Client): Promise<Client> {
    const sb = requireSupabase();
    const dbPayload = {
      id: client.id && client.id.length === 36 ? client.id : undefined,
      ...toDbClient(client)
    };
    const { data, error } = await sb
      .from('farma_clients')
      .upsert(dbPayload)
      .select()
      .single();

    if (error) throw error;
    return mapClient(data as DbClient);
  },

  /**
   * Atualiza saldo de pontos e cashback pós-venda
   */
  async updateLoyalty(clientId: string, pointsDelta: number, cashbackDelta: number): Promise<void> {
    const sb = requireSupabase();
    // Lê saldo atual
    const { data: current, error: readErr } = await sb
      .from('farma_clients')
      .select('loyalty_points, cashback_balance')
      .eq('id', clientId)
      .single();

    if (readErr) throw readErr;

    const newPoints = Math.max(0, Number(current.loyalty_points || 0) + pointsDelta);
    const newCashback = Math.max(0, Number(current.cashback_balance || 0) + cashbackDelta);

    const { error: updateErr } = await sb
      .from('farma_clients')
      .update({
        loyalty_points: newPoints,
        cashback_balance: newCashback,
        last_purchase_date: new Date().toISOString(),
      })
      .eq('id', clientId);

    if (updateErr) throw updateErr;
  },

  /**
   * Soft-delete
   */
  async softDelete(clientId: string): Promise<void> {
    const sb = requireSupabase();
    const { error } = await sb
      .from('farma_clients')
      .update({ active: false })
      .eq('id', clientId);
    if (error) throw error;
  },
};
