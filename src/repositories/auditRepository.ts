/**
 * Repository de Trilha de Auditoria Forense
 * Fonte da verdade: Supabase (farma_audit_logs)
 * Criptografia SHA-256 e encadeamento hash imutável
 */

import { requireSupabase, isSupabaseEnabled } from '../lib/supabaseClient';
import type { AuditLog, AuditSeverity } from '../types/pharmacy';

interface DbAuditLog {
  id: string;
  timestamp: string;
  user_id: string;
  user_name: string;
  user_role: string;
  branch_id: string;
  action: string;
  module: string;
  details: string;
  severity: AuditSeverity;
  prev_hash: string | null;
  hash: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at?: string;
}

function mapLog(db: DbAuditLog): AuditLog {
  return {
    id: db.id,
    timestamp: db.timestamp,
    userId: db.user_id,
    userName: db.user_name,
    userRole: db.user_role as any,
    branchId: db.branch_id,
    action: db.action,
    module: db.module as any,
    details: db.details,
    severity: db.severity,
    prevHash: db.prev_hash || undefined,
    hash: db.hash,
    ipAddress: db.ip_address || undefined,
    userAgent: db.user_agent || undefined,
  };
}

function toDbLog(log: Omit<AuditLog, 'id'> & { id?: string }): Record<string, unknown> {
  return {
    id: log.id && log.id.length === 36 ? log.id : undefined,
    timestamp: log.timestamp || new Date().toISOString(),
    user_id: log.userId,
    user_name: log.userName,
    user_role: log.userRole,
    branch_id: log.branchId,
    action: log.action,
    module: log.module,
    details: log.details,
    severity: log.severity || 'low',
    prev_hash: log.prevHash || null,
    hash: log.hash || '0000000000000000000000000000000000000000000000000000000000000000',
    ip_address: log.ipAddress || null,
    user_agent: log.userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : null),
  };
}

export const auditRepository = {
  /**
   * Registra evento de auditoria no Supabase
   */
  async recordLog(log: Omit<AuditLog, 'id'>): Promise<AuditLog | null> {
    if (!isSupabaseEnabled()) return null;
    try {
      const sb = requireSupabase();
      const payload = toDbLog(log);
      const { data, error } = await sb
        .from('farma_audit_logs')
        .insert(payload)
        .select()
        .single();

      if (error) {
        console.warn('[auditRepository] Falha ao registrar log no Supabase:', error.message);
        return null;
      }
      return mapLog(data as DbAuditLog);
    } catch (e: any) {
      console.warn('[auditRepository] Erro:', e?.message);
      return null;
    }
  },

  /**
   * Lista logs de auditoria
   */
  async listLogs(branchId?: string, limit: number = 200): Promise<AuditLog[]> {
    const sb = requireSupabase();
    let query = sb
      .from('farma_audit_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (branchId) {
      query = query.eq('branch_id', branchId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data as DbAuditLog[]).map(mapLog);
  },

  /**
   * Obtém o último hash para o encadeamento blockchain-like
   */
  async getLastHash(branchId?: string): Promise<string> {
    try {
      const sb = requireSupabase();
      let query = sb
        .from('farma_audit_logs')
        .select('hash')
        .order('timestamp', { ascending: false })
        .limit(1);

      if (branchId) {
        query = query.eq('branch_id', branchId);
      }

      const { data, error } = await query.maybeSingle();
      if (error || !data) return '0000000000000000000000000000000000000000000000000000000000000000';
      return data.hash;
    } catch {
      return '0000000000000000000000000000000000000000000000000000000000000000';
    }
  },

  async log(log: Omit<AuditLog, 'id'>): Promise<AuditLog | null> {
    return this.recordLog(log);
  }
};

