/**
 * Handler do Servidor para PostgreSQL / Supabase
 * Conexão direta com host: db.evcbrtpqhbiiliiklhbe.supabase.co:5432
 */

import pg from 'pg';
import { SUPABASE_SQL_SCHEMA } from '../services/supabaseSchema.ts';

const { Pool } = pg;

interface SupabaseCredentials {
  host?: string;
  port?: number;
  user?: string;
  database?: string;
  password?: string;
}

function getPool(creds: SupabaseCredentials): pg.Pool {
  const host = creds.host || process.env.SUPABASE_HOST || 'db.evcbrtpqhbiiliiklhbe.supabase.co';
  const port = Number(creds.port || process.env.SUPABASE_PORT || 5432);
  const user = creds.user || process.env.SUPABASE_USER || 'postgres';
  const database = creds.database || process.env.SUPABASE_DATABASE || 'postgres';
  const password = creds.password || process.env.SUPABASE_PASSWORD || '';

  return new Pool({
    host,
    port,
    user,
    database,
    password,
    ssl: {
      rejectUnauthorized: false
    },
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 10000
  });
}

export async function handleTestConnection(creds: SupabaseCredentials) {
  const startTime = Date.now();
  const pool = getPool(creds);
  try {
    const res = await pool.query('SELECT NOW() as current_time, current_database() as db_name, version() as pg_version');
    const latency = Date.now() - startTime;
    return {
      success: true,
      message: `Conexão com PostgreSQL no Supabase bem-sucedida! Banco: ${res.rows[0].db_name}`,
      latencyMs: latency,
      serverTime: res.rows[0].current_time,
      version: res.rows[0].pg_version
    };
  } finally {
    await pool.end();
  }
}

export async function handleInitTables(creds: SupabaseCredentials) {
  const pool = getPool(creds);
  try {
    await pool.query(SUPABASE_SQL_SCHEMA);

    // Conferir tabelas existentes
    const checkRes = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name LIKE 'farma_%'
      ORDER BY table_name;
    `);

    const tables = checkRes.rows.map(r => r.table_name);
    return {
      success: true,
      message: `${tables.length} tabelas do ecossistema farmacêutico inicializadas com sucesso no Supabase!`,
      tablesCreated: tables
    };
  } finally {
    await pool.end();
  }
}

export async function handleSyncAll(creds: SupabaseCredentials, data: Record<string, any>) {
  const pool = getPool(creds);
  const client = await pool.connect();
  const stats: Record<string, number> = {};

  try {
    await client.query('BEGIN');

    // Garantir que as tabelas existem antes de gravar
    await client.query(SUPABASE_SQL_SCHEMA);

    // 1. Filiais (branches)
    if (Array.isArray(data.branches)) {
      for (const b of data.branches) {
        await client.query(`
          INSERT INTO farma_branches (id, code, name, cnpj, address, city, state, phone, pharmacist_responsible, crf, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
          ON CONFLICT (id) DO UPDATE SET
            code = EXCLUDED.code,
            name = EXCLUDED.name,
            cnpj = EXCLUDED.cnpj,
            address = EXCLUDED.address,
            city = EXCLUDED.city,
            state = EXCLUDED.state,
            phone = EXCLUDED.phone,
            pharmacist_responsible = EXCLUDED.pharmacist_responsible,
            crf = EXCLUDED.crf,
            updated_at = NOW();
        `, [b.id, b.code, b.name, b.cnpj, b.address, b.city, b.state, b.phone, b.pharmacistResponsible, b.crf]);
      }
      stats.branches = data.branches.length;
    }

    // 2. Usuários (users)
    if (Array.isArray(data.users)) {
      for (const u of data.users) {
        await client.query(`
          INSERT INTO farma_users (id, name, username, password, email, role, branch_ids, active, two_factor_enabled, last_login, crf, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            username = EXCLUDED.username,
            password = EXCLUDED.password,
            email = EXCLUDED.email,
            role = EXCLUDED.role,
            branch_ids = EXCLUDED.branch_ids,
            active = EXCLUDED.active,
            two_factor_enabled = EXCLUDED.two_factor_enabled,
            last_login = EXCLUDED.last_login,
            crf = EXCLUDED.crf,
            updated_at = NOW();
        `, [u.id, u.name, u.username, u.password || '1234', u.email, u.role, JSON.stringify(u.branchIds || []), u.active !== false, !!u.twoFactorEnabled, u.lastLogin || null, u.crf || null]);
      }
      stats.users = data.users.length;
    }

    // 3. Produtos (products)
    if (Array.isArray(data.products)) {
      for (const p of data.products) {
        await client.query(`
          INSERT INTO farma_products (
            id, code, ean, name, active_principle, presentation, manufacturer, 
            category, ms_registration, unit, cost_price, sale_price, pmc, 
            stock_min, stock_max, current_stock, abc_curve, batches, 
            requires_prescription, farmacia_popular, pbm_eligible, ncm, cest, icms_aliquot, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, NOW())
          ON CONFLICT (id) DO UPDATE SET
            code = EXCLUDED.code,
            ean = EXCLUDED.ean,
            name = EXCLUDED.name,
            active_principle = EXCLUDED.active_principle,
            presentation = EXCLUDED.presentation,
            manufacturer = EXCLUDED.manufacturer,
            category = EXCLUDED.category,
            ms_registration = EXCLUDED.ms_registration,
            unit = EXCLUDED.unit,
            cost_price = EXCLUDED.cost_price,
            sale_price = EXCLUDED.sale_price,
            pmc = EXCLUDED.pmc,
            stock_min = EXCLUDED.stock_min,
            stock_max = EXCLUDED.stock_max,
            current_stock = EXCLUDED.current_stock,
            abc_curve = EXCLUDED.abc_curve,
            batches = EXCLUDED.batches,
            requires_prescription = EXCLUDED.requires_prescription,
            farmacia_popular = EXCLUDED.farmacia_popular,
            pbm_eligible = EXCLUDED.pbm_eligible,
            ncm = EXCLUDED.ncm,
            cest = EXCLUDED.cest,
            icms_aliquot = EXCLUDED.icms_aliquot,
            updated_at = NOW();
        `, [
          p.id, p.code, p.ean, p.name, p.activePrinciple, p.presentation, p.manufacturer,
          p.category, p.msRegistration, p.unit, p.costPrice, p.salePrice, p.pmc,
          p.stockMin, p.stockMax, p.currentStock, p.abcCurve, JSON.stringify(p.batches || []),
          !!p.requiresPrescription, !!p.farmaciaPopular, !!p.pbmEligible, p.ncm, p.cest, p.icmsAliquot
        ]);

        // Sincronizar lotes na tabela individual farma_batches (PEPS / FIFO)
        if (Array.isArray(p.batches)) {
          for (const b of p.batches) {
            const batchId = b.id || `${p.id}_${b.batchNumber}`;
            const entryDate = b.entryDate || new Date().toISOString().substring(0, 10);
            await client.query(`
              INSERT INTO farma_batches (
                id, product_id, branch_id, batch_number, expiration_date, quantity, cost_price, entry_date, supplier_id, updated_at
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
              ON CONFLICT (id) DO UPDATE SET
                quantity = EXCLUDED.quantity,
                cost_price = EXCLUDED.cost_price,
                expiration_date = EXCLUDED.expiration_date,
                updated_at = NOW();
            `, [
              batchId, p.id, p.branchId || null, b.batchNumber, b.expirationDate,
              Number(b.quantity || 0), Number(b.costPrice || 0), entryDate, b.supplierId || null
            ]);
          }
        }
      }
      stats.products = data.products.length;
    }

    // 4. Clientes (clients)
    if (Array.isArray(data.clients)) {
      for (const c of data.clients) {
        await client.query(`
          INSERT INTO farma_clients (
            id, name, cpf, phone, email, birth_date, address, 
            loyalty_points, cashback_balance, credit_limit, convenio, 
            chronic_conditions, continuous_medications, last_purchase_date, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            cpf = EXCLUDED.cpf,
            phone = EXCLUDED.phone,
            email = EXCLUDED.email,
            birth_date = EXCLUDED.birth_date,
            address = EXCLUDED.address,
            loyalty_points = EXCLUDED.loyalty_points,
            cashback_balance = EXCLUDED.cashback_balance,
            credit_limit = EXCLUDED.credit_limit,
            convenio = EXCLUDED.convenio,
            chronic_conditions = EXCLUDED.chronic_conditions,
            continuous_medications = EXCLUDED.continuous_medications,
            last_purchase_date = EXCLUDED.last_purchase_date,
            updated_at = NOW();
        `, [
          c.id, c.name, c.cpf, c.phone, c.email, c.birthDate, c.address,
          c.loyaltyPoints, c.cashbackBalance, c.creditLimit, c.convenio || null,
          JSON.stringify(c.chronicConditions || []), JSON.stringify(c.continuousMedications || []),
          c.lastPurchaseDate || null
        ]);
      }
      stats.clients = data.clients.length;
    }

    // 5. Prescritores / Médicos
    if (Array.isArray(data.prescribers)) {
      for (const p of data.prescribers) {
        await client.query(`
          INSERT INTO farma_prescribers (id, name, crm, crm_state, specialty, phone, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, NOW())
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            crm = EXCLUDED.crm,
            crm_state = EXCLUDED.crm_state,
            specialty = EXCLUDED.specialty,
            phone = EXCLUDED.phone,
            updated_at = NOW();
        `, [p.id, p.name, p.crm, p.crmState, p.specialty, p.phone || null]);
      }
      stats.prescribers = data.prescribers.length;
    }

    // 6. Fornecedores
    if (Array.isArray(data.suppliers)) {
      for (const s of data.suppliers) {
        await client.query(`
          INSERT INTO farma_suppliers (id, name, cnpj, trade_name, contact_name, phone, email, payment_terms, lead_time_days, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            cnpj = EXCLUDED.cnpj,
            trade_name = EXCLUDED.trade_name,
            contact_name = EXCLUDED.contact_name,
            phone = EXCLUDED.phone,
            email = EXCLUDED.email,
            payment_terms = EXCLUDED.payment_terms,
            lead_time_days = EXCLUDED.lead_time_days,
            updated_at = NOW();
        `, [s.id, s.name, s.cnpj, s.tradeName, s.contactName, s.phone, s.email, s.paymentTerms, s.leadTimeDays]);
      }
      stats.suppliers = data.suppliers.length;
    }

    // 7. PBMs
    if (Array.isArray(data.pbms)) {
      for (const p of data.pbms) {
        await client.query(`
          INSERT INTO farma_pbms (id, name, operator_code, discount_percentage, active, updated_at)
          VALUES ($1, $2, $3, $4, $5, NOW())
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            operator_code = EXCLUDED.operator_code,
            discount_percentage = EXCLUDED.discount_percentage,
            active = EXCLUDED.active,
            updated_at = NOW();
        `, [p.id, p.name, p.operatorCode, p.discountPercentage, p.active !== false]);
      }
      stats.pbms = data.pbms.length;
    }

    // 8. Vendas (sales)
    if (Array.isArray(data.sales)) {
      for (const s of data.sales) {
        await client.query(`
          INSERT INTO farma_sales (
            id, code, timestamp, branch_id, operator_id, operator_name,
            client_id, client_name, client_cpf, items, subtotal, discount_total,
            total, payment_method, payment_details, nfce_number, nfce_access_key,
            nfce_qrcode_url, status, cancellation_reason, cancelled_by, controlled_data, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, NOW())
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            cancellation_reason = EXCLUDED.cancellation_reason,
            cancelled_by = EXCLUDED.cancelled_by,
            updated_at = NOW();
        `, [
          s.id, s.code, s.timestamp, s.branchId, s.operatorId, s.operatorName,
          s.clientId || null, s.clientName || null, s.clientCpf || null,
          JSON.stringify(s.items || []), s.subtotal, s.discountTotal,
          s.total, s.paymentMethod, JSON.stringify(s.paymentDetails || {}),
          s.nfceNumber || null, s.nfceAccessKey || null, s.nfceQrCodeUrl || null,
          s.status, s.cancellationReason || null, s.cancelledBy || null,
          JSON.stringify(s.controlledData || null)
        ]);
      }
      stats.sales = data.sales.length;
    }

    // 9. Sessões de Caixa
    if (Array.isArray(data.cashierSessions)) {
      for (const cs of data.cashierSessions) {
        await client.query(`
          INSERT INTO farma_cashier_sessions (
            id, branch_id, terminal_number, operator_id, operator_name, opened_at, closed_at,
            initial_cash, cash_sales, pix_sales, card_sales, convenio_sales, bleed_amount, supply_amount,
            final_counted_cash, discrepancy, status, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NOW())
          ON CONFLICT (id) DO UPDATE SET
            closed_at = EXCLUDED.closed_at,
            cash_sales = EXCLUDED.cash_sales,
            pix_sales = EXCLUDED.pix_sales,
            card_sales = EXCLUDED.card_sales,
            convenio_sales = EXCLUDED.convenio_sales,
            bleed_amount = EXCLUDED.bleed_amount,
            supply_amount = EXCLUDED.supply_amount,
            final_counted_cash = EXCLUDED.final_counted_cash,
            discrepancy = EXCLUDED.discrepancy,
            status = EXCLUDED.status,
            updated_at = NOW();
        `, [
          cs.id, cs.branchId, cs.terminalNumber, cs.operatorId, cs.operatorName, cs.openedAt, cs.closedAt || null,
          cs.initialCash, cs.cashSales, cs.pixSales, cs.cardSales, cs.convenioSales, cs.bleedAmount, cs.supplyAmount,
          cs.finalCountedCash || null, cs.discrepancy || null, cs.status
        ]);
      }
      stats.cashierSessions = data.cashierSessions.length;
    }

    // 10. SNGPC Transmissões
    if (Array.isArray(data.sngpcTransmissions)) {
      for (const s of data.sngpcTransmissions) {
        await client.query(`
          INSERT INTO farma_sngpc (
            id, branch_id, period_start, period_end, generation_date, total_entries, total_outputs,
            xml_hash, status, anvisa_receipt, days_remaining_to_deadline, pharmacist_responsible, crf, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            anvisa_receipt = EXCLUDED.anvisa_receipt,
            days_remaining_to_deadline = EXCLUDED.days_remaining_to_deadline,
            updated_at = NOW();
        `, [
          s.id, s.branchId || 'filial_1', s.periodStart, s.periodEnd, s.generationDate, s.totalEntries, s.totalOutputs,
          s.xmlHash, s.status, s.anvisaReceipt || null, s.daysRemainingToDeadline, s.pharmacistResponsible, s.crf
        ]);
      }
      stats.sngpc = data.sngpcTransmissions.length;
    }

    // 11. Entradas Financeiras
    if (Array.isArray(data.financialEntries)) {
      for (const f of data.financialEntries) {
        await client.query(`
          INSERT INTO farma_financial_entries (
            id, branch_id, type, description, category, entity_name, amount, due_date, payment_date, status, document_number, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
          ON CONFLICT (id) DO UPDATE SET
            amount = EXCLUDED.amount,
            due_date = EXCLUDED.due_date,
            payment_date = EXCLUDED.payment_date,
            status = EXCLUDED.status,
            updated_at = NOW();
        `, [
          f.id, f.branchId, f.type, f.description, f.category, f.entityName, f.amount,
          f.dueDate, f.paymentDate || null, f.status, f.documentNumber || null
        ]);
      }
      stats.financial = data.financialEntries.length;
    }

    // 12. Serviços Farmacêuticos (RDC 44)
    if (Array.isArray(data.clinicalServices)) {
      for (const cs of data.clinicalServices) {
        await client.query(`
          INSERT INTO farma_clinical_services (
            id, branch_id, service_type, date, patient_name, patient_cpf, patient_phone,
            pharmacist_name, pharmacist_crf, values, supplies_consumed, declaration_number, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
          ON CONFLICT (id) DO UPDATE SET
            values = EXCLUDED.values,
            supplies_consumed = EXCLUDED.supplies_consumed,
            updated_at = NOW();
        `, [
          cs.id, cs.branchId, cs.serviceType, cs.date, cs.patientName, cs.patientCpf, cs.patientPhone,
          cs.pharmacistName, cs.pharmacistCrf, JSON.stringify(cs.values || {}),
          JSON.stringify(cs.suppliesConsumed || []), cs.declarationNumber
        ]);
      }
      stats.clinical = data.clinicalServices.length;
    }

    // 13. Trilha de Auditoria
    if (Array.isArray(data.auditLogs)) {
      for (const a of data.auditLogs) {
        await client.query(`
          INSERT INTO farma_audit_logs (id, timestamp, user_id, user_name, user_role, branch_id, action, module, details, severity)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          ON CONFLICT (id) DO NOTHING;
        `, [a.id, a.timestamp, a.userId, a.userName, a.userRole, a.branchId, a.action, a.module, a.details, a.severity]);
      }
      stats.auditLogs = data.auditLogs.length;
    }

    // 14. Transferências entre Filiais
    if (Array.isArray(data.transfers)) {
      for (const t of data.transfers) {
        await client.query(`
          INSERT INTO farma_transfers (
            id, origin_branch_id, destination_branch_id, product_id, product_name,
            batch_number, quantity, requested_by, request_date, status, approved_by, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            approved_by = EXCLUDED.approved_by,
            updated_at = NOW();
        `, [
          t.id, t.originBranchId, t.destinationBranchId, t.productId, t.productName,
          t.batchNumber || null, t.quantity, t.requestedBy, t.requestDate, t.status, t.approvedBy || null
        ]);
      }
      stats.transfers = data.transfers.length;
    }

    // 15. Pedidos de Compra
    if (Array.isArray(data.purchaseOrders)) {
      for (const po of data.purchaseOrders) {
        await client.query(`
          INSERT INTO farma_purchase_orders (
            id, order_number, date, supplier_id, supplier_name, branch_id,
            items, total_amount, status, created_by, approved_by, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            approved_by = EXCLUDED.approved_by,
            updated_at = NOW();
        `, [
          po.id, po.orderNumber, po.date, po.supplierId, po.supplierName, po.branchId,
          JSON.stringify(po.items || []), po.totalAmount, po.status, po.createdBy, po.approvedBy || null
        ]);
      }
      stats.purchaseOrders = data.purchaseOrders.length;
    }

    // 16. Configurações gerais
    if (data.settings) {
      await client.query(`
        INSERT INTO farma_settings (id, data, updated_at)
        VALUES ('primary', $1, NOW())
        ON CONFLICT (id) DO UPDATE SET
          data = EXCLUDED.data,
          updated_at = NOW();
      `, [JSON.stringify(data.settings)]);
      stats.settings = 1;
    }

    await client.query('COMMIT');

    return {
      success: true,
      message: 'Sincronização completa de todos os módulos farmacêuticos gravada no Supabase!',
      stats
    };
  } catch (err: any) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

export async function handleFetchAll(creds: SupabaseCredentials) {
  const pool = getPool(creds);
  try {
    const branches = await pool.query('SELECT * FROM farma_branches ORDER BY name ASC');
    const users = await pool.query('SELECT * FROM farma_users ORDER BY name ASC');
    const products = await pool.query('SELECT * FROM farma_products ORDER BY name ASC');
    const clients = await pool.query('SELECT * FROM farma_clients ORDER BY name ASC');
    const prescribers = await pool.query('SELECT * FROM farma_prescribers ORDER BY name ASC');
    const suppliers = await pool.query('SELECT * FROM farma_suppliers ORDER BY name ASC');
    const pbms = await pool.query('SELECT * FROM farma_pbms ORDER BY name ASC');
    const sales = await pool.query('SELECT * FROM farma_sales ORDER BY timestamp DESC LIMIT 200');
    const cashierSessions = await pool.query('SELECT * FROM farma_cashier_sessions ORDER BY opened_at DESC LIMIT 50');
    const sngpc = await pool.query('SELECT * FROM farma_sngpc ORDER BY period_end DESC');
    const financial = await pool.query('SELECT * FROM farma_financial_entries ORDER BY due_date DESC');
    const clinical = await pool.query('SELECT * FROM farma_clinical_services ORDER BY date DESC');
    const transfers = await pool.query('SELECT * FROM farma_transfers ORDER BY request_date DESC');
    const purchaseOrders = await pool.query('SELECT * FROM farma_purchase_orders ORDER BY date DESC');
    const auditLogs = await pool.query('SELECT * FROM farma_audit_logs ORDER BY timestamp DESC LIMIT 300');
    const settings = await pool.query('SELECT data FROM farma_settings WHERE id = $1', ['primary']);

    return {
      success: true,
      data: {
        branches: branches.rows.map(r => ({
          id: r.id,
          code: r.code,
          name: r.name,
          cnpj: r.cnpj,
          address: r.address,
          city: r.city,
          state: r.state,
          phone: r.phone,
          pharmacistResponsible: r.pharmacist_responsible,
          crf: r.crf
        })),
        users: users.rows.map(r => ({
          id: r.id,
          name: r.name,
          username: r.username,
          password: r.password,
          email: r.email,
          role: r.role,
          branchIds: r.branch_ids || [],
          active: r.active,
          twoFactorEnabled: r.two_factor_enabled,
          lastLogin: r.last_login,
          crf: r.crf
        })),
        products: products.rows.map(r => ({
          id: r.id,
          code: r.code,
          ean: r.ean,
          name: r.name,
          activePrinciple: r.active_principle,
          presentation: r.presentation,
          manufacturer: r.manufacturer,
          category: r.category,
          msRegistration: r.ms_registration,
          unit: r.unit,
          costPrice: Number(r.cost_price),
          salePrice: Number(r.sale_price),
          pmc: Number(r.pmc),
          stockMin: r.stock_min,
          stockMax: r.stock_max,
          currentStock: r.current_stock,
          abcCurve: r.abc_curve,
          batches: r.batches || [],
          requiresPrescription: r.requires_prescription,
          farmaciaPopular: r.farmacia_popular,
          pbmEligible: r.pbm_eligible,
          ncm: r.ncm,
          cest: r.cest,
          icmsAliquot: Number(r.icms_aliquot)
        })),
        clients: clients.rows.map(r => ({
          id: r.id,
          name: r.name,
          cpf: r.cpf,
          phone: r.phone,
          email: r.email,
          birthDate: r.birth_date,
          address: r.address,
          loyaltyPoints: Number(r.loyalty_points),
          cashbackBalance: Number(r.cashback_balance),
          creditLimit: Number(r.credit_limit),
          convenio: r.convenio,
          chronicConditions: r.chronic_conditions || [],
          continuousMedications: r.continuous_medications || [],
          lastPurchaseDate: r.last_purchase_date
        })),
        prescribers: prescribers.rows.map(r => ({
          id: r.id,
          name: r.name,
          crm: r.crm,
          crmState: r.crm_state,
          specialty: r.specialty,
          phone: r.phone
        })),
        suppliers: suppliers.rows.map(r => ({
          id: r.id,
          name: r.name,
          cnpj: r.cnpj,
          tradeName: r.trade_name,
          contactName: r.contact_name,
          phone: r.phone,
          email: r.email,
          paymentTerms: r.payment_terms,
          leadTimeDays: r.lead_time_days
        })),
        pbms: pbms.rows.map(r => ({
          id: r.id,
          name: r.name,
          operatorCode: r.operator_code,
          discountPercentage: Number(r.discount_percentage),
          active: r.active
        })),
        sales: sales.rows.map(r => ({
          id: r.id,
          code: r.code,
          timestamp: r.timestamp,
          branchId: r.branch_id,
          operatorId: r.operator_id,
          operatorName: r.operator_name,
          clientId: r.client_id,
          clientName: r.client_name,
          clientCpf: r.client_cpf,
          items: r.items || [],
          subtotal: Number(r.subtotal),
          discountTotal: Number(r.discount_total),
          total: Number(r.total),
          paymentMethod: r.payment_method,
          paymentDetails: r.payment_details,
          nfceNumber: r.nfce_number,
          nfceAccessKey: r.nfce_access_key,
          nfceQrCodeUrl: r.nfce_qrcode_url,
          status: r.status,
          cancellationReason: r.cancellation_reason,
          cancelledBy: r.cancelled_by,
          controlledData: r.controlled_data
        })),
        cashierSessions: cashierSessions.rows.map(r => ({
          id: r.id,
          branchId: r.branch_id,
          terminalNumber: r.terminal_number,
          operatorId: r.operator_id,
          operatorName: r.operator_name,
          openedAt: r.opened_at,
          closedAt: r.closed_at,
          initialCash: Number(r.initial_cash),
          cashSales: Number(r.cash_sales),
          pixSales: Number(r.pix_sales),
          cardSales: Number(r.card_sales),
          convenioSales: Number(r.convenio_sales),
          bleedAmount: Number(r.bleed_amount),
          supplyAmount: Number(r.supply_amount),
          finalCountedCash: r.final_counted_cash ? Number(r.final_counted_cash) : undefined,
          discrepancy: r.discrepancy ? Number(r.discrepancy) : undefined,
          status: r.status
        })),
        sngpcTransmissions: sngpc.rows.map(r => ({
          id: r.id,
          branchId: r.branch_id,
          periodStart: r.period_start,
          periodEnd: r.period_end,
          generationDate: r.generation_date,
          totalEntries: r.total_entries,
          totalOutputs: r.total_outputs,
          xmlHash: r.xml_hash,
          status: r.status,
          anvisaReceipt: r.anvisa_receipt,
          daysRemainingToDeadline: r.days_remaining_to_deadline,
          pharmacistResponsible: r.pharmacist_responsible,
          crf: r.crf
        })),
        financialEntries: financial.rows.map(r => ({
          id: r.id,
          branchId: r.branch_id,
          type: r.type,
          description: r.description,
          category: r.category,
          entityName: r.entity_name,
          amount: Number(r.amount),
          dueDate: r.due_date,
          paymentDate: r.payment_date,
          status: r.status,
          documentNumber: r.document_number
        })),
        clinicalServices: clinical.rows.map(r => ({
          id: r.id,
          branchId: r.branch_id,
          serviceType: r.service_type,
          date: r.date,
          patientName: r.patient_name,
          patientCpf: r.patient_cpf,
          patientPhone: r.patient_phone,
          pharmacistName: r.pharmacist_name,
          pharmacistCrf: r.pharmacist_crf,
          values: r.values || {},
          suppliesConsumed: r.supplies_consumed || [],
          declarationNumber: r.declaration_number
        })),
        auditLogs: auditLogs.rows.map(r => ({
          id: r.id,
          timestamp: r.timestamp,
          userId: r.user_id,
          userName: r.user_name,
          userRole: r.user_role,
          branchId: r.branch_id,
          action: r.action,
          module: r.module,
          details: r.details,
          severity: r.severity
        })),
        transfers: transfers.rows.map(r => ({
          id: r.id,
          originBranchId: r.origin_branch_id,
          destinationBranchId: r.destination_branch_id,
          productId: r.product_id,
          productName: r.product_name,
          batchNumber: r.batch_number,
          quantity: Number(r.quantity),
          requestedBy: r.requested_by,
          requestDate: r.request_date,
          status: r.status,
          approvedBy: r.approved_by
        })),
        purchaseOrders: purchaseOrders.rows.map(r => ({
          id: r.id,
          orderNumber: r.order_number,
          date: r.date,
          supplierId: r.supplier_id,
          supplierName: r.supplier_name,
          branchId: r.branch_id,
          items: r.items || [],
          totalAmount: Number(r.total_amount),
          status: r.status,
          createdBy: r.created_by,
          approvedBy: r.approved_by
        })),
        settings: settings.rows[0]?.data
      }
    };
  } finally {
    await pool.end();
  }
}
