/**
 * Gerenciador de Armazenamento Offline-First e Fila de Sincronização
 * Permite que o PDV e os módulos operem sem conexão com a internet,
 * enfileirando operações locais e sincronizando com o Supabase quando online.
 */

export interface SyncQueueItem {
  id: string;
  timestamp: string;
  entityType: 'sale' | 'product' | 'client' | 'cashier' | 'audit';
  action: 'create' | 'update' | 'delete';
  payload: any;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  attempts: number;
  lastError?: string;
}

const SYNC_QUEUE_KEY = 'ubjfarma_sync_queue_v1';
const OFFLINE_INDICATOR_KEY = 'ubjfarma_offline_mode_v1';

class OfflineSyncManager {
  private isOnline: boolean = typeof navigator !== 'undefined' ? navigator.onLine : true;
  private listeners: Array<(online: boolean, queueCount: number) => void> = [];

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline = true;
        this.notifyListeners();
        this.processQueue();
      });

      window.addEventListener('offline', () => {
        this.isOnline = false;
        this.notifyListeners();
      });
    }
  }

  public getOnlineStatus(): boolean {
    return this.isOnline;
  }

  public getQueue(): SyncQueueItem[] {
    try {
      const data = localStorage.getItem(SYNC_QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  public getPendingCount(): number {
    return this.getQueue().filter(item => item.status === 'pending' || item.status === 'failed').length;
  }

  public enqueue(item: Omit<SyncQueueItem, 'id' | 'timestamp' | 'status' | 'attempts'>): SyncQueueItem {
    const queue = this.getQueue();
    const newItem: SyncQueueItem = {
      ...item,
      id: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      timestamp: new Date().toISOString(),
      status: 'pending',
      attempts: 0
    };

    queue.push(newItem);
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    this.notifyListeners();

    if (this.isOnline) {
      setTimeout(() => this.processQueue(), 500);
    }

    return newItem;
  }

  private defaultSyncHandler?: (item: SyncQueueItem) => Promise<boolean>;

  public setSyncHandler(handler: (item: SyncQueueItem) => Promise<boolean>): void {
    this.defaultSyncHandler = handler;
  }

  public async processQueue(syncFn?: (item: SyncQueueItem) => Promise<boolean>): Promise<{ synced: number; failed: number }> {
    const queue = this.getQueue();
    const pending = queue.filter(q => q.status === 'pending' || q.status === 'failed');

    let synced = 0;
    let failed = 0;
    const activeHandler = syncFn || this.defaultSyncHandler;

    for (const item of pending) {
      item.status = 'syncing';
      item.attempts += 1;

      try {
        if (activeHandler) {
          const success = await activeHandler(item);
          if (success) {
            item.status = 'synced';
            synced++;
          } else {
            item.status = 'failed';
            failed++;
          }
        } else {
          // Marca como sincronizado localmente se não houver handler customizado
          item.status = 'synced';
          synced++;
        }
      } catch (err: any) {
        item.status = 'failed';
        item.lastError = err?.message || 'Erro de rede';
        failed++;
      }
    }

    // Mantém apenas itens recentes ou pendentes
    const cleanQueue = queue.filter(q => q.status !== 'synced' || (Date.now() - new Date(q.timestamp).getTime() < 86400000));
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(cleanQueue));
    this.notifyListeners();

    return { synced, failed };
  }

  public clearQueue(): void {
    localStorage.removeItem(SYNC_QUEUE_KEY);
    this.notifyListeners();
  }

  public subscribe(cb: (online: boolean, queueCount: number) => void): () => void {
    this.listeners.push(cb);
    cb(this.isOnline, this.getPendingCount());
    return () => {
      this.listeners = this.listeners.filter(l => l !== cb);
    };
  }

  private notifyListeners(): void {
    const count = this.getPendingCount();
    this.listeners.forEach(cb => cb(this.isOnline, count));
  }
}

export const offlineSyncService = new OfflineSyncManager();
