/**
 * Repository de Produtos + Lotes (PEPS/FIFO)
 * Fonte da verdade: Supabase (farma_products + farma_batches)
 */

import { requireSupabase } from '../lib/supabaseClient';
import type { Product, BatchItem, ProductClassification } from '../types/pharmacy';

// ---------------------------------------------------------------------------
// Tipos do banco (snake_case) → tipos do app (camelCase)
// ---------------------------------------------------------------------------

interface DbProduct {
  id: string;
  branch_id: string | null;
  code: string | null;
  ean: string;
  name: string;
  active_principle: string | null;
  presentation: string | null;
  manufacturer: string | null;
  category: string;
  ms_registration: string | null;
  unit: string;
  cost_price: number;
  sale_price: number;
  pmc: number;
  stock_min: number;
  stock_max: number;
  abc_curve: 'A' | 'B' | 'C';
  requires_prescription: boolean;
  farmacia_popular: boolean;
  pbm_eligible: boolean;
  ncm: string | null;
  cest: string | null;
  icms_aliquot: number;
  active: boolean;
  batches?: DbBatch[];
}

interface DbBatch {
  id: string;
  product_id: string;
  branch_id: string;
  batch_number: string;
  expiration_date: string;
  quantity: number;
  cost_price: number;
  entry_date: string;
  supplier_id: string | null;
}

function mapBatch(b: DbBatch): BatchItem {
  return {
    id: b.id,
    batchNumber: b.batch_number,
    expirationDate: b.expiration_date,
    quantity: b.quantity,
    costPrice: Number(b.cost_price),
    entryDate: b.entry_date,
    supplierId: b.supplier_id || '',
  };
}

function mapProduct(p: DbProduct): Product {
  return {
    id: p.id,
    branchId: p.branch_id || undefined,
    code: p.code || '',
    ean: p.ean,
    name: p.name,
    activePrinciple: p.active_principle || '',
    presentation: p.presentation || '',
    manufacturer: p.manufacturer || '',
    category: p.category as ProductClassification,
    msRegistration: p.ms_registration || '',
    unit: p.unit,
    costPrice: Number(p.cost_price),
    salePrice: Number(p.sale_price),
    pmc: Number(p.pmc),
    stockMin: p.stock_min,
    stockMax: p.stock_max,
    currentStock: (p.batches || []).reduce((s, b) => s + b.quantity, 0),
    abcCurve: p.abc_curve,
    batches: (p.batches || []).map(mapBatch),
    requiresPrescription: p.requires_prescription,
    farmaciaPopular: p.farmacia_popular,
    pbmEligible: p.pbm_eligible,
    ncm: p.ncm || '',
    cest: p.cest || '',
    icmsAliquot: Number(p.icms_aliquot),
  };
}

function toDbProduct(product: Partial<Product> & { name: string; ean: string; category: string }) {
  return {
    branch_id: product.branchId || null,
    code: product.code || null,
    ean: product.ean,
    name: product.name,
    active_principle: product.activePrinciple || null,
    presentation: product.presentation || null,
    manufacturer: product.manufacturer || null,
    category: product.category,
    ms_registration: product.msRegistration || null,
    unit: product.unit || 'UN',
    cost_price: product.costPrice ?? 0,
    sale_price: product.salePrice ?? 0,
    pmc: product.pmc ?? 0,
    stock_min: product.stockMin ?? 5,
    stock_max: product.stockMax ?? 100,
    abc_curve: product.abcCurve || 'B',
    requires_prescription: product.requiresPrescription ?? false,
    farmacia_popular: product.farmaciaPopular ?? false,
    pbm_eligible: product.pbmEligible ?? false,
    ncm: product.ncm || null,
    cest: product.cest || null,
    icms_aliquot: product.icmsAliquot ?? 18,
    active: true,
  };
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

export const productRepository = {
  /**
   * Lista produtos de uma filial (com lotes embutidos).
   */
  async listByBranch(branchId: string): Promise<Product[]> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_products')
      .select('*, batches:farma_batches(*)')
      .eq('branch_id', branchId)
      .eq('active', true)
      .order('name');

    if (error) throw error;
    return (data as DbProduct[]).map(mapProduct);
  },

  /**
   * Busca por EAN (código de barras) na filial.
   */
  async findByEan(branchId: string, ean: string): Promise<Product | null> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_products')
      .select('*, batches:farma_batches(*)')
      .eq('branch_id', branchId)
      .eq('ean', ean)
      .eq('active', true)
      .maybeSingle();

    if (error) throw error;
    return data ? mapProduct(data as DbProduct) : null;
  },

  /**
   * Busca por ID.
   */
  async getById(productId: string): Promise<Product | null> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_products')
      .select('*, batches:farma_batches(*)')
      .eq('id', productId)
      .maybeSingle();

    if (error) throw error;
    return data ? mapProduct(data as DbProduct) : null;
  },

  /**
   * Cria produto (sem lotes).
   */
  async create(product: Omit<Product, 'id' | 'batches' | 'currentStock'>): Promise<Product> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_products')
      .insert(toDbProduct(product))
      .select('*, batches:farma_batches(*)')
      .single();

    if (error) throw error;
    return mapProduct(data as DbProduct);
  },

  /**
   * Atualiza produto.
   */
  async update(productId: string, patch: Partial<Product>): Promise<Product> {
    const sb = requireSupabase();
    const dbPatch: Record<string, unknown> = {};
    if (patch.name !== undefined) dbPatch.name = patch.name;
    if (patch.ean !== undefined) dbPatch.ean = patch.ean;
    if (patch.code !== undefined) dbPatch.code = patch.code;
    if (patch.activePrinciple !== undefined) dbPatch.active_principle = patch.activePrinciple;
    if (patch.presentation !== undefined) dbPatch.presentation = patch.presentation;
    if (patch.manufacturer !== undefined) dbPatch.manufacturer = patch.manufacturer;
    if (patch.category !== undefined) dbPatch.category = patch.category;
    if (patch.msRegistration !== undefined) dbPatch.ms_registration = patch.msRegistration;
    if (patch.unit !== undefined) dbPatch.unit = patch.unit;
    if (patch.costPrice !== undefined) dbPatch.cost_price = patch.costPrice;
    if (patch.salePrice !== undefined) dbPatch.sale_price = patch.salePrice;
    if (patch.pmc !== undefined) dbPatch.pmc = patch.pmc;
    if (patch.stockMin !== undefined) dbPatch.stock_min = patch.stockMin;
    if (patch.stockMax !== undefined) dbPatch.stock_max = patch.stockMax;
    if (patch.abcCurve !== undefined) dbPatch.abc_curve = patch.abcCurve;
    if (patch.requiresPrescription !== undefined) dbPatch.requires_prescription = patch.requiresPrescription;
    if (patch.farmaciaPopular !== undefined) dbPatch.farmacia_popular = patch.farmaciaPopular;
    if (patch.pbmEligible !== undefined) dbPatch.pbm_eligible = patch.pbmEligible;
    if (patch.ncm !== undefined) dbPatch.ncm = patch.ncm;
    if (patch.cest !== undefined) dbPatch.cest = patch.cest;
    if (patch.icmsAliquot !== undefined) dbPatch.icms_aliquot = patch.icmsAliquot;

    const { data, error } = await sb
      .from('farma_products')
      .update(dbPatch)
      .eq('id', productId)
      .select('*, batches:farma_batches(*)')
      .single();

    if (error) throw error;
    return mapProduct(data as DbProduct);
  },

  /**
   * Soft-delete (active = false).
   */
  async softDelete(productId: string): Promise<void> {
    const sb = requireSupabase();
    const { error } = await sb
      .from('farma_products')
      .update({ active: false })
      .eq('id', productId);
    if (error) throw error;
  },

  async delete(productId: string): Promise<void> {
    return this.softDelete(productId);
  },
};

// ---------------------------------------------------------------------------
// Batches (PEPS/FIFO)
// ---------------------------------------------------------------------------

export const batchRepository = {
  /**
   * Lista lotes de um produto na filial, ordenados por validade (PEPS).
   */
  async listByProduct(productId: string, branchId: string): Promise<BatchItem[]> {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('farma_batches')
      .select('*')
      .eq('product_id', productId)
      .eq('branch_id', branchId)
      .gt('quantity', 0)
      .order('expiration_date', { ascending: true });

    if (error) throw error;
    return (data as DbBatch[]).map(mapBatch);
  },

  /**
   * Cria ou incrementa lote (upsert por product+branch+batch_number).
   */
  async upsert(params: {
    productId: string;
    branchId: string;
    batchNumber: string;
    expirationDate: string;
    quantity: number;
    costPrice: number;
    entryDate?: string;
    supplierId?: string;
  }): Promise<BatchItem> {
    const sb = requireSupabase();

    // Tenta encontrar lote existente
    const { data: existing } = await sb
      .from('farma_batches')
      .select('*')
      .eq('product_id', params.productId)
      .eq('branch_id', params.branchId)
      .eq('batch_number', params.batchNumber)
      .maybeSingle();

    if (existing) {
      const newQty = (existing as DbBatch).quantity + params.quantity;
      const { data, error } = await sb
        .from('farma_batches')
        .update({ quantity: newQty, cost_price: params.costPrice })
        .eq('id', (existing as DbBatch).id)
        .select()
        .single();
      if (error) throw error;
      return mapBatch(data as DbBatch);
    }

    const { data, error } = await sb
      .from('farma_batches')
      .insert({
        product_id: params.productId,
        branch_id: params.branchId,
        batch_number: params.batchNumber,
        expiration_date: params.expirationDate,
        quantity: params.quantity,
        cost_price: params.costPrice,
        entry_date: params.entryDate || new Date().toISOString().slice(0, 10),
        supplier_id: params.supplierId || null,
      })
      .select()
      .single();

    if (error) throw error;
    return mapBatch(data as DbBatch);
  },

  /**
   * Baixa de estoque PEPS: consome do lote com validade mais próxima.
   * Retorna os lotes afetados (batchNumber + qty consumida).
   */
  async consumePeps(
    productId: string,
    branchId: string,
    quantityNeeded: number
  ): Promise<{ batchNumber: string; quantity: number }[]> {
    const sb = requireSupabase();
    const lots = await this.listByProduct(productId, branchId);

    let remaining = quantityNeeded;
    const consumed: { batchNumber: string; quantity: number }[] = [];

    for (const lot of lots) {
      if (remaining <= 0) break;
      const take = Math.min(lot.quantity, remaining);

      const { error } = await sb
        .from('farma_batches')
        .update({ quantity: lot.quantity - take })
        .eq('id', lot.id);

      if (error) throw error;

      consumed.push({ batchNumber: lot.batchNumber, quantity: take });
      remaining -= take;
    }

    if (remaining > 0) {
      throw new Error(
        `Estoque insuficiente. Faltam ${remaining} unidade(s) do produto ${productId}.`
      );
    }

    return consumed;
  },

  /**
   * Estoque consolidado (view v_stock_summary).
   */
  async stockSummary(branchId: string) {
    const sb = requireSupabase();
    const { data, error } = await sb
      .from('v_stock_summary')
      .select('*')
      .eq('branch_id', branchId);

    if (error) throw error;
    return data;
  },
};
