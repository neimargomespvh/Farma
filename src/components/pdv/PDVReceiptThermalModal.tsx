import React, { useState } from 'react';
import { Sale, Branch } from '../../types/pharmacy';
import { Printer, CheckCircle2, QrCode, X, Copy, ExternalLink } from 'lucide-react';

interface PDVReceiptThermalModalProps {
  sale: Sale;
  branch: Branch;
  onClose: () => void;
}

export const PDVReceiptThermalModal: React.FC<PDVReceiptThermalModalProps> = ({
  sale,
  branch,
  onClose
}) => {
  const [paperWidth, setPaperWidth] = useState<'80mm' | '58mm'>('80mm');
  const [copiedKey, setCopiedKey] = useState(false);

  const formatKey = (key?: string) => {
    if (!key) return '';
    return key.replace(/(\d{4})/g, '$1 ').trim();
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyKey = () => {
    if (sale.nfceAccessKey) {
      navigator.clipboard.writeText(sale.nfceAccessKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  // Tributos aproximados IBPT (Lei 12.741/2012)
  const approxTaxes = (sale.total * 0.3145).toFixed(2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 my-8">
        {/* Top Controls */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-teal-400" />
            <div>
              <h3 className="text-sm font-bold">Cupom Fiscal Eletrônico (NFC-e)</h3>
              <p className="text-[11px] text-slate-400">Emissão Homologada SEFAZ / Danfe SAT</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-slate-800 rounded-lg p-0.5 flex text-xs">
              <button
                onClick={() => setPaperWidth('80mm')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  paperWidth === '80mm' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                80mm
              </button>
              <button
                onClick={() => setPaperWidth('58mm')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  paperWidth === '58mm' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                58mm
              </button>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Thermal Receipt Paper Container */}
        <div className="p-6 bg-slate-100 flex justify-center max-h-[70vh] overflow-y-auto">
          <div 
            className={`bg-[#fffef7] text-black font-mono text-[11px] p-4 shadow-md border border-slate-300 rounded-sm leading-tight select-text ${
              paperWidth === '80mm' ? 'w-[360px]' : 'w-[280px]'
            }`}
          >
            {/* Header */}
            <div className="text-center border-b border-dashed border-slate-400 pb-3 space-y-1">
              <p className="font-bold text-xs uppercase tracking-wide">{branch.name}</p>
              <p>CNPJ: {branch.cnpj}</p>
              <p>{branch.address}, {branch.city} - {branch.state}</p>
              <p>Resp. Técnico: {branch.pharmacistResponsible} ({branch.crf})</p>
              <div className="pt-1 font-bold text-[10px] text-slate-700">
                DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA (NFC-e)
              </div>
            </div>

            {/* Items Table */}
            <div className="py-2 border-b border-dashed border-slate-400 space-y-1.5">
              <div className="flex justify-between font-bold text-[10px] pb-1 border-b border-slate-200">
                <span>ITEM CÓDIGO DESCRIÇÃO</span>
                <span>TOTAL</span>
              </div>
              {sale.items.map((item, idx) => (
                <div key={idx} className="space-y-0.5 text-[10px]">
                  <div className="flex justify-between font-medium">
                    <span className="truncate pr-2">{idx + 1}. {item.product.name}</span>
                    <span>R$ {item.total.toFixed(2)}</span>
                  </div>
                  <div className="text-[9px] text-slate-600 flex justify-between">
                    <span>{item.quantity} UN x R$ {item.unitPrice.toFixed(2)} (Lote: {item.selectedBatch || 'PADRAO'})</span>
                    {item.discount > 0 && <span className="text-emerald-700">-R$ {item.discount.toFixed(2)}</span>}
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="py-2 border-b border-dashed border-slate-400 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>QTD. TOTAL DE ITENS:</span>
                <span className="font-bold">{sale.items.reduce((acc, i) => acc + i.quantity, 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>SUBTOTAL:</span>
                <span>R$ {sale.subtotal.toFixed(2)}</span>
              </div>
              {sale.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>DESCONTO:</span>
                  <span>-R$ {sale.discountTotal.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold pt-1 border-t border-slate-300">
                <span>TOTAL A PAGAR:</span>
                <span>R$ {sale.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] pt-1 capitalize">
                <span>FORMA DE PAGAMENTO:</span>
                <span className="font-semibold">{sale.paymentMethod.replace('_', ' ')}</span>
              </div>
              {sale.paymentDetails?.change && sale.paymentDetails.change > 0 && (
                <div className="flex justify-between text-[11px]">
                  <span>TROCO:</span>
                  <span className="font-semibold">R$ {sale.paymentDetails.change.toFixed(2)}</span>
                </div>
              )}
            </div>

            {/* Consumer Info */}
            <div className="py-2 border-b border-dashed border-slate-400 text-[10px] space-y-0.5">
              <p className="font-bold">CONSUMIDOR:</p>
              <p>Nome: {sale.clientName || 'Consumidor Final não identificado'}</p>
              {sale.clientCpf && <p>CPF: {sale.clientCpf}</p>}
            </div>

            {/* Fiscal NFC-e Access Key & QR Code */}
            <div className="py-3 text-center space-y-2">
              <div className="text-[10px] space-y-0.5">
                <p className="font-bold">NÚMERO DA NFC-e: {sale.nfceNumber || '000001'} · SÉRIE: 001</p>
                <p>EMISSÃO: {sale.timestamp} · VIA CONSUMIDOR</p>
                <p className="font-bold pt-1">CHAVE DE ACESSO:</p>
                <p className="font-mono text-[9px] break-all tracking-wider text-slate-800 bg-slate-100 p-1 rounded border">
                  {formatKey(sale.nfceAccessKey)}
                </p>
              </div>

              {/* Simulated QR Code Canvas */}
              <div className="inline-block p-2 bg-white border border-slate-300 rounded shadow-xs">
                <div className="w-24 h-24 bg-slate-900 mx-auto flex items-center justify-center text-white text-[9px] relative overflow-hidden rounded-xs">
                  <QrCode className="w-20 h-20 text-white opacity-90" />
                </div>
                <p className="text-[8px] text-slate-500 pt-1">Consulta via leitor de QR Code</p>
              </div>

              <div className="text-[8px] text-slate-500 space-y-0.5 pt-1">
                <p>Tributos Totais Incidentes (Lei Federal 12.741/2012): R$ {approxTaxes}</p>
                <p>Protocolo de Autorização SEFAZ: 135260098492019</p>
                <p>FarmaCore ERP - Sistema Homologado para Farmácias & Drogarias</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={handleCopyKey}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {copiedKey ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copiedKey ? 'Chave copiada!' : 'Copiar Chave de 44 Dígitos'}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Fechar
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              Imprimir Cupom Térmico
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
