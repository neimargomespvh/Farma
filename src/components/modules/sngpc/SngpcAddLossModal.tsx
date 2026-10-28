import React, { useState } from 'react';
import { X, Trash2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { Product, SngpcLoss } from '../../../types/pharmacy';

interface SngpcAddLossModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (loss: Omit<SngpcLoss, 'id'>) => void;
  products: Product[];
  branchId: string;
  pharmacistName: string;
  pharmacistCrf: string;
}

export const SngpcAddLossModal: React.FC<SngpcAddLossModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  products,
  branchId,
  pharmacistName,
  pharmacistCrf
}) => {
  const controlledProducts = products.filter(p =>
    ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(p.category)
  );

  const [selectedProductId, setSelectedProductId] = useState<string>(controlledProducts[0]?.id || '');
  const [batchNumber, setBatchNumber] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState<SngpcLoss['reason']>('vencimento');
  const [date, setDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [policeReportNumber, setPoliceReportNumber] = useState<string>('');
  const [justification, setJustification] = useState<string>('');

  if (!isOpen) return null;

  const selectedProduct = products.find(p => p.id === selectedProductId) || controlledProducts[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !batchNumber || quantity <= 0 || !justification) return;

    onConfirm({
      branchId,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      msRegistration: selectedProduct.msRegistration,
      batchNumber: batchNumber.trim().toUpperCase(),
      quantity,
      reason,
      date,
      policeReportNumber: reason === 'furto_roubo' ? policeReportNumber : undefined,
      justification: justification.trim(),
      pharmacistName,
      pharmacistCrf
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-amber-500/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Registrar Baixa / Perda Sanitária (SNGPC)
              </h3>
              <p className="text-xs text-slate-500">
                Descarte, incineração, quebra ou perda de medicamento controlado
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
          {/* Medicamento */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              Medicamento Controlado *
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                const p = products.find(prod => prod.id === e.target.value);
                if (p?.batches[0]) {
                  setBatchNumber(p.batches[0].batchNumber);
                }
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
            >
              {controlledProducts.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} · MS: {p.msRegistration} (Estoque: {p.currentStock} un)
                </option>
              ))}
            </select>
          </div>

          {/* Lote e Data */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Lote Sanitário *
              </label>
              <input
                type="text"
                required
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                placeholder="Ex: CNZ-2044"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono uppercase"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Data do Fato / Baixa *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
              />
            </div>
          </div>

          {/* Motivo e Quantidade */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Motivo da Perda (ANVISA) *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as SngpcLoss['reason'])}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
              >
                <option value="vencimento">1 - Vencimento do Prazo de Validade</option>
                <option value="avaria">2 - Avaria / Quebra Física</option>
                <option value="coleta_controle_qualidade">3 - Coleta Controle de Qualidade</option>
                <option value="perda_processo">4 - Perda no Processo</option>
                <option value="furto_roubo">5 - Furto / Roubo (com B.O.)</option>
                <option value="apreensao_sanitaria">6 - Apreensão Sanitária / VISA</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Quantidade a Baixar *
              </label>
              <input
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono font-bold"
              />
            </div>
          </div>

          {/* Se Furto/Roubo, pede Boletim de Ocorrência */}
          {reason === 'furto_roubo' && (
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Número do Boletim de Ocorrência Policial (B.O.) *
              </label>
              <input
                type="text"
                required
                value={policeReportNumber}
                onChange={(e) => setPoliceReportNumber(e.target.value)}
                placeholder="Ex: BO-2026-99412/01 - 14º DP"
                className="w-full px-3 py-2 rounded-xl border border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono font-bold"
              />
            </div>
          )}

          {/* Justificativa */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              Justificativa Técnica Sanitária do Farmacêutico RT *
            </label>
            <textarea
              required
              rows={3}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Descreva detalhadamente a ocorrência para anexação ao Termo de Baixa Sanitária..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none font-medium"
            />
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 text-[11px] text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Atenção Sanitária:</strong> A baixa de medicamentos controlados gera evento irreversível na escrituração do SNGPC. O estoque físico será deduzido e o termo assinado digitalmente pelo RT {pharmacistName} ({pharmacistCrf}).
            </div>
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
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Confirmar Baixa Sanitária</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
