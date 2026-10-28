/**
 * FarmaCore ERP - Data Mode & Cloud Integration Feature Flag
 * Controla a arquitetura de persistência:
 * - 'cloud': Supabase PostgreSQL & REST como fonte primária da verdade
 * - 'local': Armazenamento estritamente local (IndexedDB / LocalStorage)
 * - 'hybrid': Leitura ultra-rápida local (<100ms) + dupla gravação e sincronização assíncrona com nuvem
 */

export type DataMode = 'cloud' | 'local' | 'hybrid';

const STORAGE_DATA_MODE_KEY = 'farmacore_data_mode';

type DataModeListener = (mode: DataMode) => void;
const listeners: Set<DataModeListener> = new Set();

export function getDataMode(): DataMode {
  if (typeof window === 'undefined') return 'hybrid';

  const envMode = import.meta.env.VITE_DATA_MODE as DataMode | undefined;
  if (envMode && ['cloud', 'local', 'hybrid'].includes(envMode)) {
    return envMode;
  }

  const stored = localStorage.getItem(STORAGE_DATA_MODE_KEY) as DataMode | null;
  if (stored && ['cloud', 'local', 'hybrid'].includes(stored)) {
    return stored;
  }

  return 'hybrid'; // Padrão recomendado para farmácias brasileiras (alta disponibilidade e velocidade)
}

export function setDataMode(mode: DataMode): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_DATA_MODE_KEY, mode);
  listeners.forEach(fn => fn(mode));
}

export function subscribeDataMode(listener: DataModeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isCloudActive(): boolean {
  const mode = getDataMode();
  return mode === 'cloud' || mode === 'hybrid';
}

export function isLocalOnly(): boolean {
  return getDataMode() === 'local';
}

export function isHybrid(): boolean {
  return getDataMode() === 'hybrid';
}
