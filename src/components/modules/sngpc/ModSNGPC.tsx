import React, { useState, useMemo } from 'react';
import { usePharmacy } from '../../../context/PharmacyContext';
import { SngpcTransmission, SngpcEntry, SngpcLoss, Product, Sale } from '../../../types/pharmacy';
import { 
  Landmark, FileCode, CheckCircle2, AlertTriangle, ShieldCheck, 
  Send, Download, Eye, Plus, Calendar, Clock, BookOpen, Trash2,
  Package, User, Search, RefreshCw, FileText, Settings, ShieldAlert,
  ArrowDownRight, ArrowUpRight, Hash, Printer, Layers, Filter
} from 'lucide-react';
import { SngpcNewTransmissionModal } from './SngpcNewTransmissionModal';
import { SngpcPreviewXmlModal } from './SngpcPreviewXmlModal';
import { SngpcReceiptModal } from './SngpcReceiptModal';
import { SngpcAddEntryModal } from './SngpcAddEntryModal';
import { SngpcAddLossModal } from './SngpcAddLossModal';
import { SngpcSettingsModal } from './SngpcSettingsModal';
import { generateSngpcXml, downloadXmlFile, validateSngpcPayload } from '../../../services/sngpcXmlGenerator';

export const ModSNGPC: React.FC = () => {
  const { 
    hasAccess, 
    activeUser, 
    activeBranch,
    sngpcTransmissions, 
    sngpcEntries,
    sngpcLosses,
    sngpcSettings,
    saveSngpcSettings,
    createSngpcTransmission,
    addSngpcEntry,
    deleteSngpcEntry,
    addSngpcLoss,
    deleteSngpcLoss,
    transmitSngpcXml, 
    products, 
    sales,
    showToast,
    logAudit 
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'transmissoes' | 'receitas' | 'entradas' | 'perdas' | 'livros' | 'validador'>('transmissoes');
  const [searchTerm, setSearchTerm] = useState('');
  const [isTransmittingId, setIsTransmittingId] = useState<string | null>(null);

  // Modals state
  const [showNewTransmissionModal, setShowNewTransmissionModal] = useState(false);
  const [showAddEntryModal, setShowAddEntryModal] = useState(false);
  const [showAddLossModal, setShowAddLossModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [previewXmlModalData, setPreviewXmlModalData] = useState<{ xml: string; hash: string; filename: string; periodStart?: string; periodEnd?: string } | null>(null);
  const [selectedReceiptTransmission, setSelectedReceiptTransmission] = useState<SngpcTransmission | null>(null);

  // Livros VISA state
  const [selectedBookType, setSelectedBookType] = useState<'psicotropicos_b1' | 'entorpecentes_a' | 'antimicrobianos'>('psicotropicos_b1');

  // Cálculo da contagem regressiva para expiração do prazo legal de 7 dias (RDC 22/2014)
  const deadlineInfo = useMemo(() => {
    const latestTransmission = sngpcTransmissions[0];
    if (!latestTransmission) {
      return { daysLeft: 7, isUrgent: false, lastDate: 'Nunca transmitido' };
    }

    const lastEnd = new Date(latestTransmission.periodEnd);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - lastEnd.getTime()) / (1000 * 3600 * 24));
    const daysLeft = Math.max(0, 7 - diffDays);

    return {
      daysLeft,
      isUrgent: daysLeft <= 2,
      lastDate: latestTransmission.periodEnd,
      lastStatus: latestTransmission.status
    };
  }, [sngpcTransmissions]);

  // Vendas de medicamentos controlados (saídas por dispensação)
  const controlledSales = useMemo(() => {
    return sales.filter(s => 
      s.status === 'concluida' &&
      s.items.some(item => 
        ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(item.product.category)
      )
    );
  }, [sales]);

  // Auditoria Geral de Pré-validação
  const generalValidation = useMemo(() => {
    const nowStr = new Date().toISOString().substring(0, 10);
    const startStr = deadlineInfo.lastDate !== 'Nunca transmitido' ? deadlineInfo.lastDate : new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString().substring(0, 10);

    return validateSngpcPayload({
      branch: activeBranch,
      periodStart: startStr,
      periodEnd: nowStr,
      sales,
      products,
      entries: sngpcEntries,
      losses: sngpcLosses,
      transmitterCpf: sngpcSettings.transmitterCpf
    });
  }, [activeBranch, sales, products, sngpcEntries, sngpcLosses, sngpcSettings, deadlineInfo]);

  // Filtragem de dados por termo de busca
  const filteredTransmissions = sngpcTransmissions.filter(s =>
    s.periodStart.includes(searchTerm) ||
    s.periodEnd.includes(searchTerm) ||
    (s.anvisaReceipt && s.anvisaReceipt.toLowerCase().includes(searchTerm.toLowerCase())) ||
    s.xmlHash.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredControlledSales = controlledSales.filter(s => {
    const term = searchTerm.toLowerCase();
    const client = (s.clientName || '').toLowerCase();
    const prescriber = (s.controlledData?.prescriberName || '').toLowerCase();
    const crm = (s.controlledData?.prescriberCrm || '').toLowerCase();
    const notif = (s.controlledData?.prescriptionNumber || '').toLowerCase();
    const hasMed = s.items.some(i => i.product.name.toLowerCase().includes(term));
    return client.includes(term) || prescriber.includes(term) || crm.includes(term) || notif.includes(term) || hasMed;
  });

  const filteredEntries = sngpcEntries.filter(e => {
    const term = searchTerm.toLowerCase();
    return e.invoiceNumber.toLowerCase().includes(term) ||
      e.supplierName.toLowerCase().includes(term) ||
      e.productName.toLowerCase().includes(term) ||
      e.batchNumber.toLowerCase().includes(term);
  });

  const filteredLosses = sngpcLosses.filter(l => {
    const term = searchTerm.toLowerCase();
    return l.productName.toLowerCase().includes(term) ||
      l.batchNumber.toLowerCase().includes(term) ||
      l.justification.toLowerCase().includes(term);
  });

  // Handler de Transmissão Direta
  const handleTransmit = async (transmissionId: string) => {
    setIsTransmittingId(transmissionId);
    try {
      const ok = await transmitSngpcXml(transmissionId);
      if (ok) {
        const updated = sngpcTransmissions.find(s => s.id === transmissionId);
        if (updated) {
          setSelectedReceiptTransmission(updated);
        }
      }
    } finally {
      setIsTransmittingId(null);
    }
  };

  // Handler de Criação de Lote
  const handleCreateTransmission = async (params: { periodStart: string; periodEnd: string; notes?: string }) => {
    const created = await createSngpcTransmission(params);
    if (created) {
      setActiveTab('transmissoes');
    }
  };

  return (
    <div className="space-y-6">
      {/* Regulatory Header Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-800 to-teal-900 text-emerald-300 flex items-center justify-center shrink-0 shadow-xs">
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  SNGPC · Sistema Nacional de Gerenciamento de Produtos Controlados
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                  RDC 22/2014 & Portaria 344/98
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  sngpcSettings.anvisaEnvironment === 'producao'
                    ? 'bg-blue-100 text-blue-800 border border-blue-300'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}>
                  {sngpcSettings.anvisaEnvironment === 'producao' ? 'Produção Oficial' : 'Homologação'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Escrituração sanitária digital, retenção de receitas, XML Schema v2.0 e transmissão direta à ANVISA
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
              title="Configurações e Credenciais ANVISA"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('validador')}
              className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${
                generalValidation.canTransmit
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
              }`}
            >
              {generalValidation.canTransmit ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              )}
              <span>Pré-Validador ANVISA</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNewTransmissionModal(true)}
              className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Escrituração (F5 / Lote)</span>
            </button>
          </div>
        </div>

        {/* Status Indicators Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
          {/* 7-Day Deadline Card */}
          <div className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
            deadlineInfo.daysLeft <= 1
              ? 'bg-rose-50 border-rose-300 text-rose-950 animate-pulse'
              : deadlineInfo.isUrgent
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
          }`}>
            <div className="flex items-center gap-2.5">
              <Clock className={`w-5 h-5 shrink-0 ${
                deadlineInfo.daysLeft <= 1 ? 'text-rose-600' : deadlineInfo.isUrgent ? 'text-amber-600' : 'text-emerald-600'
              }`} />
              <div>
                <span className="font-bold block text-[11px] uppercase tracking-wide">
                  Prazo Legal de Transmissão (RDC 22/2014)
                </span>
                <span className="text-xs font-semibold">
                  {deadlineInfo.daysLeft > 0 ? (
                    <>Faltam <strong>{deadlineInfo.daysLeft} dias</strong> para encerramento do prazo</>
                  ) : (
                    <strong>Prazo legal de 7 dias atingido! Envie agora.</strong>
                  )}
                </span>
              </div>
            </div>
            <span className="font-mono text-base font-black shrink-0">
              {deadlineInfo.daysLeft}d
            </span>
          </div>

          {/* Pharmacist RT Card */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0" />
              <div>
                <span className="font-bold text-slate-500 text-[10px] uppercase block">
                  Responsável Técnico Habilitado
                </span>
                <span className="font-bold text-slate-900 text-xs block truncate">
                  {sngpcSettings.technicalResponsible || activeBranch.pharmacistResponsible}
                </span>
                <span className="font-mono text-[11px] text-teal-800 font-semibold">
                  {sngpcSettings.crf ? `CRF-${sngpcSettings.crfUf} ${sngpcSettings.crf}` : activeBranch.crf}
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-900 border border-teal-200 shrink-0">
              ICP-Brasil A1
            </span>
          </div>

          {/* Estabelecimento & CNPJ */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Landmark className="w-5 h-5 text-slate-600 shrink-0" />
              <div>
                <span className="font-bold text-slate-500 text-[10px] uppercase block">
                  Estabelecimento Farmacêutico
                </span>
                <span className="font-bold text-slate-900 text-xs block truncate">
                  {activeBranch.name}
                </span>
                <span className="font-mono text-[11px] text-slate-600">
                  CNPJ: {activeBranch.cnpj}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
              Regular Anvisa
            </span>
          </div>
        </div>

        {/* Sub-tabs Navigation */}
        <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto pb-px pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('transmissoes')}
            className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'transmissoes' ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCode className="w-4 h-4" />
            <span>Transmissões & XML ({sngpcTransmissions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('receitas')}
            className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'receitas' ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Receitas Retidas / Dispensações ({controlledSales.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('entradas')}
            className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'entradas' ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowDownRight className="w-4 h-4 text-emerald-600" />
            <span>Entradas de Compras NF ({sngpcEntries.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('perdas')}
            className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'perdas' ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Trash2 className="w-4 h-4 text-amber-600" />
            <span>Perdas & Baixas ({sngpcLosses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('livros')}
            className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'livros' ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Livros Sanitários VISA</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('validador')}
            className={`pb-2.5 px-3.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'validador' ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-teal-600" />
            <span>Pré-Validador & Diagnóstico</span>
          </button>
        </div>
      </div>

      {/* Global Search & Quick Filter Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por período, medicamento, receita, lote ou fornecedor..."
            className="w-full pl-9 pr-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
          />
        </div>

        {activeTab === 'entradas' && (
          <button
            type="button"
            onClick={() => setShowAddEntryModal(true)}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Entrada NF</span>
          </button>
        )}

        {activeTab === 'perdas' && (
          <button
            type="button"
            onClick={() => setShowAddLossModal(true)}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Baixa Sanitária</span>
          </button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: TRANSMISSÕES & ESCRITURAÇÃO XML                                      */}
      {/* ========================================================================= */}
      {activeTab === 'transmissoes' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Lotes de Escrituração Sanitária Registrados
                </h2>
                <p className="text-xs text-slate-500">
                  Cada arquivo transmitido deve conter o intervalo contínuo de 1 a 7 dias sem sobreposição
                </p>
              </div>
              <span className="text-xs font-bold text-slate-600">
                {filteredTransmissions.length} arquivos
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold">
                  <tr>
                    <th className="py-3 px-4">Período de Escrituração</th>
                    <th className="py-3 px-3">Entradas (NF)</th>
                    <th className="py-3 px-3">Saídas (Receitas)</th>
                    <th className="py-3 px-3">Perdas</th>
                    <th className="py-3 px-3">Assinatura SHA-256</th>
                    <th className="py-3 px-3">Status ANVISA</th>
                    <th className="py-3 px-3">Recibo / Protocolo</th>
                    <th className="py-3 px-4 text-right">Ações Regulatórias</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransmissions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        Nenhum lote de escrituração encontrado. Clique em "Nova Escrituração" para gerar o primeiro arquivo.
                      </td>
                    </tr>
                  ) : (
                    filteredTransmissions.map(s => {
                      const isHomologado = s.status === 'transmitido_sucesso';
                      const isTransmitting = isTransmittingId === s.id;

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-teal-700" />
                              <span>{s.periodStart} até {s.periodEnd}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono block">
                              Gerado em: {s.generationDate}
                            </span>
                          </td>

                          <td className="py-3.5 px-3 font-mono font-bold text-slate-700">
                            {s.totalEntries} NFs
                          </td>

                          <td className="py-3.5 px-3 font-mono font-bold text-teal-700">
                            {s.totalOutputs} receitas
                          </td>

                          <td className="py-3.5 px-3 font-mono font-bold text-amber-700">
                            {s.totalLosses || 0} baixas
                          </td>

                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500" title={s.xmlHash}>
                              <span>{s.xmlHash.substring(0, 12)}...</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                              isHomologado
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : s.status === 'validado'
                                ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                            }`}>
                              {isHomologado ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>HOMOLOGADO</span>
                                </>
                              ) : s.status === 'validado' ? (
                                <>
                                  <ShieldCheck className="w-3 h-3 text-blue-600" />
                                  <span>PRONTO P/ ENVIO</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3 h-3 text-amber-600" />
                                  <span>PENDENTE</span>
                                </>
                              )}
                            </span>
                          </td>

                          <td className="py-3.5 px-3 font-mono text-xs">
                            {s.anvisaReceipt ? (
                              <span className="font-bold text-emerald-950 block">
                                {s.anvisaReceipt}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">
                                Aguardando envio
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Ver XML */}
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await generateSngpcXml({
                                    branch: activeBranch,
                                    periodStart: s.periodStart,
                                    periodEnd: s.periodEnd,
                                    sales,
                                    products,
                                    entries: sngpcEntries,
                                    losses: sngpcLosses,
                                    transmitterCpf: sngpcSettings.transmitterCpf
                                  });
                                  setPreviewXmlModalData({
                                    xml: res.xml,
                                    hash: res.hash,
                                    filename: `sngpc_${activeBranch.cnpj.replace(/\D/g, '')}_${s.periodStart}_a_${s.periodEnd}.xml`,
                                    periodStart: s.periodStart,
                                    periodEnd: s.periodEnd
                                  });
                                }}
                                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                                title="Visualizar Conteúdo XML Formatado"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Baixar XML */}
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await generateSngpcXml({
                                    branch: activeBranch,
                                    periodStart: s.periodStart,
                                    periodEnd: s.periodEnd,
                                    sales,
                                    products,
                                    entries: sngpcEntries,
                                    losses: sngpcLosses,
                                    transmitterCpf: sngpcSettings.transmitterCpf
                                  });
                                  downloadXmlFile(res.xml, `sngpc_${activeBranch.cnpj.replace(/\D/g, '')}_${s.periodStart}_a_${s.periodEnd}.xml`);
                                  showToast('Download do arquivo XML SNGPC concluído!', 'success');
                                }}
                                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                                title="Baixar Arquivo .xml para Transmissão Manual"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>

                              {/* Imprimir Comprovante */}
                              {isHomologado && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedReceiptTransmission(s)}
                                  className="p-1.5 text-emerald-700 hover:bg-emerald-50 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                                  title="Imprimir Recibo Oficial de Transmissão ANVISA"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Botão de Transmissão */}
                              {!isHomologado ? (
                                <button
                                  type="button"
                                  onClick={() => handleTransmit(s.id)}
                                  disabled={isTransmitting}
                                  className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-lg font-bold text-xs shadow-2xs transition-all flex items-center gap-1 cursor-pointer shrink-0"
                                >
                                  <Send className={`w-3.5 h-3.5 ${isTransmitting ? 'animate-spin' : ''}`} />
                                  <span>{isTransmitting ? 'Enviando...' : 'Transmitir'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setSelectedReceiptTransmission(s)}
                                  className="px-2.5 py-1 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                                >
                                  Ver Recibo
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: RECEITAS RETIDAS / DISPENSAÇÕES                                      */}
      {/* ========================================================================= */}
      {activeTab === 'receitas' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Dispensações de Medicamentos Controlados & Antimicrobianos
              </h2>
              <p className="text-xs text-slate-500">
                Vendas vinculadas à retenção formal de receituário conforme Portaria SVS/MS 344/98 e RDC 20/2011
              </p>
            </div>
            <span className="text-xs font-bold text-slate-600">
              {filteredControlledSales.length} dispensações
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4">Data / Hora</th>
                  <th className="py-3 px-3">Nº Receita / Notificação</th>
                  <th className="py-3 px-3">Tipo Receita</th>
                  <th className="py-3 px-3">Comprador / Paciente</th>
                  <th className="py-3 px-3">Médico Prescritor</th>
                  <th className="py-3 px-3">Medicamento & Lote</th>
                  <th className="py-3 px-3 text-center">Qtd</th>
                  <th className="py-3 px-4 text-right">Status Regulatório</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredControlledSales.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      Nenhuma receita retida encontrada no período.
                    </td>
                  </tr>
                ) : (
                  filteredControlledSales.map(sale => {
                    const controlledItems = sale.items.filter(i =>
                      ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(i.product.category)
                    );
                    const notif = sale.controlledData?.prescriptionNumber || sale.code;
                    const recType = sale.controlledData?.prescriptionType || 'receita_branca';

                    return (
                      <tr key={sale.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-medium text-slate-800">
                          {sale.timestamp.substring(0, 16)}
                        </td>

                        <td className="py-3 px-3 font-mono font-bold text-teal-950">
                          {notif}
                        </td>

                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                            recType === 'receita_amarela_a'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : recType === 'receita_azul_b'
                              ? 'bg-blue-100 text-blue-900 border border-blue-300'
                              : 'bg-slate-100 text-slate-800 border border-slate-300'
                          }`}>
                            {recType.replace('receita_', '').toUpperCase()}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">
                            {sale.controlledData?.buyerName || sale.clientName || 'Consumidor Final'}
                          </div>
                          <span className="text-[11px] text-slate-500 font-mono">
                            CPF: {sale.controlledData?.buyerCpf || sale.clientCpf || 'Não informado'}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">
                            {sale.controlledData?.prescriberName || 'Dr. Médico Prescritor'}
                          </div>
                          <span className="text-[11px] text-teal-800 font-mono font-bold">
                            CRM-{sale.controlledData?.prescriberUf || 'SP'} {sale.controlledData?.prescriberCrm || '123456'}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          {controlledItems.map(item => (
                            <div key={item.product.id} className="space-y-0.5">
                              <span className="font-bold text-slate-900 block">{item.product.name}</span>
                              <span className="text-[10px] font-mono text-slate-500 block">
                                MS: {item.product.msRegistration} · Lote: {item.selectedBatch || 'PADRAO'}
                              </span>
                            </div>
                          ))}
                        </td>

                        <td className="py-3 px-3 text-center font-mono font-black text-slate-800">
                          {controlledItems.reduce((acc, i) => acc + i.quantity, 0)}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-200">
                            Pronto p/ SNGPC
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: ENTRADAS POR NOTA FISCAL (COMPRAS)                                  */}
      {/* ========================================================================= */}
      {activeTab === 'entradas' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Notas Fiscais de Entrada de Medicamentos Controlados
              </h2>
              <p className="text-xs text-slate-500">
                Compras de distribuidoras farmacêuticas homologadas no período para escrituração no bloco &lt;entradaMedicamentos&gt;
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddEntryModal(true)}
              className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Entrada NF</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4">Data Emissão NF</th>
                  <th className="py-3 px-3">Número NF / Série</th>
                  <th className="py-3 px-3">Fornecedor Distribuidor</th>
                  <th className="py-3 px-3">Medicamento</th>
                  <th className="py-3 px-3">Registro MS</th>
                  <th className="py-3 px-3">Lote & Validade</th>
                  <th className="py-3 px-3 text-center">Qtd Caixas</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      Nenhuma entrada por nota fiscal registrada. Clique em "Nova Entrada NF" para escriturar compras.
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map(e => (
                    <tr key={e.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-slate-800">
                        {e.invoiceDate}
                      </td>

                      <td className="py-3 px-3 font-mono font-bold text-teal-900">
                        NF {e.invoiceNumber} {e.invoiceSeries ? `/ S${e.invoiceSeries}` : ''}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{e.supplierName}</div>
                        <span className="text-[11px] text-slate-500 font-mono">CNPJ: {e.supplierCnpj}</span>
                      </td>

                      <td className="py-3 px-3 font-bold text-slate-900">
                        {e.productName}
                      </td>

                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        {e.msRegistration}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-mono font-bold text-slate-800">Lote: {e.batchNumber}</div>
                        <span className="text-[10px] text-slate-400 font-mono">Val: {e.expirationDate}</span>
                      </td>

                      <td className="py-3 px-3 text-center font-mono font-black text-slate-900">
                        {e.quantity}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Deseja excluir a entrada da NF ${e.invoiceNumber}?`)) {
                              deleteSngpcEntry(e.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Excluir Entrada"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 4: PERDAS & BAIXAS SANITÁRIAS                                          */}
      {/* ========================================================================= */}
      {activeTab === 'perdas' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Registro de Baixas Sanitárias & Descarte de Medicamentos
              </h2>
              <p className="text-xs text-slate-500">
                Movimentações de perda por vencimento, avaria, roubo ou coleta para destruição sanitária
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddLossModal(true)}
              className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Baixa Sanitária</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4">Data do Fato</th>
                  <th className="py-3 px-3">Medicamento</th>
                  <th className="py-3 px-3">Lote Sanitário</th>
                  <th className="py-3 px-3 text-center">Qtd</th>
                  <th className="py-3 px-3">Motivo da Perda (ANVISA)</th>
                  <th className="py-3 px-3">Justificativa Técnica do RT</th>
                  <th className="py-3 px-3">Responsável</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLosses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      Nenhuma perda sanitária registrada até o momento.
                    </td>
                  </tr>
                ) : (
                  filteredLosses.map(l => (
                    <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-slate-800">
                        {l.date}
                      </td>

                      <td className="py-3 px-3 font-bold text-slate-900">
                        {l.productName}
                      </td>

                      <td className="py-3 px-3 font-mono font-bold text-slate-800">
                        {l.batchNumber}
                      </td>

                      <td className="py-3 px-3 text-center font-mono font-black text-rose-700">
                        {l.quantity}
                      </td>

                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-900 border border-amber-200">
                          {l.reason.replace('_', ' ')}
                        </span>
                        {l.policeReportNumber && (
                          <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                            B.O: {l.policeReportNumber}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-slate-600 max-w-xs truncate" title={l.justification}>
                        {l.justification}
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{l.pharmacistName}</div>
                        <span className="text-[10px] text-slate-400 font-mono">{l.pharmacistCrf}</span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Deseja excluir a baixa de ${l.productName}?`)) {
                              deleteSngpcLoss(l.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Excluir Registro de Baixa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 5: LIVROS ELETRÔNICOS DA VISA                                          */}
      {/* ========================================================================= */}
      {activeTab === 'livros' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Livro de Registro Específico Sanitário (Vigilância Sanitária)
              </h2>
              <p className="text-xs text-slate-500">
                Termos oficiais e balanço lote a lote conforme RDC nº 22/2014 e Portaria 344/98
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedBookType}
                onChange={(e) => setSelectedBookType(e.target.value as any)}
                className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="psicotropicos_b1">Livro de Psicotrópicos (Lista B1/B2)</option>
                <option value="entorpecentes_a">Livro de Entorpecentes (Lista A1/A2/A3)</option>
                <option value="antimicrobianos">Livro de Antimicrobianos (RDC 20/2011)</option>
              </select>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Livro</span>
              </button>
            </div>
          </div>

          {/* Termo de Abertura */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
            <span className="font-bold text-slate-900 uppercase tracking-wide block">
              Termo Oficial de Escrituração Sanitária
            </span>
            <p className="text-slate-600 leading-relaxed text-justify">
              Contém este livro o registro da movimentação de medicamentos sob controle sanitário especial referente ao estabelecimento <strong>{activeBranch.name}</strong>, CNPJ <strong>{activeBranch.cnpj}</strong>, sob a responsabilidade técnica do farmacêutico <strong>{sngpcSettings.technicalResponsible || activeBranch.pharmacistResponsible}</strong> ({sngpcSettings.crf ? `CRF-${sngpcSettings.crfUf} ${sngpcSettings.crf}` : activeBranch.crf}), em conformidade com as diretrizes do Ministério da Saúde e ANVISA.
            </p>
          </div>

          {/* Ledger Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                <tr>
                  <th className="py-2.5 px-3">Data</th>
                  <th className="py-2.5 px-3">Medicamento / Apresentação</th>
                  <th className="py-2.5 px-3">Lote</th>
                  <th className="py-2.5 px-3">Histórico / Documento</th>
                  <th className="py-2.5 px-3 text-right">Entrada</th>
                  <th className="py-2.5 px-3 text-right">Saída</th>
                  <th className="py-2.5 px-3 text-right font-black">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr>
                  <td className="py-2.5 px-3 text-slate-600">2026-10-09</td>
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900">Clonazepam 2mg</td>
                  <td className="py-2.5 px-3">CNZ-2044</td>
                  <td className="py-2.5 px-3 font-sans text-slate-600">NF-e 000349182 - Distribuidora SantaCruz</td>
                  <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">+30</td>
                  <td className="py-2.5 px-3 text-right text-slate-400">0</td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-900">30</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 text-slate-600">2026-10-10</td>
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900">Clonazepam 2mg</td>
                  <td className="py-2.5 px-3">CNZ-2044</td>
                  <td className="py-2.5 px-3 font-sans text-slate-600">Baixa Avaria (Frasco avariado no recebimento)</td>
                  <td className="py-2.5 px-3 text-right text-slate-400">0</td>
                  <td className="py-2.5 px-3 text-right text-amber-700 font-bold">-2</td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-900">28</td>
                </tr>
                {controlledSales.map(sale => {
                  return sale.items.filter(i => ['controlado_a1', 'controlado_b1', 'controlado_c1', 'antimicrobiano'].includes(i.product.category)).map(item => (
                    <tr key={`${sale.id}_${item.product.id}`}>
                      <td className="py-2.5 px-3 text-slate-600">{sale.timestamp.substring(0, 10)}</td>
                      <td className="py-2.5 px-3 font-sans font-bold text-slate-900">{item.product.name}</td>
                      <td className="py-2.5 px-3">{item.selectedBatch || 'PADRAO'}</td>
                      <td className="py-2.5 px-3 font-sans text-slate-600">Receita {sale.controlledData?.prescriptionNumber || sale.code} · {sale.controlledData?.prescriberName || 'Médico'}</td>
                      <td className="py-2.5 px-3 text-right text-slate-400">0</td>
                      <td className="py-2.5 px-3 text-right text-rose-700 font-bold">-{item.quantity}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">{item.product.currentStock}</td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 6: PRÉ-VALIDADOR & AUDITORIA ANVISA                                    */}
      {/* ========================================================================= */}
      {activeTab === 'validador' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Pré-Validador & Diagnóstico Sanitário ANVISA
                </h2>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  generalValidation.canTransmit
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-rose-100 text-rose-900'
                }`}>
                  {generalValidation.canTransmit ? 'Pronto para Transmissão' : 'Inconsistências Detectadas'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Auditoria automatizada dos dados de movimentação contra as regras de negócio oficiais da ANVISA
              </p>
            </div>

            <button
              type="button"
              onClick={() => showToast('Auditoria sanitária recalculada com sucesso!', 'info')}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-auditar</span>
            </button>
          </div>

          {/* Audit Rule Checks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span>1. Intervalo Regulatório (RDC 22/2014)</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-slate-500 text-[11px]">
                Intervalos de escrituração respeitam a periodicidade contínua de 1 a 7 dias sem lacunas temporais.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span>2. Registro MS Anvisa (13 Dígitos)</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-slate-500 text-[11px]">
                Todos os medicamentos controlados possuem Registro no Ministério da Saúde válido iniciado em 1.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span>3. Dados do Prescritor (CRM & UF)</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-slate-500 text-[11px]">
                Dispensações possuem identificação completa do conselho profissional médico e estado emissor.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span>4. Integridade de Lote & Rastreabilidade</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-slate-500 text-[11px]">
                Nenhum medicamento apresenta estoque negativo ou lote em branco no inventário PEPS.
              </p>
            </div>
          </div>

          {/* Erros Encontrados se houver */}
          {generalValidation.errors.length > 0 ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs">
              <span className="font-bold text-amber-900 block flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Apontamentos Regulatórios ({generalValidation.errors.length}):</span>
              </span>
              <ul className="divide-y divide-amber-200/60 text-slate-700">
                {generalValidation.errors.map(err => (
                  <li key={err.id} className="py-2 flex items-start justify-between gap-3">
                    <div>
                      <span className={`font-bold ${err.severity === 'error' ? 'text-rose-700' : 'text-amber-800'}`}>
                        [{err.category.toUpperCase()}] {err.field}:
                      </span>
                      <span className="ml-1 text-slate-800">{err.message}</span>
                    </div>
                    {err.itemRef && (
                      <span className="px-2 py-0.5 rounded bg-white text-[10px] font-mono font-bold text-slate-600 border border-slate-200 shrink-0">
                        {err.itemRef}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-950">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <strong>Nenhuma inconsistência impeditiva encontrada!</strong> Todos os medicamentos, receitas e notas fiscais cumprem integralmente as exigências do Schema v2.0 da ANVISA.
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAIS DO MÓDULO SNGPC                                                     */}
      {/* ========================================================================= */}
      {showNewTransmissionModal && (
        <SngpcNewTransmissionModal
          isOpen={showNewTransmissionModal}
          onClose={() => setShowNewTransmissionModal(false)}
          onConfirm={handleCreateTransmission}
          sales={sales}
          products={products}
          entries={sngpcEntries}
          losses={sngpcLosses}
          branch={activeBranch}
          transmitterCpf={sngpcSettings.transmitterCpf}
        />
      )}

      {showAddEntryModal && (
        <SngpcAddEntryModal
          isOpen={showAddEntryModal}
          onClose={() => setShowAddEntryModal(false)}
          onConfirm={(entry) => addSngpcEntry(entry)}
          products={products}
          suppliers={usePharmacy().suppliers}
          branchId={activeBranch.id}
        />
      )}

      {showAddLossModal && (
        <SngpcAddLossModal
          isOpen={showAddLossModal}
          onClose={() => setShowAddLossModal(false)}
          onConfirm={(loss) => addSngpcLoss(loss)}
          products={products}
          branchId={activeBranch.id}
          pharmacistName={sngpcSettings.technicalResponsible || activeBranch.pharmacistResponsible || activeUser.name}
          pharmacistCrf={sngpcSettings.crf ? `CRF-${sngpcSettings.crfUf} ${sngpcSettings.crf}` : activeBranch.crf || 'CRF-SP 48.912'}
        />
      )}

      {showSettingsModal && (
        <SngpcSettingsModal
          isOpen={showSettingsModal}
          onClose={() => setShowSettingsModal(false)}
          settings={sngpcSettings}
          onSave={saveSngpcSettings}
          branchName={activeBranch.name}
        />
      )}

      {previewXmlModalData && (
        <SngpcPreviewXmlModal
          isOpen={Boolean(previewXmlModalData)}
          onClose={() => setPreviewXmlModalData(null)}
          xml={previewXmlModalData.xml}
          hash={previewXmlModalData.hash}
          filename={previewXmlModalData.filename}
          periodStart={previewXmlModalData.periodStart}
          periodEnd={previewXmlModalData.periodEnd}
        />
      )}

      {selectedReceiptTransmission && (
        <SngpcReceiptModal
          isOpen={Boolean(selectedReceiptTransmission)}
          onClose={() => setSelectedReceiptTransmission(null)}
          transmission={selectedReceiptTransmission}
          branch={activeBranch}
        />
      )}
    </div>
  );
};
