import { useState, useMemo } from 'react';
import { Product, CartItem as PharmacyCartItem, Client, PaymentMethod } from '../types/pharmacy';
import { usePharmacy } from '../context/PharmacyContext';

export interface CartItem {
  id: string; // generated uid
  product: Product;
  quantity: number;
  unitPrice: number;
  discount: number;
  totalPrice: number;
  selectedBatch?: string;
}

export interface UsePDVCartReturn {
  cart: CartItem[];
  addItem: (product: Product, quantity?: number, selectedBatch?: string) => boolean;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, newQty: number) => boolean;
  updateDiscount: (itemId: string, discountAmount: number) => void;
  clearCart: () => void;
  selectedClient: Client | null;
  setSelectedClient: (client: Client | null) => void;
  subtotal: number;
  totalDiscount: number;
  total: number;
  itemCount: number;
  pbmApplied: boolean;
  setPbmApplied: (applied: boolean) => void;
  toSaleItems: () => PharmacyCartItem[];
}

export function usePDVCart(): UsePDVCartReturn {
  const { showToast } = usePharmacy();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [pbmApplied, setPbmApplied] = useState(false);

  const addItem = (product: Product, quantity: number = 1, selectedBatch?: string): boolean => {
    // Validação de estoque total e de lote
    if (product.currentStock < quantity) {
      showToast(`Estoque insuficiente de ${product.name}! Saldo disponível: ${product.currentStock}`, 'warning');
      return false;
    }

    // Se já estiver no carrinho
    const existingIndex = cart.findIndex(item => 
      item.product.id === product.id && item.selectedBatch === selectedBatch
    );

    if (existingIndex >= 0) {
      const existing = cart[existingIndex];
      const newQty = existing.quantity + quantity;

      if (product.currentStock < newQty) {
        showToast(`Limite de estoque atingido para ${product.name}!`, 'warning');
        return false;
      }

      setCart(prev => {
        const copy = [...prev];
        const unitPrice = product.salePrice;
        const discount = copy[existingIndex].discount;
        const totalPrice = Math.max(0, (unitPrice * newQty) - discount);
        copy[existingIndex] = {
          ...copy[existingIndex],
          quantity: newQty,
          totalPrice
        };
        return copy;
      });
      return true;
    }

    // Escolhe primeiro lote PEPS se não especificado
    const batchToUse = selectedBatch || (product.batches?.[0]?.batchNumber);
    const unitPrice = product.salePrice;
    const totalPrice = unitPrice * quantity;

    const newItem: CartItem = {
      id: `cart_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      product,
      quantity,
      unitPrice,
      discount: 0,
      totalPrice,
      selectedBatch: batchToUse
    };

    setCart(prev => [...prev, newItem]);
    return true;
  };

  const removeItem = (itemId: string) => {
    setCart(prev => prev.filter(item => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, newQty: number): boolean => {
    if (newQty <= 0) {
      removeItem(itemId);
      return true;
    }

    const item = cart.find(i => i.id === itemId);
    if (!item) return false;

    if (item.product.currentStock < newQty) {
      showToast(`Estoque insuficiente para ${item.product.name}! Máximo: ${item.product.currentStock}`, 'warning');
      return false;
    }

    setCart(prev => prev.map(i => {
      if (i.id === itemId) {
        const totalPrice = Math.max(0, (i.unitPrice * newQty) - i.discount);
        return { ...i, quantity: newQty, totalPrice };
      }
      return i;
    }));
    return true;
  };

  const updateDiscount = (itemId: string, discountAmount: number) => {
    setCart(prev => prev.map(i => {
      if (i.id === itemId) {
        const discount = Math.max(0, Math.min(discountAmount, i.unitPrice * i.quantity));
        const totalPrice = (i.unitPrice * i.quantity) - discount;
        return { ...i, discount, totalPrice };
      }
      return i;
    }));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedClient(null);
    setPbmApplied(false);
  };

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  }, [cart]);

  const totalDiscount = useMemo(() => {
    const itemDiscounts = cart.reduce((sum, item) => sum + item.discount, 0);
    const pbmDiscount = pbmApplied ? +(subtotal * 0.15).toFixed(2) : 0;
    return itemDiscounts + pbmDiscount;
  }, [cart, subtotal, pbmApplied]);

  const total = useMemo(() => {
    return Math.max(0, +(subtotal - totalDiscount).toFixed(2));
  }, [subtotal, totalDiscount]);

  const itemCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const toSaleItems = (): PharmacyCartItem[] => {
    return cart.map(item => ({
      product: item.product,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.totalPrice,
      discount: item.discount,
      selectedBatch: item.selectedBatch
    }));
  };

  return {
    cart,
    addItem,
    removeItem,
    updateQuantity,
    updateDiscount,
    clearCart,
    selectedClient,
    setSelectedClient,
    subtotal,
    totalDiscount,
    total,
    itemCount,
    pbmApplied,
    setPbmApplied,
    toSaleItems
  };
}
