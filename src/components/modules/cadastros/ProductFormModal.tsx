import React, { useState, useEffect } from 'react';
import { Product, ProductClassification } from '../../../types/pharmacy';
import { productSchema } from '../../../schemas/pharmacySchemas';
import { X, Save, Package } from 'lucide-react';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: Product) => boolean;
  editingProduct: Product | null;
  showToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingProduct,
  showToast
}) => {
  const [name, setName] = useState('');
  const [ean, setEan] = useState('');
  const [activePrinciple, setActivePrinciple] = useState('');
  const [presentation, setPresentation] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [category, setCategory] = useState<ProductClassification>('generico');
  const [msRegistration, setMsRegistration] = useState('');
  const [costPrice, setCostPrice] = useState(10);
  const [salePrice, setSalePrice] = useState(19.90);
  const [pmc, setPmc] = useState(29.90);
  const [stockMin, setStockMin] = useState(20);
  const [stockMax, setStockMax] = useState(100);

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name);
      setEan(editingProduct.ean);
      setActivePrinciple(editingProduct.activePrinciple);
      setPresentation(editingProduct.presentation);
      setManufacturer(editingProduct.manufacturer);
      setCategory(editingProduct.category);
      setMsRegistration(editingProduct.msRegistration);
      setCostPrice(editingProduct.costPrice);
      setSalePrice(editingProduct.salePrice);
      setPmc(editingProduct.pmc);
      setStockMin(editingProduct.stockMin);
      setStockMax(editingProduct.stockMax);
    } else {
      setName('');
      setEan('789' + Math.floor(1000000000 + Math.random() * 9000000000));
      setActivePrinciple('');
      setPresentation('');
      setManufacturer('');
      setCategory('generico');
      setMsRegistration('1.0000.0000.001-0');
      setCostPrice(10);
      setSalePrice(19.90);
      setPmc(29.90);
      setStockMin(20);
      setStockMax(100);
    }
  }, [editingProduct, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload: Product = {
      id: editingProduct?.id || `prod_${Date.now()}`,
      code: editingProduct?.code || `MED-${Math.floor(100 + Math.random() * 900)}`,
      ean: ean.trim(),
      name: name.trim(),
      activePrinciple: activePrinciple.trim(),
      presentation: presentation.trim(),
      manufacturer: manufacturer.trim(),
      category,
      msRegistration: msRegistration.trim(),
      unit: 'CX',
      costPrice: Number(costPrice),
      salePrice: Number(salePrice),
      pmc: Number(pmc),
      stockMin: Number(stockMin),
      stockMax: Number(stockMax),
      currentStock: editingProduct?.currentStock || 50,
      abcCurve: costPrice * 50 > 500 ? 'A' : 'B',
      requiresPrescription: ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(category),
      farmaciaPopular: editingProduct?.farmaciaPopular || false,
      pbmEligible: true,
      ncm: '3004.90.99',
      cest: '13.004.00',
      icmsAliquot: 18,
      batches: editingProduct?.batches || [
        {
          id: `b_${Date.now()}`,
          batchNumber: `L-${Math.floor(10000 + Math.random() * 90000)}`,
          expirationDate: '2027-12-31',
          quantity: 50,
          costPrice: Number(costPrice),
          entryDate: new Date().toISOString().substring(0, 10),
          supplierId: 'sup_1'
        }
      ]
    };

    // Validação com Zod
    const validation = productSchema.safeParse(payload);
    if (!validation.success) {
      const firstIssue = validation.error.issues[0]?.message || 'Dados inválidos';
      showToast(`Validação Zod: ${firstIssue}`, 'error');
      return;
    }

    const success = onSave(payload);
    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-gradient-to-r from-teal-900 via-teal-800 to-teal-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center border border-teal-500/30">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                {editingProduct ? 'Editar Medicamento / Produto' : 'Novo Cadastro de Medicamento'}
              </h2>
              <p className="text-[11px] text-teal-200">
                Regras regulatórias ANVISA, teto de preço CMED (PMC) e rastreabilidade por lote
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-teal-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome Comercial do Produto <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Amoxicilina 500mg"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código de Barras (EAN-13) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={ean}
                onChange={(e) => setEan(e.target.value)}
                placeholder="7890000000000"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Princípio Ativo (DCB) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={activePrinciple}
                onChange={(e) => setActivePrinciple(e.target.value)}
                placeholder="Ex: Amoxicilina Tri-hidratada"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Apresentação <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={presentation}
                onChange={(e) => setPresentation(e.target.value)}
                placeholder="Ex: Caixa c/ 21 cápsulas"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fabricante / Laboratório <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="Ex: EMS S/A"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Classificação Regulamentar <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductClassification)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-medium"
              >
                <option value="generico">Genérico</option>
                <option value="similar">Similar</option>
                <option value="referencia">Referência</option>
                <option value="controlado_a1">Controlado Portaria 344 (A1)</option>
                <option value="controlado_b1">Controlado Portaria 344 (B1)</option>
                <option value="controlado_c1">Controlado Portaria 344 (C1)</option>
                <option value="antimicrobiano">Antimicrobiano (RDC 20)</option>
                <option value="mip">MIP (Isento de Prescrição)</option>
                <option value="correlato">Correlato / Perfumaria</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Registro MS / ANVISA <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={msRegistration}
                onChange={(e) => setMsRegistration(e.target.value)}
                placeholder="1.0000.0000.001-0"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>

            {/* Preços e CMED */}
            <div className="sm:col-span-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="text-xs font-bold text-slate-800">Precificação & Teto Regulatório (CMED)</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Preço de Custo (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={costPrice}
                    onChange={(e) => setCostPrice(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-teal-800 mb-1">
                    Preço de Venda PDV (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={salePrice}
                    onChange={(e) => setSalePrice(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-mono font-bold text-teal-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    PMC Teto CMED (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={pmc}
                    onChange={(e) => setPmc(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estoque Mínimo (Alerta)
              </label>
              <input
                type="number"
                min="0"
                value={stockMin}
                onChange={(e) => setStockMin(parseInt(e.target.value) || 0)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estoque Máximo
              </label>
              <input
                type="number"
                min="1"
                value={stockMax}
                onChange={(e) => setStockMax(parseInt(e.target.value) || 1)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Salvar Produto</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
