import React, { useState, useRef, useEffect } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { Product, ControlledPrescriptionData, Sale, PaymentMethod } from '../../types/pharmacy';
import { usePDVCart } from '../../hooks/usePDVCart';
import { useThermalPrinter } from '../../hooks/useThermalPrinter';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';
import { PDVReceiptThermalModal } from '../pdv/PDVReceiptThermalModal';
import { PDVShortcutsModal } from '../pdv/PDVShortcutsModal';
import { PDVPrescriptionRetentionModal } from '../pdv/PDVPrescriptionRetentionModal';
import { PDVBarcodeListener } from '../pdv/PDVBarcodeListener';
import { PDVOpenCashierView } from './pdv/PDVOpenCashierView';
import { PDVCashierMovementModal } from './pdv/PDVCashierMovementModal';
import { PDVPaymentSection } from './pdv/PDVPaymentSection';
import { PDVCartTable } from './pdv/PDVCartTable';
import { PDVProductSearchModal } from '../pdv/PDVProductSearchModal';
import { 
  ShoppingCart, Search, Barcode, User, Printer, AlertTriangle, 
  Keyboard, Maximize2, Minimize2, Sparkles, Plus, ArrowDownRight, ArrowUpRight,
  Package, Check, Zap, Tag
} from 'lucide-react';

export const Mod2PDV: React.FC = () => {
  const { 
    hasAccess, 
    activeUser, 
    activeBranch, 
    products, 
    clients, 
    activeCashierSession,
    openCashier,
    closeCashier,
    recordCashierMovement,
    processSale,
    sales,
    showToast,
    requestSupervisorOverride
  } = usePharmacy();

  // Domain Hook para Carrinho PDV
  const cartHook = usePDVCart();
  const printerHook = useThermalPrinter();

  // Local state
  const [barcodeInput, setBarcodeInput] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('dinheiro');
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [isKioskMode, setIsKioskMode] = useState<boolean>(false);

  // Autocomplete state
  const [autocompleteSelectedIndex, setAutocompleteSelectedIndex] = useState<number>(0);
  const [isAutocompleteOpen, setIsAutocompleteOpen] = useState<boolean>(false);

  // Modals state
  const [showProductSearchModal, setShowProductSearchModal] = useState<boolean>(false);
  const [showControlledModal, setShowControlledModal] = useState(false);
  const [controlledData, setControlledData] = useState<ControlledPrescriptionData | null>(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showCashierMoveModal, setShowCashierMoveModal] = useState<'sangria' | 'suprimento' | null>(null);
  const [activeReceiptSale, setActiveReceiptSale] = useState<Sale | null>(null);

  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard Shortcuts (F1 to F11)
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setShowShortcutsModal(prev => !prev);
      } else if (e.key === 'F2') {
        e.preventDefault();
        if (cartHook.cart.length > 0) {
          handleFinishSale();
        } else {
          showToast('O carrinho está vazio!', 'warning');
        }
      } else if (e.key === 'F3') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      } else if (e.key === 'F5') {
        e.preventDefault();
        setShowProductSearchModal(prev => !prev);
      } else if (e.key === 'F6') {
        e.preventDefault();
        requestSupervisorOverride('Desconto especial no PDV solicitado pelo operador', () => {
          showToast('Autorização concedida pela supervisão!', 'success');
        });
      } else if (e.key === 'F7') {
        e.preventDefault();
        setShowCashierMoveModal('sangria');
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (cartHook.cart.length > 0 && window.confirm('Deseja limpar todos os itens do carrinho?')) {
          cartHook.clearCart();
          showToast('Carrinho limpo.', 'info');
        }
      } else if (e.key === 'F11') {
        e.preventDefault();
        toggleKioskMode();
      }
    };

    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  });

  const toggleKioskMode = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsKioskMode(true);
      showToast('Modo Kiosk Tela Cheia Ativado (F11)', 'info');
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsKioskMode(false);
      showToast('Modo Kiosk Desativado', 'info');
    }
  };

  if (!hasAccess('mod2_pdv', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 2 - PDV Frente de Caixa" />;
  }

  // Se caixa fechado
  if (!activeCashierSession) {
    return (
      <PDVOpenCashierView
        onOpenCashier={openCashier}
        branchName={activeBranch.name}
      />
    );
  }

  // Barcode submit handler
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEan = barcodeInput.trim();
    if (!cleanEan) return;

    const found = products.find(p => p.ean === cleanEan || p.code.toLowerCase() === cleanEan.toLowerCase());
    if (found) {
      const added = cartHook.addItem(found, 1);
      if (added) {
        setBarcodeInput('');
        showToast(`Adicionado: ${found.name}`, 'success');
      }
    } else {
      showToast(`Produto com EAN ${cleanEan} não encontrado nesta filial!`, 'warning');
    }
  };

  // Add from search or autocomplete
  const handleSelectProduct = (product: Product, qty: number = 1) => {
    const added = cartHook.addItem(product, qty);
    if (added) {
      setProductSearch('');
      setIsAutocompleteOpen(false);
      setAutocompleteSelectedIndex(0);
      showToast(`Adicionado ao caixa: ${qty > 1 ? `${qty}x ` : ''}${product.name}`, 'success');
      // Foca de volta no leitor de código de barras
      setTimeout(() => barcodeInputRef.current?.focus(), 50);
    }
  };

  // Keyboard navigation for search autocomplete
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsAutocompleteOpen(true);
      setAutocompleteSelectedIndex(prev => Math.min(prev + 1, filteredSearchProducts.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIsAutocompleteOpen(true);
      setAutocompleteSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredSearchProducts.length > 0 && filteredSearchProducts[autocompleteSelectedIndex]) {
        handleSelectProduct(filteredSearchProducts[autocompleteSelectedIndex]);
      } else {
        // Se enter sem item ou com texto parcial, abre a busca inteligente completa
        setShowProductSearchModal(true);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsAutocompleteOpen(false);
    }
  };

  const hasControlledInCart = cartHook.cart.some(i =>
    ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(i.product.category)
  );

  const handleFinishSale = () => {
    if (cartHook.cart.length === 0) {
      showToast('Adicione pelo menos um produto para finalizar a venda!', 'warning');
      return;
    }

    if (hasControlledInCart && !controlledData) {
      showToast('Atenção: Obrigatório reter a receita para medicamentos controlados (SNGPC)!', 'warning');
      setShowControlledModal(true);
      return;
    }

    const salePayload = {
      items: cartHook.toSaleItems(),
      subtotal: cartHook.subtotal,
      discountTotal: cartHook.totalDiscount,
      total: cartHook.total,
      paymentMethod,
      clientId: cartHook.selectedClient?.id,
      clientName: cartHook.selectedClient?.name,
      clientCpf: cartHook.selectedClient?.cpf,
      controlledData: controlledData || undefined,
      status: 'concluida' as const
    };

    const newSale = processSale(salePayload);
    if (newSale) {
      setActiveReceiptSale(newSale);
      cartHook.clearCart();
      setControlledData(null);
      setCashReceived(0);
    }
  };

  // Autocomplete dinâmico e inteligente
  const filteredSearchProducts = React.useMemo(() => {
    const term = productSearch.trim().toLowerCase();
    if (!term) return [];
    return products
      .filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.activePrinciple.toLowerCase().includes(term) ||
        p.ean.includes(term) ||
        p.code.toLowerCase().includes(term) ||
        p.presentation.toLowerCase().includes(term) ||
        p.manufacturer.toLowerCase().includes(term)
      )
      .sort((a, b) => {
        // Prioriza itens com estoque disponível
        if (a.currentStock > 0 && b.currentStock <= 0) return -1;
        if (a.currentStock <= 0 && b.currentStock > 0) return 1;
        // Prioriza nome que começa com o termo digitado
        const aStarts = a.name.toLowerCase().startsWith(term);
        const bStarts = b.name.toLowerCase().startsWith(term);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return 0;
      })
      .slice(0, 7);
  }, [products, productSearch]);

  return (
    <div className={`space-y-4 ${isKioskMode ? 'p-6 bg-slate-100 min-h-screen' : ''}`}>
      {/* Top Header Card */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-teal-600 text-white rounded-xl flex items-center justify-center shrink-0 shadow-sm">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 tracking-tight">
                PDV Frente de Caixa · Terminal {activeCashierSession.terminalNumber}
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Caixa Aberto
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Operador: <strong>{activeUser.name}</strong> • Filial: <strong>{activeBranch.name}</strong>
            </p>
          </div>
        </div>

        {/* Quick Toolbar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCashierMoveModal('sangria')}
            className="px-3 py-1.5 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <ArrowDownRight className="w-3.5 h-3.5 text-amber-600" />
            <span>Sangria</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCashierMoveModal('suprimento')}
            className="px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
            <span>Suprimento</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
            title="Teclas de Atalho (F1)"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleKioskMode}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
            title="Alternar Modo Kiosk Tela Cheia (F11)"
          >
            {isKioskMode ? <Minimize2 className="w-4 h-4 text-teal-600" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Deseja fechar e encerrar a sessão atual deste caixa?')) {
                closeCashier(activeCashierSession.initialCash + activeCashierSession.cashSales);
              }
            }}
            className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
          >
            Fechar Caixa
          </button>
        </div>
      </div>

      {/* Main PDV Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Barcode input, Search, Cart Table */}
        <div className="lg:col-span-7 space-y-4">
          {/* Barcode & Search Cards */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <form onSubmit={handleBarcodeSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={barcodeInputRef}
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Bipar código de barras EAN-13 ou teclar Enter (F4)..."
                  className="w-full pl-9 pr-3 py-2.5 text-xs font-mono font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50/50"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
              >
                Adicionar
              </button>
            </form>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setAutocompleteSelectedIndex(0);
                    setIsAutocompleteOpen(true);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  onFocus={() => {
                    if (productSearch.trim().length > 0) setIsAutocompleteOpen(true);
                  }}
                  placeholder="Ou digite para autocompletar medicamento / princípio ativo (F3)..."
                  className="w-full pl-9 pr-16 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0057b8] bg-slate-50/50"
                />

                {productSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setProductSearch('');
                      setIsAutocompleteOpen(false);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 p-0.5"
                    title="Limpar busca"
                  >
                    ✕
                  </button>
                )}

                {/* Dropdown de Autocompletar */}
                {isAutocompleteOpen && filteredSearchProducts.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-slate-200 shadow-xl z-30 overflow-hidden divide-y divide-slate-100 max-h-80 overflow-y-auto animate-in fade-in duration-100">
                    <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-500 flex items-center justify-between border-b border-slate-200">
                      <span>{filteredSearchProducts.length} sugestões · Use ↑ ↓ e Enter para adicionar</span>
                      <span className="font-mono text-slate-400">ESC fecha</span>
                    </div>

                    {filteredSearchProducts.map((p, idx) => {
                      const isHighlighted = idx === autocompleteSelectedIndex;
                      const isControlled = ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(p.category);
                      const isZeroStock = p.currentStock <= 0;

                      return (
                        <div
                          key={p.id}
                          onClick={() => handleSelectProduct(p)}
                          onMouseEnter={() => setAutocompleteSelectedIndex(idx)}
                          className={`p-2.5 cursor-pointer flex items-center justify-between text-xs transition-colors ${
                            isHighlighted ? 'bg-teal-50/90 text-teal-950 font-medium border-l-4 border-l-teal-600 pl-2' : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="space-y-0.5 max-w-[68%]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-900">{p.name}</span>
                              {(p.classification || p.category === 'generico' || p.category === 'referencia' || p.category === 'similar') && (
                                <span className={`px-1 py-0.2 rounded text-[9px] font-extrabold uppercase ${
                                  (p.category === 'generico' || p.classification?.toLowerCase().includes('genérico'))
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {p.classification || (p.category === 'generico' ? 'Genérico' : p.category === 'referencia' ? 'Referência' : 'Similar')}
                                </span>
                              )}
                              {isControlled && (
                                <span className="px-1 py-0.2 rounded text-[9px] font-extrabold uppercase bg-rose-100 text-rose-900">
                                  Controlado
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2">
                              <span>{p.activePrinciple || p.presentation}</span>
                              <span>•</span>
                              <span className="font-mono text-[10px]">EAN: {p.ean}</span>
                            </div>
                          </div>

                          <div className="text-right shrink-0 space-y-0.5">
                            <div className="font-mono font-bold text-teal-900 text-sm">
                              R$ {p.salePrice.toFixed(2)}
                            </div>
                            <div className="flex items-center justify-end gap-1">
                              <span className={`px-1.5 py-0.2 rounded-full font-bold text-[10px] ${
                                isZeroStock
                                  ? 'bg-rose-100 text-rose-800'
                                  : p.currentStock <= p.stockMin
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                Est: {p.currentStock} un
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Botão de Ver Todos / Busca Inteligente */}
                    <div
                      onClick={() => {
                        setIsAutocompleteOpen(false);
                        setShowProductSearchModal(true);
                      }}
                      className="p-2.5 bg-gradient-to-r from-teal-50 to-blue-50 hover:from-teal-100 hover:to-blue-100 text-center font-bold text-xs text-teal-900 cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                      <span>Ver todos os medicamentos na Busca Inteligente (F5) →</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Botão de Busca Inteligente F5 */}
              <button
                type="button"
                onClick={() => setShowProductSearchModal(true)}
                className="px-3.5 py-2.5 bg-gradient-to-r from-[#0057b8] to-teal-700 hover:from-[#0047a5] hover:to-teal-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                title="Abrir Catálogo Completo e Busca Inteligente (Tecla F5)"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Busca Inteligente</span>
                <span className="px-1.5 py-0.2 rounded font-black uppercase bg-white/20 text-white text-[10px]">
                  F5
                </span>
              </button>
            </div>
          </div>

          {/* Cart Table */}
          <PDVCartTable
            items={cartHook.cart}
            onUpdateQuantity={cartHook.updateQuantity}
            onRemoveItem={cartHook.removeItem}
            onClearCart={cartHook.clearCart}
          />
        </div>

        {/* Right Column: Client / Loyalty, Payment, Totals */}
        <div className="lg:col-span-5 space-y-4">
          {/* Client Selector & PBM */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <div className="flex items-center gap-1.5">
                <User className="w-4 h-4 text-blue-600" />
                <span>Cliente / Programa Fidelidade</span>
              </div>
              {cartHook.selectedClient && (
                <button
                  type="button"
                  onClick={() => cartHook.setSelectedClient(null)}
                  className="text-[10px] text-slate-400 hover:text-rose-600"
                >
                  Remover
                </button>
              )}
            </div>

            <select
              value={cartHook.selectedClient?.id || ''}
              onChange={(e) => {
                const found = clients.find(c => c.id === e.target.value);
                cartHook.setSelectedClient(found || null);
                if (found) {
                  showToast(`Cliente ${found.name} vinculado! Saldo Cashback: R$ ${(found.cashbackBalance || 0).toFixed(2)}`, 'info');
                }
              }}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="">Consumidor Final (Não identificado)</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.cpf ? `(CPF: ${c.cpf})` : ''} - {c.loyaltyPoints || 0} pts
                </option>
              ))}
            </select>
          </div>

          {/* Payment Section */}
          <PDVPaymentSection
            subtotal={cartHook.subtotal}
            totalDiscount={cartHook.totalDiscount}
            total={cartHook.total}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            cashReceived={cashReceived}
            setCashReceived={setCashReceived}
            onFinishSale={handleFinishSale}
            disabled={cartHook.cart.length === 0}
            hasControlledInCart={hasControlledInCart}
            onOpenControlledModal={() => setShowControlledModal(true)}
          />
        </div>
      </div>

      {/* Global Barcode Scanner Listener */}
      <PDVBarcodeListener
        onBarcodeScanned={(barcode) => {
          const found = products.find(p => p.ean === barcode);
          if (found) {
            cartHook.addItem(found, 1);
            showToast(`Leitor USB: ${found.name}`, 'success');
          }
        }}
      />

      {/* Modals */}
      <PDVProductSearchModal
        isOpen={showProductSearchModal}
        onClose={() => setShowProductSearchModal(false)}
        products={products}
        onSelectProduct={handleSelectProduct}
        branchName={activeBranch.name}
      />

      <PDVCashierMovementModal
        type={showCashierMoveModal}
        onClose={() => setShowCashierMoveModal(null)}
        onConfirm={recordCashierMovement}
        showToast={showToast}
      />

      <PDVShortcutsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
      />

      {activeReceiptSale && (
        <PDVReceiptThermalModal
          sale={activeReceiptSale}
          branch={activeBranch}
          onClose={() => setActiveReceiptSale(null)}
        />
      )}

      {showControlledModal && cartHook.cart[0] && (
        <PDVPrescriptionRetentionModal
          product={cartHook.cart[0].product}
          selectedBatch={cartHook.cart[0].selectedBatch || 'PADRAO'}
          selectedClient={cartHook.selectedClient}
          onConfirm={(data) => {
            setControlledData(data);
            setShowControlledModal(false);
            showToast('Dados da receita retida anexados para transmissão SNGPC!', 'success');
          }}
          onClose={() => setShowControlledModal(false)}
          showToast={showToast}
        />
      )}
    </div>
  );
};
