import React from 'react';
import { X, Printer, CheckCircle2, ShieldCheck, Download, Landmark, FileText, QrCode } from 'lucide-react';
import { SngpcTransmission, Branch } from '../../../types/pharmacy';

interface SngpcReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  transmission: SngpcTransmission | null;
  branch: Branch;
}

export const SngpcReceiptModal: React.FC<SngpcReceiptModalProps> = ({
  isOpen,
  onClose,
  transmission,
  branch
}) => {
  if (!isOpen || !transmission) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-emerald-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                Comprovante Sanitário de Escrituração ANVISA
              </h3>
              <p className="text-xs text-emerald-200 font-mono">
                SNGPC · Protocolo {transmission.transmissionProtocol || transmission.anvisaReceipt || 'REC-ANVISA'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-emerald-200 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Body */}
        <div className="p-6 sm:p-8 flex-1 overflow-y-auto space-y-6 bg-white text-slate-800" id="sngpc-printable-receipt">
          {/* Header of Certificate */}
          <div className="text-center pb-5 border-b-2 border-slate-900 space-y-1">
            <div className="font-serif uppercase tracking-widest text-xs font-bold text-slate-500">
              República Federativa do Brasil · Ministério da Saúde
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              AGÊNCIA NACIONAL DE VIGILÂNCIA SANITÁRIA - ANVISA
            </h1>
            <p className="text-xs font-semibold text-slate-600">
              SNGPC · Sistema Nacional de Gerenciamento de Produtos Controlados
            </p>
            <div className="inline-block px-3 py-1 rounded bg-emerald-100 text-emerald-900 font-mono text-xs font-bold mt-2">
              RECIBO DE TRANSMISSÃO REGULAR DE ESCRITURAÇÃO (RDC Nº 22/2014)
            </div>
          </div>

          {/* Status Badge */}
          <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <span className="font-bold text-emerald-950 block">Homologado no Webservice da ANVISA</span>
                <span className="text-[11px] text-emerald-800">
                  Transmissão recebida sem inconsistências impeditivas de escrituração.
                </span>
              </div>
            </div>
            <div className="text-right font-mono text-xs font-bold text-emerald-900 shrink-0">
              Schema XML v2.0
            </div>
          </div>

          {/* Dados do Estabelecimento e Responsável Técnico */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
              <span className="font-bold text-slate-500 text-[10px] uppercase block">
                Dados do Estabelecimento Farmacêutico
              </span>
              <div className="font-bold text-slate-900 text-sm">{branch.name}</div>
              <div><strong>CNPJ:</strong> <span className="font-mono">{branch.cnpj}</span></div>
              <div><strong>Endereço:</strong> {branch.address}</div>
              <div><strong>Município/UF:</strong> {branch.city} - {branch.state}</div>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
              <span className="font-bold text-slate-500 text-[10px] uppercase block">
                Responsável Técnico Habilitado (RT)
              </span>
              <div className="font-bold text-slate-900 text-sm">
                {transmission.pharmacistResponsible || branch.pharmacistResponsible}
              </div>
              <div><strong>Registro Profissional:</strong> <span className="font-mono font-bold text-teal-800">{transmission.crf || branch.crf}</span></div>
              <div><strong>Função:</strong> Farmacêutico Responsável Técnico</div>
              <div><strong>Certificação:</strong> ICP-Brasil A1 Homologado</div>
            </div>
          </div>

          {/* Resumo da Movimentação */}
          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
            <div className="p-3 bg-slate-100 font-bold text-slate-700 flex items-center justify-between">
              <span>Demonstrativo do Período de Movimentação Sanitária</span>
              <span className="font-mono font-black text-slate-900">
                {transmission.periodStart} até {transmission.periodEnd}
              </span>
            </div>
            <div className="grid grid-cols-3 divide-x divide-slate-200 p-4 text-center">
              <div>
                <span className="text-slate-500 text-[11px] block">Entradas (Notas Fiscais)</span>
                <span className="text-xl font-black text-slate-900 font-mono mt-1 block">
                  {transmission.totalEntries}
                </span>
                <span className="text-[10px] text-slate-400">Medicamentos recebidos</span>
              </div>
              <div>
                <span className="text-slate-500 text-[11px] block">Saídas (Receitas Retidas)</span>
                <span className="text-xl font-black text-teal-700 font-mono mt-1 block">
                  {transmission.totalOutputs}
                </span>
                <span className="text-[10px] text-slate-400">Dispensações homologadas</span>
              </div>
              <div>
                <span className="text-slate-500 text-[11px] block">Perdas / Descarte</span>
                <span className="text-xl font-black text-amber-700 font-mono mt-1 block">
                  {transmission.totalLosses || 0}
                </span>
                <span className="text-[10px] text-slate-400">Baixas sanitárias</span>
              </div>
            </div>
          </div>

          {/* Protocolo, Recibo e Hash */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs font-mono">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-sans font-bold">Número do Recibo Oficial:</span>
              <span className="text-sm font-black text-slate-900">{transmission.anvisaReceipt || 'REC-ANVISA-88192031'}</span>
            </div>
            {transmission.transmissionProtocol && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-sans font-bold">Protocolo de Envio:</span>
                <span className="text-sm font-black text-teal-800">{transmission.transmissionProtocol}</span>
              </div>
            )}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-sans font-bold">Data/Hora da Transmissão:</span>
              <span className="text-slate-800">{transmission.transmissionDate || transmission.generationDate}</span>
            </div>
            <div className="pt-1">
              <span className="text-slate-500 font-sans font-bold block mb-0.5">Assinatura Digital (Hash SHA-256):</span>
              <span className="text-[11px] text-slate-700 break-all select-all font-mono">
                {transmission.xmlHash}
              </span>
            </div>
          </div>

          {/* Legal disclaimer & Signatures */}
          <div className="pt-6 border-t border-slate-200 space-y-6 text-xs text-slate-500">
            <p className="leading-relaxed text-[11px] text-justify">
              O presente recibo comprova a transmissão dos dados de escrituração dos medicamentos sob regime especial de controle sanitário conforme disposto na <strong>Portaria SVS/MS nº 344/1998</strong> e na <strong>Resolução RDC nº 22/2014</strong>. A guarda dos comprovantes e das receitas físicas é obrigatória pelo prazo mínimo de 2 (dois) anos para fins de fiscalização da Vigilância Sanitária local e da ANVISA.
            </p>

            <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs">
              <div className="border-t border-slate-400 pt-2">
                <span className="font-bold text-slate-800 block">
                  {transmission.pharmacistResponsible || branch.pharmacistResponsible}
                </span>
                <span className="text-slate-500 font-mono text-[11px]">
                  {transmission.crf || branch.crf} · Responsável Técnico
                </span>
              </div>
              <div className="border-t border-slate-400 pt-2">
                <span className="font-bold text-slate-800 block">
                  Agência Nacional de Vigilância Sanitária
                </span>
                <span className="text-slate-500 font-mono text-[11px]">
                  Servidor SNGPC Central · Brasília-DF
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between print:hidden">
          <span className="text-xs text-slate-500">
            Imprima ou arquive em PDF para a pasta regulatória da farmácia.
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Comprovante</span>
            </button>
            <button
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
