/**
 * FarmaCore ERP - IndexedDB Enterprise Storage Provider
 * Substitui a limitação de 5MB do LocalStorage por armazenamento local sem limite prático,
 * permitindo catálogo de +50.000 medicamentos, histórico anual de vendas e trilha de auditoria.
 */

const DB_NAME = 'farmacore_erp_indexeddb';
const DB_VERSION = 2;

const STORES = [
  'products',
  'sales',
  'clients',
  'auditLogs',
  'cashierSessions',
  'financialEntries',
  'sngpcTransmissions',
  'clinicalServices',
  'branches',
  'users',
  'suppliers',
  'pbms',
  'transfers',
  'purchaseOrders',
  'syncQueue',
  'metadata'
] as const;

export type StoreName = typeof STORES[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.reject(new Error('IndexedDB não suportado neste ambiente.'));
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;
      STORES.forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id' });
        }
      });
      // Store simples de metadados / chave-valor
      if (!db.objectStoreNames.contains('metadata')) {
        db.createObjectStore('metadata');
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });

  return dbPromise;
}

export const IndexedDbService = {
  /**
   * Salva uma lista inteira de itens num store (ex.: produtos, vendas)
   */
  async saveAll<T extends { id: string }>(storeName: StoreName, items: T[]): Promise<boolean> {
    try {
      const db = await getDb();
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);

      // Limpa dados anteriores para manter integridade
      store.clear();

      for (const item of items) {
        store.put(item);
      }

      return new Promise((resolve) => {
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => {
          console.warn(`[IndexedDB] Erro ao gravar no store ${storeName}:`, tx.error);
          resolve(false);
        };
      });
    } catch (e) {
      console.warn(`[IndexedDB] Falha no saveAll (${storeName}):`, e);
      return false;
    }
  },

  /**
   * Recupera todos os itens de um store
   */
  async getAll<T>(storeName: StoreName): Promise<T[]> {
    try {
      const db = await getDb();
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();

      return new Promise((resolve) => {
        req.onsuccess = () => resolve(req.result as T[]);
        req.onerror = () => {
          console.warn(`[IndexedDB] Erro ao ler store ${storeName}:`, req.error);
          resolve([]);
        };
      });
    } catch (e) {
      console.warn(`[IndexedDB] Falha no getAll (${storeName}):`, e);
      return [];
    }
  },

  /**
   * Insere ou atualiza um único item
   */
  async put<T extends { id: string }>(storeName: StoreName, item: T): Promise<boolean> {
    try {
      const db = await getDb();
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.put(item);

      return new Promise((resolve) => {
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  },

  /**
   * Remove item por ID
   */
  async delete(storeName: StoreName, id: string): Promise<boolean> {
    try {
      const db = await getDb();
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.delete(id);

      return new Promise((resolve) => {
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  },

  /**
   * Armazena valor arbitrário em metadados (como chave-valor simples)
   */
  async setMeta(key: string, value: any): Promise<boolean> {
    try {
      const db = await getDb();
      const tx = db.transaction('metadata', 'readwrite');
      const store = tx.objectStore('metadata');
      store.put(value, key);

      return new Promise((resolve) => {
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  },

  /**
   * Recupera valor arbitrário de metadados
   */
  async getMeta<T>(key: string): Promise<T | null> {
    try {
      const db = await getDb();
      const tx = db.transaction('metadata', 'readonly');
      const store = tx.objectStore('metadata');
      const req = store.get(key);

      return new Promise((resolve) => {
        req.onsuccess = () => resolve((req.result as T) ?? null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  },

  /**
   * Migra dados existentes do LocalStorage para o IndexedDB na primeira execução
   */
  async migrateFromLocalStorage(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      const alreadyMigrated = await IndexedDbService.getMeta<boolean>('migrated_from_localstorage_v1');
      if (alreadyMigrated) return;

      const mapping: Record<string, StoreName> = {
        farmacore_products_v2: 'products',
        farmacore_sales_v2: 'sales',
        farmacore_clients_v2: 'clients',
        farmacore_audit_logs_v2: 'auditLogs',
        farmacore_cashier_sessions_v2: 'cashierSessions',
        farmacore_financial_entries_v2: 'financialEntries',
        farmacore_sngpc_v2: 'sngpcTransmissions',
        farmacore_clinical_services_v2: 'clinicalServices',
        farmacore_branches_v2: 'branches',
        farmacore_users_v2: 'users',
        farmacore_suppliers_v2: 'suppliers',
        farmacore_transfers_v2: 'transfers',
        farmacore_purchase_orders_v2: 'purchaseOrders',
      };

      for (const [lsKey, storeName] of Object.entries(mapping)) {
        const raw = localStorage.getItem(lsKey);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              await IndexedDbService.saveAll(storeName, parsed);
            }
          } catch {
            // Ignora JSON corrompido
          }
        }
      }

      await IndexedDbService.setMeta('migrated_from_localstorage_v1', true);
    } catch (e) {
      console.warn('[IndexedDB] Erro durante migração do LocalStorage:', e);
    }
  }
};
