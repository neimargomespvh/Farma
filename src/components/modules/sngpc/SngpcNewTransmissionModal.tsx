import React, { useState, useMemo } from 'react';
import { X, Calendar, AlertTriangle, CheckCircle2, ShieldCheck, Sparkles, Send, FileCode } from 'lucide-react';
import { Sale, Product, SngpcEntry, SngpcLoss } from '../../../types/pharmacy';
import { validateSngpcPayload } from '../../../services/sngpcXmlGenerator';

interface SngpcNewTransmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (params: { periodStart: string; periodEnd: string; notes?: string }) => Promise<void>;
  sales: Sale[];
  products: Product[];
  entries: SngpcEntry[];
  losses: SngpcLoss[];
  branch: any;
  transmitterCpf: string;
}

export const SngpcNewTransmissionModal: React.FC<SngpcNewTransmissionModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  sales,
  products,
  entries,
  losses,
  branch,
  transmitterCpf
}) => {
  // Datas padrão: últimos 7 dias corridos
  const todayStr = new Date().toISOString().substring(0, 10);
  const sevenDaysAgoStr = new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString().substring(0, 10);

  const [periodStart, setPeriodStart] = useState<string>(sevenDaysAgoStr);
  const [periodEnd, setPeriodEnd] = useState<string>(todayStr);
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Validação e contagem em tempo real
  const preview = useMemo(() => {
    if (!periodStart || !periodEnd) return null;

    const dStart = new Date(periodStart);
    const dEnd = new Date(periodEnd);
    const diffTime = dEnd.getTime() - dStart.getTime();
    const periodDays = Math.ceil(diffTime / (1000 * 3600 * 24)) + 1;

    const controlledSales = sales.filter(s => {
      const sDate = s.timestamp.substring(0, 10);
      const inRange = sDate >= periodStart && sDate <= periodEnd;
      return inRange && s.status === 'concluida' && s.items.some(item =>
        ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(item.product.category)
      );
    });

    const totalDispensations = controlledSales.reduce((acc, s) => {
      return acc + s.items.filter(item =>
        ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(item.product.category)
      ).length;
    }, 0);

    const relevantEntries = entries.filter(e => e.invoiceDate >= periodStart && e.invoiceDate <= periodEnd);
    const relevantLosses = losses.filter(l => l.date >= periodStart && l.date <= periodEnd);

    // Executa o pré-validador sanitário
    const validation = validateSngpcPayload({
      branch,
      periodStart,
      periodEnd,
      sales,
      products,
      entries: relevantEntries,
      losses: relevantLosses,
      transmitterCpf
    });

    return {
      periodDays,
      isValidRange: periodDays >= 1 && periodDays <= 7 && dStart <= dEnd,
      controlledSalesCount: controlledSales.length,
      totalDispensations,
      entriesCount: relevantEntries.length,
      lossesCount: relevantLosses.length,
      validation
    };
  }, [periodStart, periodEnd, sales, products, entries, losses, branch, transmitterCpf]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview || !preview.isValidRange) return;

    setIsSubmitting(true);
    try {
      await onConfirm({ periodStart, periodEnd, notes });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const setShortcutPeriod = (daysBack: number, duration: number) => {
    const end = new Date(Date.now() - daysBack * 24 * 3600 * 1000);
    const start = new Date(end.getTime() - (duration - 1) * 24 * 3600 * 1000);
    setPeriodStart(start.toISOString().substring(0, 10));
    setPeriodEnd(end.toISOString().substring(0, 10));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Gerar Novo Lote de Escrituração SNGPC
              </h3>
              <p className="text-xs text-slate-500">
                Selecione o intervalo de datas conforme exigência da RDC nº 22/2014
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Quick Period Buttons */}
          <div>
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wide block mb-1.5">
              Atalhos Rápidos de Período Regulatório:
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setShortcutPeriod(0, 7)}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50 text-slate-700 transition-colors cursor-pointer"
              >
                Últimos 7 dias
              </button>
              <button
                type="button"
                onClick={() => setShortcutPeriod(7, 7)}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50 text-slate-700 transition-colors cursor-pointer"
              >
                Semana Anterior
              </button>
              <button
                type="button"
                onClick={() => setShortcutPeriod(0, 3)}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50 text-slate-700 transition-colors cursor-pointer"
              >
                Últimos 3 dias
              </button>
            </div>
          </div>

          {/* Date Range Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Data Inicial (Início da Escrituração) *
              </label>
              <input
                type="date"
                required
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Data Final (Fim da Escrituração) *
              </label>
              <input
                type="date"
                required
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
              />
            </div>
          </div>

          {/* Validation Notice */}
          {preview && (
            <div className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
              preview.isValidRange
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-950'
            }`}>
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5">
                  {preview.isValidRange ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  )}
                  <span>Intervalo selecionado: <strong>{preview.periodDays} dias corridos</strong></span>
                </span>
                <span className="text-[11px] font-mono">
                  {preview.isValidRange ? 'PERÍODO VÁLIDO PELA ANVISA' : 'INTERVALO INVÁLIDO'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                A RDC nº 22/2014 estabelece que cada arquivo SNGPC transmitido deve compreender um intervalo de <strong>1 a 7 dias consecutivos</strong>.
              </p>
            </div>
          )}

          {/* Real-time Movement Preview */}
          {preview && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide block">
                Movimentações Identificadas no Período:
              </span>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <span className="text-slate-500 text-[10px] block">Entradas NF</span>
                  <span className="font-mono font-bold text-sm text-slate-800">{preview.entriesCount}</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <span className="text-slate-500 text-[10px] block">Receitas Retidas</span>
                  <span className="font-mono font-bold text-sm text-teal-700">{preview.totalDispensations}</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <span className="text-slate-500 text-[10px] block">Perdas / Baixas</span>
                  <span className="font-mono font-bold text-sm text-amber-700">{preview.lossesCount}</span>
                </div>
              </div>

              {preview.validation.errors.length > 0 && (
                <div className="pt-2 border-t border-slate-200 text-[11px] space-y-1">
                  <span className="font-bold text-amber-800 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Avisos do Pré-validador ({preview.validation.errors.length}):</span>
                  </span>
                  <ul className="list-disc list-inside text-slate-600 space-y-0.5 max-h-24 overflow-y-auto">
                    {preview.validation.errors.map(err => (
                      <li key={err.id} className={err.severity === 'error' ? 'text-rose-700 font-semibold' : ''}>
                        {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Observações Regulatórias (Opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Lote semanal ordinário de psicotrópicos e antibióticos..."
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !preview?.isValidRange}
              className="px-4 py-2 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode className="w-4 h-4" />
              <span>{isSubmitting ? 'Gerando Escrituração...' : 'Gerar Escrituração XML'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
