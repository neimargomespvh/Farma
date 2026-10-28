import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { SngpcTransmission } from '../../types/pharmacy';
import { 
  Landmark, FileCode, CheckCircle2, AlertTriangle, 
  Send, ShieldAlert, Download, RefreshCw, Archive, BookOpen, Eye, Copy, X
} from 'lucide-react';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';
import { generateSngpcXml, downloadXmlFile } from '../../services/sngpcXmlGenerator';
import { ModSNGPC } from './sngpc/ModSNGPC';

export const Mod5Fiscal: React.FC = () => {
  const { 
    hasAccess, 
    activeUser, 
    activeBranch,
    sngpcTransmissions, 
    transmitSngpcXml, 
    products, 
    sales,
    showToast,
    logAudit 
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'sngpc' | 'farmacia_popular' | 'nfce_sat' | 'sped' | 'livros_visa' | 'abcfarma'>('sngpc');
  const [isUpdatingAbcFarma, setIsUpdatingAbcFarma] = useState(false);
  const [selectedBookType, setSelectedBookType] = useState<'psicotropicos_b1' | 'entorpecentes_a' | 'antimicrobianos'>('psicotropicos_b1');
  const [previewXmlModal, setPreviewXmlModal] = useState<{ xml: string; hash: string; filename: string } | null>(null);

  if (!hasAccess('mod5_fiscal', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 5 - Fiscal & Regulatório (Anvisa / SEFAZ)" />;
  }

  const canApprove = hasAccess('mod5_fiscal', 'approve');

  const handleUpdateAbcFarma = () => {
    setIsUpdatingAbcFarma(true);
    setTimeout(() => {
      setIsUpdatingAbcFarma(false);
      logAudit('mod5_fiscal', 'ATUALIZACAO_TABELA_CMED', 'Tabela de preços ABCFarma / CMED Outubro/2026 aplicada com sucesso. 10 itens atualizados.', 'medium');
      showToast('Tabela CMED / ABCFarma 2026 sincronizada! Preços Máximos ao Consumidor (PMC) atualizados.', 'success');
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-800 text-emerald-300 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 5 · Fiscal e Regulatório Sanitário
              </h1>
              <p className="text-xs text-slate-500">
                Transmissão SNGPC Anvisa (RDC 22/2014), conformidade Farmácia Popular (guarda 5 anos), NFC-e e SPED
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleUpdateAbcFarma}
              disabled={isUpdatingAbcFarma}
              className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isUpdatingAbcFarma ? 'animate-spin' : ''}`} />
              Atualizar Tabela CMED / ABCFarma
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 mt-6 border-b border-slate-200 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab('sngpc')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'sngpc' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            SNGPC Anvisa (Portaria 344)
          </button>
          <button
            onClick={() => setActiveTab('farmacia_popular')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'farmacia_popular' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            Farmácia Popular (Guarda 5 Anos)
          </button>
          <button
            onClick={() => setActiveTab('livros_visa')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'livros_visa' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Livros Vigilância Sanitária
          </button>
          <button
            onClick={() => setActiveTab('nfce_sat')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'nfce_sat' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            NFC-e / SAT SEFAZ
          </button>
          <button
            onClick={() => setActiveTab('sped')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'sped' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            SPED Fiscal (EFD ICMS/IPI)
          </button>
        </div>
      </div>

      {/* Tab 1: SNGPC Anvisa */}
      {activeTab === 'sngpc' && (
        <ModSNGPC />
      )}

      {/* Tab 2: Farmácia Popular */}
      {activeTab === 'farmacia_popular' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Arquivo Morto & Guarda Digital Farmácia Popular (5 Anos)</h2>
              <p className="text-xs text-slate-500">Conformidade com a Portaria de Consolidação GM/MS nº 5/2017</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">
              Auditado sem pendências
            </span>
          </div>

          <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-2 text-xs">
            <div className="font-semibold text-slate-900">Regras de Guarda Documental Obrigatória:</div>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li>Cupom Vinculado assinado pelo paciente ou procurador legal.</li>
              <li>Cupom Fiscal (NFC-e) correspondente à transação autorizada pelo DATASUS.</li>
              <li>Cópia da Receita Médica com carimbo e assinatura legível dentro do prazo de validade (180 dias).</li>
              <li>Documento oficial com foto e CPF do beneficiário.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Tab 3: Livros Vigilância Sanitária */}
      {activeTab === 'livros_visa' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Livro de Registro Específico (Psicotrópicos & Antimicrobianos)</h2>
            <div className="flex gap-2">
              <button 
                onClick={() => showToast('Livro gerado e pronto para encadernação e visto da VISA local!', 'success')}
                className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Gerar Termo de Abertura / Encerramento
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setSelectedBookType('psicotropicos_b1')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                selectedBookType === 'psicotropicos_b1' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-700'
              }`}
            >
              Lista B1 (Psicotrópicos / Receita Azul)
            </button>
            <button
              onClick={() => setSelectedBookType('entorpecentes_a')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                selectedBookType === 'entorpecentes_a' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-700'
              }`}
            >
              Lista A1/A3 (Entorpecentes / Receita Amarela)
            </button>
            <button
              onClick={() => setSelectedBookType('antimicrobianos')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                selectedBookType === 'antimicrobianos' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-700'
              }`}
            >
              Antimicrobianos (RDC 20/2011)
            </button>
          </div>

          <div className="p-4 border border-slate-200 rounded-lg text-xs space-y-2">
            <div className="font-bold text-slate-900">Termo de Escrituração Sanitária:</div>
            <p className="text-slate-600">
              Estabelecimento Farmacêutico devidamente licenciado sob AF nº 7.41298-2. Todos os lançamentos de entrada e saída encontram-se escriturados digitalmente sob responsabilidade técnica de <strong className="text-slate-900">Dr. Carlos Eduardo Menezes (CRF-SP 48.912)</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Tab 4: NFC-e SEFAZ */}
      {activeTab === 'nfce_sat' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Monitoramento Fiscal NFC-e (Modelo 65) / SAT SP</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 border border-emerald-200 bg-emerald-50/50 rounded-lg">
              <span className="font-bold text-emerald-900 block">Status SEFAZ-SP</span>
              <span className="text-emerald-700 font-semibold text-sm mt-1 block">100% Operacional</span>
              <span className="text-[10px] text-slate-500 mt-1 block">Tempo de resposta: 210ms</span>
            </div>
            <div className="p-4 border border-slate-200 bg-slate-50 rounded-lg">
              <span className="font-bold text-slate-900 block">Regime Tributário</span>
              <span className="text-slate-700 font-semibold text-sm mt-1 block">Simples Nacional (CRT 1)</span>
              <span className="text-[10px] text-slate-500 mt-1 block">Substituição Tributária (ICMS ST)</span>
            </div>
            <div className="p-4 border border-slate-200 bg-slate-50 rounded-lg">
              <span className="font-bold text-slate-900 block">Certificado Digital</span>
              <span className="text-slate-700 font-semibold text-sm mt-1 block">A1 ICP-Brasil</span>
              <span className="text-[10px] text-emerald-700 mt-1 block">Válido até 31/12/2027</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: SPED Fiscal */}
      {activeTab === 'sped' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Geração de Arquivo SPED Fiscal (EFD ICMS/IPI)</h2>
          <p className="text-xs text-slate-500">
            Exportação oficial contendo Bloco 0 (Abertura), Bloco C (Documentos Fiscais NFC-e/NF-e), Bloco H (Inventário Físico Anual) e Bloco 1.
          </p>
          <div className="flex justify-end">
            <button
              onClick={() => showToast('Arquivo SPED EFD ICMS/IPI gerado no layout PVA versão 019!', 'success')}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar Arquivo TXT PVA SPED
            </button>
          </div>
        </div>
      )}

      {/* Modal: Visualizador e Validador de XML SNGPC Anvisa */}
      {previewXmlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in-95 my-8">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-teal-400" />
                <div>
                  <h3 className="text-sm font-bold">Arquivo XML SNGPC Anvisa (RDC nº 22/2014)</h3>
                  <p className="text-[11px] text-slate-400 font-mono">Hash SHA-256: {previewXmlModal.hash}</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewXmlModal(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3 bg-slate-50">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Prévia do Arquivo Gerado:</span>
                <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                  ✓ Schema 2.0 Válido
                </span>
              </div>
              <pre className="p-3 bg-slate-950 text-emerald-400 font-mono text-[11px] rounded-xl overflow-x-auto max-h-[50vh] border border-slate-800 leading-relaxed select-all">
                {previewXmlModal.xml}
              </pre>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(previewXmlModal.xml);
                  showToast('Conteúdo XML copiado para a área de transferência!', 'success');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50 font-medium transition-colors"
              >
                <Copy className="w-4 h-4 text-slate-500" />
                Copiar XML
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewXmlModal(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Fechar
                </button>
                <button
                  onClick={() => {
                    downloadXmlFile(previewXmlModal.xml, previewXmlModal.filename);
                    showToast('Download do XML SNGPC concluído!', 'success');
                  }}
                  className="flex items-center gap-1.5 px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Baixar Arquivo XML
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
