import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { Client } from '../../types/pharmacy';
import { 
  Users, MessageSquare, Award, Sparkles, Send, 
  CheckCircle2, Search, Calendar, HeartPulse
} from 'lucide-react';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';

export const Mod7CRM: React.FC = () => {
  const { 
    hasAccess, 
    clients, 
    saveClient, 
    showToast,
    logAudit 
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'recompra' | 'fidelidade' | 'campanhas' | 'lgpd'>('recompra');
  const [searchTerm, setSearchTerm] = useState('');

  if (!hasAccess('mod7_crm', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 7 - CRM & Fidelização" />;
  }

  // Find clients with continuous medications (e.g., Losartana, Metformina, Clonazepam)
  const chronicClients = clients.filter(c => (c.continuousMedications?.length || 0) > 0);

  const handleSendWhatsAppReminder = (client: Client, medName: string) => {
    logAudit('mod7_crm', 'DISPARO_WHATSAPP_RECOMPRA', `Mensagem de recompra enviada para ${client.name} (${client.phone}) - Medicamento: ${medName}`, 'low');
    showToast(`Mensagem de lembrete WhatsApp gerada com sucesso para ${client.name}!`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-pink-600 text-white rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 7 · CRM, Fidelização & Recompra WhatsApp
              </h1>
              <p className="text-xs text-slate-500">
                Engajamento de pacientes crônicos, pontuação/cashback e retenção preventiva LGPD
              </p>
            </div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 mt-6 border-b border-slate-200 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab('recompra')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'recompra' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Recompra Automática WhatsApp ({chronicClients.length})
          </button>
          <button
            onClick={() => setActiveTab('fidelidade')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'fidelidade' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Programa de Pontos & Cashback
          </button>
          <button
            onClick={() => setActiveTab('campanhas')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'campanhas' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Campanhas de Marketing & Cupons
          </button>
          <button
            onClick={() => setActiveTab('lgpd')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'lgpd' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Privacidade & LGPD Sanitária
          </button>
        </div>
      </div>

      {/* Tab 1: Recompra WhatsApp */}
      {activeTab === 'recompra' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Lembretes Ativos de Recompra para Pacientes em Tratamento Contínuo
              </h2>
              <p className="text-xs text-slate-500">
                O algoritmo prevê quando o medicamento de 30 dias está prestes a acabar para que o paciente não interrompa o tratamento.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              Alta taxa de conversão (+38%)
            </span>
          </div>

          <div className="space-y-3">
            {chronicClients.map(c => (
              <div key={c.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{c.name}</span>
                    <span className="text-[11px] font-mono text-slate-500">{c.phone}</span>
                  </div>
                  <div className="text-slate-600 flex items-center gap-1.5">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                    <span>Medicamentos Contínuos: <strong className="text-slate-800">{c.continuousMedications?.join(', ')}</strong></span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Última compra: {c.lastPurchaseDate} (Previsão de término do frasco: <strong>em 4 dias</strong>)
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleSendWhatsAppReminder(c, c.continuousMedications?.[0] || 'medicamento')}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Enviar WhatsApp Oficial
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Fidelidade */}
      {activeTab === 'fidelidade' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Regras do Programa FarmaPontos & Cashback</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-2">
              <span className="font-bold text-slate-900">Pontuação Automática no PDV:</span>
              <p className="text-slate-600">
                Cada R$ 1,00 gasto no balcão gera 1 ponto. A cada 100 pontos acumulados, o cliente pode resgatar R$ 5,00 em descontos diretamente no caixa.
              </p>
            </div>
            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-2">
              <span className="font-bold text-slate-900">Cashback Rotativo:</span>
              <p className="text-slate-600">
                3% do valor de itens de higiene, perfumaria e dermocosméticos retorna em saldo de cashback para abatimento na próxima visita.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Campanhas */}
      {activeTab === 'campanhas' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Campanhas e Encartes Ativos</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 border border-teal-200 rounded-lg bg-teal-50/50 space-y-1">
              <span className="font-bold text-teal-900">Campanha Coração em Dia (Outubro 2026)</span>
              <p className="text-teal-800">20% de desconto em monitores de pressão arterial G-Tech e Omron.</p>
            </div>
            <div className="p-4 border border-blue-200 rounded-lg bg-blue-50/50 space-y-1">
              <span className="font-bold text-blue-900">Festival de Dermocosméticos La Roche & CeraVe</span>
              <p className="text-blue-800">Compre 2 e ganhe 50% no protetor solar facial.</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: LGPD */}
      {activeTab === 'lgpd' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3 text-xs">
          <h2 className="text-sm font-bold text-slate-900">Proteção de Dados Sensíveis de Saúde (LGPD Art. 11)</h2>
          <p className="text-slate-600 leading-relaxed">
            Dados clínicos, diagnósticos e histórico de compras de medicamentos controlados são classificados como 
            <strong> Dados Sensíveis</strong> pela Lei Geral de Proteção de Dados (Lei 13.709/2018).
          </p>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-700">
            ✓ Termo de consentimento digital registrado no primeiro atendimento. Criptografia em repouso e trilha de auditoria para cada consulta aos prontuários clínicos.
          </div>
        </div>
      )}
    </div>
  );
};
