/**
 * Serviço de Integração Supabase PostgreSQL
 * Host: db.evcbrtpqhbiiliiklhbe.supabase.co
 */

import { 
  SUPABASE_DEFAULT_HOST, 
  SUPABASE_DEFAULT_PORT, 
  SUPABASE_DEFAULT_USER, 
  SUPABASE_DEFAULT_DATABASE,
  SUPABASE_DEFAULT_PROJECT_REF,
  SUPABASE_SQL_SCHEMA 
} from './supabaseSchema';
import { testSupabaseConnection } from '../lib/supabaseClient';

export interface SupabaseConfig {
  host: string;
  port: number;
  user: string;
  database: string;
  password?: string;
  url?: string;
  anonKey?: string;
  projectRef: string;
  autoSync: boolean;
  lastSyncAt?: string;
}

const STORAGE_KEY_CONFIG = 'ubjfarma_supabase_config_v1';

export const SupabaseService = {
  getDefaultConfig(): SupabaseConfig {
    return {
      host: SUPABASE_DEFAULT_HOST,
      port: SUPABASE_DEFAULT_PORT,
      user: SUPABASE_DEFAULT_USER,
      database: SUPABASE_DEFAULT_DATABASE,
      password: '',
      url: `https://${SUPABASE_DEFAULT_PROJECT_REF}.supabase.co`,
      anonKey: '',
      projectRef: SUPABASE_DEFAULT_PROJECT_REF,
      autoSync: true,
      lastSyncAt: undefined
    };
  },

  getConfig(): SupabaseConfig {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
      const storedUrl = localStorage.getItem('farmacore_supabase_url');
      const storedAnonKey = localStorage.getItem('farmacore_supabase_anon_key');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...this.getDefaultConfig(),
          ...parsed,
          url: parsed.url || storedUrl || `https://${SUPABASE_DEFAULT_PROJECT_REF}.supabase.co`,
          anonKey: parsed.anonKey || storedAnonKey || ''
        };
      }
    } catch (e) {
      console.warn('Erro ao ler configuração do Supabase:', e);
    }
    return this.getDefaultConfig();
  },

  saveConfig(config: Partial<SupabaseConfig>): SupabaseConfig {
    const current = this.getConfig();
    const updated = { ...current, ...config };
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(updated));
      if (updated.url) {
        localStorage.setItem('farmacore_supabase_url', updated.url);
      }
      if (updated.anonKey !== undefined) {
        localStorage.setItem('farmacore_supabase_anon_key', updated.anonKey);
      }
    } catch (e) {
      console.warn('Erro ao salvar configuração do Supabase:', e);
    }
    return updated;
  },

  getConnectionUrl(config?: SupabaseConfig): string {
    const cfg = config || this.getConfig();
    const pwd = cfg.password || '[YOUR-PASSWORD]';
    return `postgresql://${cfg.user}:${encodeURIComponent(pwd)}@${cfg.host}:${cfg.port}/${cfg.database}`;
  },

  getSqlScript(): string {
    return SUPABASE_SQL_SCHEMA;
  },

  async testConnection(passwordOverride?: string): Promise<{ success: boolean; message: string; latencyMs?: number }> {
    const config = this.getConfig();
    const password = passwordOverride !== undefined ? passwordOverride : config.password;

    if (!password) {
      return {
        success: false,
        message: 'A senha do banco de dados PostgreSQL do Supabase ainda não foi configurada.'
      };
    }

    try {
      const response = await fetch('/api/supabase/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: config.host,
          port: config.port,
          user: config.user,
          database: config.database,
          password
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        if (passwordOverride !== undefined) {
          this.saveConfig({ password });
        }
        return {
          success: true,
          message: data.message || 'Conexão com o Supabase estabelecida com sucesso!',
          latencyMs: data.latencyMs
        };
      } else {
        return {
          success: false,
          message: data.error || data.message || 'Falha ao conectar com o Supabase.'
        };
      }
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Erro de rede ao conectar ao servidor do applet.'
      };
    }
  },

  async testRestConnection(): Promise<{ success: boolean; message: string; latencyMs?: number }> {
    return testSupabaseConnection();
  },

  async initTables(passwordOverride?: string): Promise<{ success: boolean; message: string; tablesCreated?: string[] }> {
    const config = this.getConfig();
    const password = passwordOverride !== undefined ? passwordOverride : config.password;

    if (!password) {
      return {
        success: false,
        message: 'Por favor, insira a senha do banco do Supabase antes de criar as tabelas.'
      };
    }

    try {
      const response = await fetch('/api/supabase/init-tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: config.host,
          port: config.port,
          user: config.user,
          database: config.database,
          password
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        return {
          success: true,
          message: data.message || 'Estrutura de tabelas criada com sucesso no Supabase!',
          tablesCreated: data.tablesCreated
        };
      } else {
        return {
          success: false,
          message: data.error || data.message || 'Falha ao inicializar tabelas no Supabase.'
        };
      }
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Erro de comunicação ao executar DDL no Supabase.'
      };
    }
  },

  async syncAllToSupabase(payload: Record<string, any>, passwordOverride?: string): Promise<{ success: boolean; message: string; stats?: any }> {
    const config = this.getConfig();
    const password = passwordOverride !== undefined ? passwordOverride : config.password;

    if (!password) {
      return {
        success: false,
        message: 'Senha do banco não fornecida para sincronização com o Supabase.'
      };
    }

    try {
      const response = await fetch('/api/supabase/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: config.host,
          port: config.port,
          user: config.user,
          database: config.database,
          password,
          data: payload
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        const now = new Date().toISOString();
        this.saveConfig({ lastSyncAt: now });
        return {
          success: true,
          message: data.message || 'Todos os registros farmacêuticos foram gravados no Supabase com sucesso!',
          stats: data.stats
        };
      } else {
        return {
          success: false,
          message: data.error || data.message || 'Falha durante sincronização com Supabase.'
        };
      }
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Erro de comunicação durante envio de dados ao Supabase.'
      };
    }
  },

  async fetchFromSupabase(passwordOverride?: string): Promise<{ success: boolean; data?: any; message?: string }> {
    const config = this.getConfig();
    const password = passwordOverride !== undefined ? passwordOverride : config.password;

    if (!password) {
      return {
        success: false,
        message: 'Senha não configurada para consultar banco Supabase.'
      };
    }

    try {
      const response = await fetch('/api/supabase/fetch-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: config.host,
          port: config.port,
          user: config.user,
          database: config.database,
          password
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        return {
          success: true,
          data: data.data,
          message: 'Dados recuperados com sucesso do Supabase!'
        };
      } else {
        return {
          success: false,
          message: data.error || data.message || 'Falha ao recuperar dados do Supabase.'
        };
      }
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Erro ao consultar dados no Supabase.'
      };
    }
  },

  async pushLocalData(payload: Record<string, any>): Promise<boolean> {
    const res = await this.syncAllToSupabase(payload);
    return res.success;
  }
};
