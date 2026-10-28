import React, { useState } from 'react';
import { X, Copy, Download, Check, FileCode, Hash, ShieldCheck } from 'lucide-react';
import { downloadXmlFile } from '../../../services/sngpcXmlGenerator';

interface SngpcPreviewXmlModalProps {
  isOpen: boolean;
  onClose: () => void;
  xml: string;
  hash: string;
  filename: string;
  periodStart?: string;
  periodEnd?: string;
}

export const SngpcPreviewXmlModal: React.FC<SngpcPreviewXmlModalProps> = ({
  isOpen,
  onClose,
  xml,
  hash,
  filename,
  periodStart,
  periodEnd
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(xml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    downloadXmlFile(xml, filename);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Arquivo XML Oficial SNGPC · Schema v2.0
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                  RDC 22/2014
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono">
                {filename} {periodStart && periodEnd ? `(${periodStart} a ${periodEnd})` : ''}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SHA-256 Hash Banner */}
        <div className="px-5 py-3 bg-teal-50/70 border-b border-teal-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 overflow-hidden">
            <Hash className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="font-bold text-teal-900 shrink-0">Assinatura SHA-256:</span>
            <span className="font-mono text-[11px] text-teal-800 truncate" title={hash}>
              {hash}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-emerald-700 font-semibold text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Integridade Criptográfica Garantida</span>
          </div>
        </div>

        {/* XML Viewer Body */}
        <div className="p-4 flex-1 overflow-y-auto bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed select-all">
          <pre className="whitespace-pre-wrap break-all">
            {xml}
          </pre>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {xml.split('\n').length} linhas · {new Blob([xml]).size} bytes
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
              <span>{copied ? 'Copiado!' : 'Copiar XML'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Baixar Arquivo .xml</span>
            </button>

            <button
              type="button"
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
