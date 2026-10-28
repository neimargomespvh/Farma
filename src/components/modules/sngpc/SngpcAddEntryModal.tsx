import React, { useState } from 'react';
import { X, Plus, PackagePlus, FileSpreadsheet, Building2, Calendar, Tag } from 'lucide-react';
import { Product, Supplier, SngpcEntry } from '../../../types/pharmacy';

interface SngpcAddEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (entry: Omit<SngpcEntry, 'id' | 'receivedAt'>) => void;
  products: Product[];
  suppliers: Supplier[];
  branchId: string;
}

export const SngpcAddEntryModal: React.FC<SngpcAddEntryModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  products,
  suppliers,
  branchId
}) => {
  // Apenas medicamentos controlados e antimicrobianos
  const controlledProducts = products.filter(p =>
    ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(p.category)
  );

  const [selectedProductId, setSelectedProductId] = useState<string>(controlledProducts[0]?.id || '');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id || '');
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');
  const [invoiceSeries, setInvoiceSeries] = useState<string>('1');
  const [invoiceDate, setInvoiceDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [batchNumber, setBatchNumber] = useState<string>('');
  const [expirationDate, setExpirationDate] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(10);

  if (!isOpen) return null;

  const selectedProduct = products.find(p => p.id === selectedProductId) || controlledProducts[0];
  const selectedSupplier = suppliers.find(s => s.id === selectedSupplierId) || suppliers[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !selectedSupplier || !invoiceNumber || !batchNumber || !expirationDate) return;

    onConfirm({
      branchId,
      invoiceNumber: invoiceNumber.trim(),
      invoiceSeries: invoiceSeries.trim(),
      invoiceDate,
      supplierCnpj: selectedSupplier.cnpj,
      supplierName: selectedSupplier.name,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      msRegistration: selectedProduct.msRegistration,
      batchNumber: batchNumber.trim().toUpperCase(),
      expirationDate,
      quantity
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Registrar Entrada de Nota Fiscal (SNGPC)
              </h3>
              <p className="text-xs text-slate-500">
                Escrituração de compras de controlados (Portaria 344/98 e RDC 22/2014)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          {/* Fornecedor Distribuidor */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              Fornecedor Distribuidor *
            </label>
            <select
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
            >
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} (CNPJ: {s.cnpj})
                </option>
              ))}
            </select>
          </div>

          {/* Dados da NF */}
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="font-bold text-slate-700 block mb-1">
                Número da Nota Fiscal *
              </label>
              <input
                type="text"
                required
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="Ex: 000349182"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Série NF
              </label>
              <input
                type="text"
                value={invoiceSeries}
                onChange={(e) => setInvoiceSeries(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              Data de Emissão da NF *
            </label>
            <input
              type="date"
              required
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
            />
          </div>

          {/* Medicamento Controlado */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              Medicamento Controlado / Antimicrobiano *
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
            >
              {controlledProducts.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} · MS: {p.msRegistration} ({p.category.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          {/* Lote e Validade */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Número do Lote do Fabricante *
              </label>
              <input
                type="text"
                required
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                placeholder="Ex: CNZ-9941"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono uppercase"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Data de Validade *
              </label>
              <input
                type="date"
                required
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
              />
            </div>
          </div>

          {/* Quantidade */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              Quantidade de Caixas Recebidas *
            </label>
            <input
              type="number"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value) || 1)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono font-bold text-sm"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Entrada</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
