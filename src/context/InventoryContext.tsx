import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, Supplier, StockTransfer, PurchaseOrder } from '../types/pharmacy';
import { StorageService } from '../services/storage';
import { useAuth } from './AuthContext';
import { productSchema } from '../schemas/pharmacySchemas';
import { isCloudActive } from '../lib/dataMode';
import { isSupabaseEnabled } from '../lib/supabaseClient';
import { IndexedDbService } from '../services/indexedDbStorage';
import { productRepository, transferRepository, purchaseRepository } from '../repositories';

export interface InventoryContextType {
  products: Product[];
  allProducts: Product[];
  suppliers: Supplier[];
  transfers: StockTransfer[];
  purchaseOrders: PurchaseOrder[];
  saveProduct: (product: Product) => boolean;
  deleteProduct: (id: string) => boolean;
  receiveXmlStock: (xmlItems: { ean: string; name: string; batch: string; expDate: string; qty: number; cost: number }[]) => void;
  writeOffStockLoss: (productId: string, batchNumber: string, quantity: number, reason: string) => boolean;
  adjustInventory: (productId: string, batchNumber: string, countedQty: number, reason: string) => boolean;
  createTransfer: (originId: string, destinationId: string, productId: string, batchNumber: string, quantity: number) => boolean;
  updateTransferStatus: (transferId: string, newStatus: 'aprovado' | 'em_transito' | 'recebido' | 'rejeitado') => boolean;
  createPurchaseOrder: (order: Omit<PurchaseOrder, 'id' | 'orderNumber' | 'date' | 'createdBy'>) => PurchaseOrder;
  updatePurchaseOrderStatus: (orderId: string, newStatus: 'aprovado' | 'enviado' | 'recebido' | 'cancelado') => boolean;
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
  setTransfers: React.Dispatch<React.SetStateAction<StockTransfer[]>>;
  setPurchaseOrders: React.Dispatch<React.SetStateAction<PurchaseOrder[]>>;
}

export const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { hasAccess, activeUser, activeBranch, logAudit, showToast } = useAuth();

  const [allProducts, setAllProducts] = useState<Product[]>(() => {
    const raw = StorageService.getProducts();
    const currentBranches = StorageService.getBranches();
    let result = raw.map(p => ({ ...p, branchId: p.branchId || 'filial_1' }));

    // Garante que filiais sem produtos recebam catálogo inicial com estoque independente
    currentBranches.forEach(branch => {
      const exists = result.some(p => p.branchId === branch.id);
      if (!exists && result.length > 0) {
        const base = result.filter(p => p.branchId === 'filial_1');
        const factor = branch.code === '002' ? 0.7 : 0.5;
        const branchClones = base.map(p => ({
          ...p,
          id: `${p.id}_${branch.id}`,
          branchId: branch.id,
          currentStock: Math.max(5, Math.floor(p.currentStock * factor)),
          batches: p.batches.map(b => ({
            ...b,
            id: `${b.id}_${branch.id}`,
            batchNumber: `${b.batchNumber}-${branch.code}`,
            quantity: Math.max(2, Math.floor(b.quantity * factor))
          }))
        }));
        result = [...result, ...branchClones];
      }
    });
    return result;
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(StorageService.getSuppliers);
  const [transfers, setTransfers] = useState<StockTransfer[]>(StorageService.getTransfers);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(StorageService.getPurchaseOrders);

  // Sincronização LocalStorage e IndexedDB
  useEffect(() => { 
    StorageService.setProducts(allProducts); 
    IndexedDbService.saveAll('products', allProducts);
  }, [allProducts]);

  useEffect(() => { 
    StorageService.setSuppliers(suppliers); 
    IndexedDbService.saveAll('suppliers', suppliers);
  }, [suppliers]);

  useEffect(() => { 
    StorageService.setTransfers(transfers); 
    IndexedDbService.saveAll('transfers', transfers);
  }, [transfers]);

  useEffect(() => { 
    StorageService.setPurchaseOrders(purchaseOrders); 
    IndexedDbService.saveAll('purchaseOrders', purchaseOrders);
  }, [purchaseOrders]);

  // Produtos e estoque isolados estritamente da empresa ativa
  const products = allProducts.filter(p => !p.branchId || p.branchId === activeBranch.id);

  const saveProduct = (product: Product): boolean => {
    const productWithBranch: Product = {
      ...product,
      branchId: product.branchId || activeBranch.id
    };

    const isNew = !allProducts.some(p => p.id === productWithBranch.id);
    const requiredAction = isNew ? 'create' : 'edit';
    if (!hasAccess('mod1_cadastros', requiredAction)) {
      showToast(`Acesso negado: Perfil ${activeUser.role} não pode cadastrar/editar produtos!`, 'error');
      return false;
    }

    // Validação com Zod
    const validation = productSchema.safeParse(productWithBranch);
    if (!validation.success) {
      const firstError = validation.error.issues[0]?.message || 'Dados inválidos no produto';
      showToast(`Validação Zod: ${firstError}`, 'error');
      return false;
    }

    setAllProducts(prev => {
      const idx = prev.findIndex(p => p.id === productWithBranch.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = productWithBranch;
        return copy;
      }
      return [...prev, productWithBranch];
    });

    // Supabase Cloud sincronização se ativo
    if (isCloudActive() && isSupabaseEnabled()) {
      if (isNew) {
        productRepository.create(productWithBranch).catch(err => {
          console.warn('[InventoryContext] Aviso ao criar produto no Supabase:', err?.message);
        });
      } else {
        productRepository.update(productWithBranch.id, productWithBranch).catch(err => {
          console.warn('[InventoryContext] Aviso ao atualizar produto no Supabase:', err?.message);
        });
      }
    }

    logAudit('mod1_cadastros', isNew ? 'PRODUTO_CRIADO' : 'PRODUTO_ATUALIZADO', `${product.name} na empresa ${activeBranch.name} (EAN: ${product.ean})`, 'medium');
    showToast(`Produto ${product.name} salvo com sucesso na unidade ${activeBranch.name}!`, 'success');
    return true;
  };

  const deleteProduct = (id: string): boolean => {
    if (!hasAccess('mod1_cadastros', 'delete')) {
      showToast(`Acesso negado: Apenas Administrador pode excluir produtos!`, 'error');
      return false;
    }
    const prod = allProducts.find(p => p.id === id);
    setAllProducts(prev => prev.filter(p => p.id !== id));

    if (isCloudActive() && isSupabaseEnabled()) {
      productRepository.delete(id).catch(err => {
        console.warn('[InventoryContext] Aviso ao excluir produto no Supabase:', err?.message);
      });
    }

    logAudit('mod1_cadastros', 'PRODUTO_EXCLUIDO', `Produto removido: ${prod?.name || id} (Filial: ${activeBranch.name})`, 'high');
    showToast(`Produto excluído com sucesso da unidade ${activeBranch.name}!`, 'warning');
    return true;
  };

  const writeOffStockLoss = (productId: string, batchNumber: string, quantity: number, reason: string): boolean => {
    if (!hasAccess('mod3_estoque', 'approve')) {
      showToast(`Acesso restrito: Baixa por perda/quebra exige aprovação do Gerente!`, 'error');
      return false;
    }

    setAllProducts(prev => prev.map(p => {
      if (p.id !== productId) return p;
      const updatedBatches = p.batches.map(b => {
        if (b.batchNumber === batchNumber) {
          return { ...b, quantity: Math.max(0, b.quantity - quantity) };
        }
        return b;
      });
      const newTotalStock = updatedBatches.reduce((acc, curr) => acc + curr.quantity, 0);
      return { ...p, batches: updatedBatches, currentStock: newTotalStock };
    }));

    logAudit('mod3_estoque', 'BAIXA_PERDA_ESTOQUE', `Baixa de ${quantity} un do lote ${batchNumber} na empresa ${activeBranch.name}. Motivo: ${reason}`, 'high');
    showToast(`Baixa por perda confirmada e estoque atualizado na unidade ${activeBranch.name}.`, 'success');
    return true;
  };

  const adjustInventory = (productId: string, batchNumber: string, countedQty: number, reason: string): boolean => {
    if (!hasAccess('mod3_estoque', 'approve')) {
      showToast(`Ajuste de inventário exige perfil de Gerente ou Administrador!`, 'error');
      return false;
    }

    setAllProducts(prev => prev.map(p => {
      if (p.id !== productId) return p;
      const updatedBatches = p.batches.map(b => {
        if (b.batchNumber === batchNumber) {
          return { ...b, quantity: countedQty };
        }
        return b;
      });
      const newTotalStock = updatedBatches.reduce((acc, curr) => acc + curr.quantity, 0);
      return { ...p, batches: updatedBatches, currentStock: newTotalStock };
    }));

    logAudit('mod3_estoque', 'AJUSTE_INVENTARIO', `Inventário ajustado no lote ${batchNumber} para ${countedQty} un na empresa ${activeBranch.name}. Justificativa: ${reason}`, 'high');
    showToast(`Inventário ajustado com sucesso na filial ${activeBranch.name}!`, 'success');
    return true;
  };

  const receiveXmlStock = (xmlItems: { ean: string; name: string; batch: string; expDate: string; qty: number; cost: number }[]) => {
    if (!hasAccess('mod3_estoque', 'create')) {
      showToast('Acesso negado: Perfil sem permissão para dar entrada de notas/estoque!', 'error');
      return;
    }

    setAllProducts(prev => {
      const copy = [...prev];
      xmlItems.forEach(item => {
        const prod = copy.find(p => (p.branchId === activeBranch.id || !p.branchId) && (p.ean === item.ean || p.name.toLowerCase().includes(item.name.toLowerCase())));
        if (prod) {
          const existingBatch = prod.batches.find(b => b.batchNumber === item.batch);
          if (existingBatch) {
            existingBatch.quantity += item.qty;
          } else {
            prod.batches.push({
              id: `b_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
              batchNumber: item.batch,
              expirationDate: item.expDate,
              quantity: item.qty,
              costPrice: item.cost,
              entryDate: new Date().toISOString().substring(0, 10),
              supplierId: 'sup_1'
            });
          }
          prod.currentStock = prod.batches.reduce((sum, b) => sum + b.quantity, 0);
          prod.costPrice = item.cost;
        }
      });
      return copy;
    });

    logAudit('mod3_estoque', 'ENTRADA_XML_NFE', `Importada NF-e na filial ${activeBranch.name} com ${xmlItems.length} itens e lotes cadastrados com sucesso.`, 'medium');
    showToast(`NF-e importada! ${xmlItems.length} itens deram entrada no estoque da unidade ${activeBranch.name}.`, 'success');
  };

  const createTransfer = (originId: string, destinationId: string, productId: string, batchNumber: string, quantity: number): boolean => {
    if (!hasAccess('mod9_multiloja', 'create')) {
      showToast('Acesso negado para solicitar transferências entre lojas!', 'error');
      return false;
    }

    const prod = products.find(p => p.id === productId);
    if (!prod) return false;

    const newTransfer: StockTransfer = {
      id: `tr_${Date.now()}`,
      originBranchId: originId,
      destinationBranchId: destinationId,
      productId,
      productName: prod.name,
      batchNumber,
      quantity,
      requestedBy: activeUser.name,
      requestDate: new Date().toISOString().substring(0, 10),
      status: 'pendente'
    };

    setTransfers(prev => [newTransfer, ...prev]);

    if (isCloudActive() && isSupabaseEnabled()) {
      transferRepository.create({
        originBranchId: originId,
        destinationBranchId: destinationId,
        productId,
        productName: prod.name,
        batchNumber,
        quantity,
        requestedBy: activeUser.name
      }).catch(err => console.warn('[InventoryContext] Aviso ao criar transferência no Supabase:', err));
    }

    logAudit('mod9_multiloja', 'SOLICITACAO_TRANSFERENCIA', `Transferência de ${quantity} un de ${prod.name} (Lote: ${batchNumber}) da filial ${originId} para ${destinationId}`, 'medium');
    showToast('Solicitação de transferência gerada com sucesso!', 'success');
    return true;
  };

  const updateTransferStatus = (transferId: string, newStatus: 'aprovado' | 'em_transito' | 'recebido' | 'rejeitado'): boolean => {
    if (!hasAccess('mod9_multiloja', 'approve')) {
      showToast('Apenas Gerente ou Administrador pode autorizar transferências!', 'error');
      return false;
    }

    setTransfers(prev => prev.map(t => {
      if (t.id === transferId) {
        return { ...t, status: newStatus };
      }
      return t;
    }));

    if (isCloudActive() && isSupabaseEnabled()) {
      transferRepository.updateStatus(transferId, newStatus).catch(err => {
        console.warn('[InventoryContext] Aviso ao atualizar status de transferência no Supabase:', err);
      });
    }

    logAudit('mod9_multiloja', 'STATUS_TRANSFERENCIA', `Transferência ${transferId} alterada para status [${newStatus.toUpperCase()}]`, 'medium');
    showToast(`Transferência atualizada para status: ${newStatus}`, 'info');
    return true;
  };

  const createPurchaseOrder = (orderData: Omit<PurchaseOrder, 'id' | 'orderNumber' | 'date' | 'createdBy'>): PurchaseOrder => {
    const newOrder: PurchaseOrder = {
      ...orderData,
      id: `po_${Date.now()}`,
      orderNumber: `PED-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().substring(0, 10),
      createdBy: activeUser.name
    };

    setPurchaseOrders(prev => [newOrder, ...prev]);

    if (isCloudActive() && isSupabaseEnabled()) {
      purchaseRepository.create({
        branchId: activeBranch.id,
        supplierId: orderData.supplierId,
        supplierName: orderData.supplierName,
        items: orderData.items,
        totalAmount: orderData.totalAmount,
        createdBy: activeUser.name
      }).catch(err => console.warn('[InventoryContext] Aviso ao criar ordem de compra no Supabase:', err));
    }

    logAudit('mod4_compras', 'PEDIDO_COMPRA_CRIADO', `Pedido ${newOrder.orderNumber} emitido no valor de R$ ${newOrder.totalAmount.toFixed(2)}`, 'medium');
    showToast(`Pedido de compra ${newOrder.orderNumber} gerado com sucesso!`, 'success');
    return newOrder;
  };

  const updatePurchaseOrderStatus = (orderId: string, newStatus: 'aprovado' | 'enviado' | 'recebido' | 'cancelado'): boolean => {
    if (!hasAccess('mod4_compras', 'approve') && newStatus === 'aprovado') {
      showToast('Apenas Gerente ou Administrador pode aprovar ordens de compra!', 'error');
      return false;
    }

    setPurchaseOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return { ...o, status: newStatus };
      }
      return o;
    }));

    if (isCloudActive() && isSupabaseEnabled()) {
      purchaseRepository.updateStatus(orderId, newStatus).catch(err => {
        console.warn('[InventoryContext] Aviso ao atualizar pedido no Supabase:', err);
      });
    }

    logAudit('mod4_compras', 'STATUS_PEDIDO_COMPRA', `Ordem de compra ${orderId} atualizada para ${newStatus.toUpperCase()}`, 'medium');
    showToast(`Status da compra alterado para: ${newStatus}`, 'info');
    return true;
  };

  return (
    <InventoryContext.Provider value={{
      products,
      allProducts,
      suppliers,
      transfers,
      purchaseOrders,
      saveProduct,
      deleteProduct,
      receiveXmlStock,
      writeOffStockLoss,
      adjustInventory,
      createTransfer,
      updateTransferStatus,
      createPurchaseOrder,
      updatePurchaseOrderStatus,
      setProducts: setAllProducts,
      setSuppliers,
      setTransfers,
      setPurchaseOrders
    }}>
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory deve ser usado dentro de um InventoryProvider');
  }
  return context;
};
