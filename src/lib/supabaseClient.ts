/**
 * Cliente Supabase – FarmaCore ERP
 * Suporta configuração via variáveis de ambiente (.env.local)
 * ou configuração dinâmica via UI (localStorage) com reconexão em tempo real.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const STORAGE_URL_KEY = 'farmacore_supabase_url';
const STORAGE_ANON_KEY = 'farmacore_supabase_anon_key';

function getStoredUrl(): string {
  return (
    import.meta.env.VITE_SUPABASE_URL ||
    localStorage.getItem(STORAGE_URL_KEY) ||
    'https://evcbrtpqhbiiliiklhbe.supabase.co'
  ).trim();
}

function getStoredAnonKey(): string {
  return (
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    localStorage.getItem(STORAGE_ANON_KEY) ||
    ''
  ).trim();
}

let activeClient: SupabaseClient | null = null;
let currentUrl = '';
let currentKey = '';

function initClient(): SupabaseClient | null {
  const url = getStoredUrl();
  const key = getStoredAnonKey();

  if (!url || !key) {
    activeClient = null;
    currentUrl = '';
    currentKey = '';
    return null;
  }

  if (activeClient && currentUrl === url && currentKey === key) {
    return activeClient;
  }

  try {
    activeClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    currentUrl = url;
    currentKey = key;
    return activeClient;
  } catch (err) {
    console.error('[FarmaCore Supabase] Erro ao instanciar cliente:', err);
    activeClient = null;
    return null;
  }
}

// Inicializa no carregamento do módulo
initClient();

/** Cliente singleton dinâmico */
export const supabase: SupabaseClient | null = activeClient;

export function getSupabase(): SupabaseClient | null {
  return initClient();
}

/** Indica se o backend Supabase está disponível */
export const isSupabaseEnabled = (): boolean => {
  return getSupabase() !== null;
};

/** Garante que o client existe (lança erro amigável se não) */
export function requireSupabase(): SupabaseClient {
  const client = getSupabase();
  if (!client) {
    throw new Error(
      'Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY ou configure pelo painel de Integrações.'
    );
  }
  return client;
}

/** Salva credenciais dinamicamente via UI e atualiza o client */
export function configureSupabase(url: string, anonKey: string): { success: boolean; error?: string } {
  try {
    const cleanUrl = url.trim();
    const cleanKey = anonKey.trim();

    if (!cleanUrl || !cleanKey) {
      localStorage.removeItem(STORAGE_URL_KEY);
      localStorage.removeItem(STORAGE_ANON_KEY);
      activeClient = null;
      return { success: true };
    }

    // Validação básica de URL
    new URL(cleanUrl);

    localStorage.setItem(STORAGE_URL_KEY, cleanUrl);
    localStorage.setItem(STORAGE_ANON_KEY, cleanKey);
    initClient();

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e?.message || 'URL inválida' };
  }
}

/** Obtém as credenciais ativas atuais */
export function getSupabaseConfig(): { url: string; anonKey: string; isConfigured: boolean } {
  const url = getStoredUrl();
  const anonKey = getStoredAnonKey();
  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey),
  };
}

/** Testa conectividade com o Supabase */
export async function testSupabaseConnection(): Promise<{
  success: boolean;
  message: string;
  latencyMs?: number;
}> {
  const client = getSupabase();
  if (!client) {
    return {
      success: false,
      message: 'Supabase não configurado (URL e Anon Key ausentes).',
    };
  }

  const start = performance.now();
  try {
    const { error } = await client
      .from('farma_branches')
      .select('id')
      .limit(1);

    const latencyMs = Math.round(performance.now() - start);

    if (error) {
      // Se der erro de tabela inexistente, a conexão ainda funcionou
      if (error.code === '42P01') {
        return {
          success: true,
          message: `Conectado ao Supabase com sucesso (${latencyMs}ms), porém as tabelas ainda precisam ser criadas executando a migration SQL.`,
          latencyMs,
        };
      }
      return {
        success: false,
        message: `Erro do Supabase: ${error.message} (Código ${error.code})`,
        latencyMs,
      };
    }

    return {
      success: true,
      message: `Conexão PostgreSQL Supabase ativa e respondendo em ${latencyMs}ms!`,
      latencyMs,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Falha de rede ou configuração: ${err?.message || 'Servidor inacessível'}`,
    };
  }
}
