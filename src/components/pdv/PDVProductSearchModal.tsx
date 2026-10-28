import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Product } from '../../types/pharmacy';
import { 
  Search, X, Check, ShoppingCart, Sparkles, Filter, 
  Layers, AlertTriangle, ArrowUpDown, Tag, ShieldAlert, CheckCircle2,
  Package, Building2, Zap
} from 'lucide-react';

interface PDVProductSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onSelectProduct: (product: Product, quantity: number) => void;
  branchName: string;
}

export const PDVProductSearchModal: React.FC<PDVProductSearchModalProps> = ({
  isOpen,
  onClose,
  products,
  onSelectProduct,
  branchName
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Foco no input ao abrir
  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setSelectedIndex(0);
      setQuantity(1);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  // Filtro Inteligente de Produtos
  const filteredProducts = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    return products.filter(p => {
      // Filtro de estoque
      if (onlyInStock && p.currentStock <= 0) {
        return false;
      }

      // Filtro de categoria rápida
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'generico' && p.category !== 'generico' && !p.classification?.toLowerCase().includes('genérico') && !p.name.toLowerCase().includes('genérico')) return false;
        if (selectedCategory === 'similar' && p.category !== 'similar' && !p.classification?.toLowerCase().includes('similar')) return false;
        if (selectedCategory === 'referencia' && p.category !== 'referencia' && !p.classification?.toLowerCase().includes('referência')) return false;
        if (selectedCategory === 'controlado' && !['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(p.category)) return false;
        if (selectedCategory === 'popular' && !p.farmaciaPopular) return false;
      }

      // Se não digitou busca, lista todos da categoria
      if (!term) return true;

      // Busca multivariável inteligente: nome, princípio ativo, EAN, fabricante, categoria
      return (
        p.name.toLowerCase().includes(term) ||
        p.activePrinciple.toLowerCase().includes(term) ||
        p.ean.includes(term) ||
        p.code.toLowerCase().includes(term) ||
        p.manufacturer.toLowerCase().includes(term) ||
        p.presentation.toLowerCase().includes(term)
      );
    });
  }, [products, searchTerm, selectedCategory, onlyInStock]);

  // Garante que o item selecionado não saia do limite
  useEffect(() => {
    if (selectedIndex >= filteredProducts.length) {
      setSelectedIndex(Math.max(0, filteredProducts.length - 1));
    }
  }, [filteredProducts.length, selectedIndex]);

  // Auto-scroll para linha selecionada
  useEffect(() => {
    const activeRow = document.getElementById(`search-row-${selectedIndex}`);
    if (activeRow && tableContainerRef.current) {
      activeRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  // Navegação por teclado (Setas cima/baixo, Enter, Esc)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, filteredProducts.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredProducts[selectedIndex]) {
          handleAddProduct(filteredProducts[selectedIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredProducts, selectedIndex, quantity]);

  const handleAddProduct = (product: Product) => {
    onSelectProduct(product, Math.max(1, quantity));
    onClose();
  };

  const selectedProduct = filteredProducts[selectedIndex];

  // Busca sugestão de genérico / intercambiabilidade se o selecionado for de referência
  const genericAlternatives = useMemo(() => {
    if (!selectedProduct || !selectedProduct.activePrinciple) return [];
    return products.filter(p => 
      p.id !== selectedProduct.id &&
      p.activePrinciple.toLowerCase() === selectedProduct.activePrinciple.toLowerCase() &&
      p.currentStock > 0
    ).sort((a, b) => a.salePrice - b.salePrice).slice(0, 3);
  }, [selectedProduct, products]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header com Atalho F5 e Busca */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-[#0057b8] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/20 shrink-0">
              <Search className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg tracking-tight">Busca Inteligente de Medicamentos</h3>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-teal-400 text-teal-950">
                  Tecla F5
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Catálogo completo de medicamentos, genéricos e similares · <strong>{branchName}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-[11px] text-slate-300 hidden md:inline">
              <strong>{filteredProducts.length}</strong> produtos encontrados
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              title="Fechar (ESC)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search Bar & Category Pills */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setSelectedIndex(0);
              }}
              placeholder="Digite o nome comercial, princípio ativo (ex: Dipirona), código EAN ou laboratório..."
              className="w-full pl-11 pr-24 py-3 text-sm font-semibold border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0057b8] focus:border-transparent bg-white shadow-xs"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-12 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 p-1"
              >
                Limpar
              </button>
            )}
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400 uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
              ESC fecha
            </span>
          </div>

          {/* Filtros de Categoria */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="text-slate-400 font-bold text-[11px] mr-1 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Filtro:
            </span>

            {[
              { id: 'all', label: 'Todos os Produtos' },
              { id: 'generico', label: 'Genéricos (G)' },
              { id: 'similar', label: 'Similares' },
              { id: 'referencia', label: 'Referência' },
              { id: 'controlado', label: 'Controlados SNGPC' },
              { id: 'popular', label: 'Farmácia Popular' },
            ].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setSelectedIndex(0);
                }}
                className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#0057b8] text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}

            <label className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-700 font-bold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
              />
              <span>Apenas em Estoque</span>
            </label>
          </div>
        </div>

        {/* Table & List Area */}
        <div 
          ref={tableContainerRef}
          className="flex-1 overflow-y-auto min-h-[280px] max-h-[460px] divide-y divide-slate-100"
        >
          {filteredProducts.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <Package className="w-10 h-10 mx-auto text-slate-300" />
              <p className="font-bold text-slate-700">Nenhum produto encontrado</p>
              <p className="text-xs text-slate-500">Tente buscar por outro termo ou remova os filtros de categoria.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider sticky top-0 z-10 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 w-12">#</th>
                  <th className="py-2.5 px-3">Medicamento / Apresentação</th>
                  <th className="py-2.5 px-3">Princípio Ativo</th>
                  <th className="py-2.5 px-3">Laboratório</th>
                  <th className="py-2.5 px-3 text-center">Estoque</th>
                  <th className="py-2.5 px-3 text-right">Preço de Venda</th>
                  <th className="py-2.5 px-4 text-center w-28">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredProducts.map((p, idx) => {
                  const isSelected = idx === selectedIndex;
                  const isControlled = ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(p.category);
                  const isLowStock = p.currentStock <= p.stockMin;
                  const isZeroStock = p.currentStock <= 0;

                  return (
                    <tr
                      id={`search-row-${idx}`}
                      key={p.id}
                      onClick={() => {
                        setSelectedIndex(idx);
                      }}
                      onDoubleClick={() => handleAddProduct(p)}
                      className={`transition-colors cursor-pointer ${
                        isSelected 
                          ? 'bg-blue-50/90 text-blue-950 font-medium' 
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-400">
                        {isSelected ? (
                          <span className="w-5 h-5 rounded-full bg-[#0057b8] text-white flex items-center justify-center font-bold text-[10px]">
                            ▶
                          </span>
                        ) : (
                          idx + 1
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>{p.name}</span>
                          {(p.classification || p.category === 'generico' || p.category === 'referencia' || p.category === 'similar') && (
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase ${
                              (p.category === 'generico' || p.classification?.toLowerCase().includes('genérico'))
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : (p.category === 'referencia' || p.classification?.toLowerCase().includes('referência'))
                                ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                                : 'bg-slate-100 text-slate-700'
                            }`}>
                              {p.classification || (p.category === 'generico' ? 'Genérico' : p.category === 'referencia' ? 'Referência' : 'Similar')}
                            </span>
                          )}
                          {isControlled && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold uppercase bg-rose-100 text-rose-900 border border-rose-300">
                              Portaria 344
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          EAN: {p.ean} · {p.presentation}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        {p.activePrinciple || '-'}
                      </td>

                      <td className="py-2.5 px-3 text-slate-600">
                        {p.manufacturer || '-'}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                          isZeroStock
                            ? 'bg-rose-100 text-rose-800'
                            : isLowStock
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {p.currentStock} un
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-mono">
                        <div className="font-bold text-slate-900 text-sm">
                          R$ {p.salePrice.toFixed(2)}
                        </div>
                        {p.pmc > 0 && (
                          <div className="text-[10px] text-slate-400">
                            PMC: R$ {p.pmc.toFixed(2)}
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddProduct(p);
                          }}
                          className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-bold text-xs flex items-center gap-1 shadow-2xs mx-auto transition-colors cursor-pointer"
                        >
                          <ShoppingCart className="w-3 h-3" />
                          <span>Adicionar</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Selected Product & Intercambiabilidade Footer */}
        {selectedProduct && (
          <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-bold">Selecionado:</span>
                <strong className="text-slate-900">{selectedProduct.name}</strong>
                <span className="text-emerald-700 font-mono font-bold text-sm">
                  R$ {selectedProduct.salePrice.toFixed(2)}
                </span>
              </div>

              {/* Sugestão de Genérico / Intercambialidade */}
              {genericAlternatives.length > 0 && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600 flex-wrap">
                  <span className="font-bold text-[#0057b8] flex items-center gap-1">
                    <Zap className="w-3 h-3 text-amber-500" />
                    Opções Equivalentes com Estoque:
                  </span>
                  {genericAlternatives.map(alt => (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => handleAddProduct(alt)}
                      className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-semibold cursor-pointer transition-colors"
                      title="Adicionar medicamento genérico/equivalente mais em conta"
                    >
                      {alt.name} (R$ {alt.salePrice.toFixed(2)})
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 self-end md:self-auto">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-bold text-xs">Qtd:</span>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-14 py-1 px-2 border border-slate-300 rounded-lg text-center font-bold text-xs bg-white focus:outline-none focus:ring-1 focus:ring-[#0057b8]"
                />
              </div>

              <button
                type="button"
                onClick={() => handleAddProduct(selectedProduct)}
                className="py-2 px-4 bg-[#0057b8] hover:bg-[#0047a5] text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Confirmar e Adicionar (Enter)</span>
              </button>
            </div>
          </div>
        )}

        {/* Shortcut legend footer */}
        <div className="px-5 py-2 bg-slate-100 text-[11px] text-slate-500 border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span><strong>↑ ↓</strong> Navegar na lista</span>
            <span><strong>Enter</strong> Adicionar ao carrinho</span>
            <span><strong>ESC</strong> Fechar busca</span>
          </div>
          <span className="text-slate-400">FarmaCore ERP Inteligente</span>
        </div>
      </div>
    </div>
  );
};
