import React, { useState } from 'react';
import { 
  X, CheckCircle2, ShieldCheck, ShoppingCart, Boxes, Truck, Landmark, 
  DollarSign, Users, Stethoscope, Building2, Wrench, Smartphone, Wifi, 
  Lock, Sparkles, Copy, Printer as PrintIcon, Star, ArrowRight, FileText
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface CommercialPresentationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommercialPresentationModal: React.FC<CommercialPresentationModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyText = () => {
    const textToCopy = `🌿 FARMACORE ERP (UbjFarma) · SISTEMA DE GESTÃO FARMACÊUTICA DE ALTA PERFORMANCE

O FarmaCore é a solução definitiva em software de gestão para farmácias e drogarias independentes, redes e franquias. 100% em conformidade com as exigências da Anvisa, SEFAZ e Ministério da Saúde.

⭐ PRINCIPAIS DIFERENCIAIS:
✔ PDV Ultra-Rápido com Contingência Offline (nunca trava a venda se a internet cair)
✔ Leitor de Código de Barras USB Direto sem precisar clicar na tela
✔ Impressão Térmica ESC/POS (80mm e 58mm) com QR Code da SEFAZ
✔ Controle de Lotes PEPS/FIFO (baixa automática do lote mais próximo do vencimento)
✔ SNGPC Anvisa Oficial (Portaria 344/98 e RDC 22/2014) com Hash SHA-256
✔ Farmácia Popular & PBMs com validação matemática de CPF (módulo 11 da Receita)
✔ CRM Farmacêutico com Recompra Automática de Uso Contínuo e WhatsApp
✔ Consultório Farmacêutico Clínico (RDC 44/2009) com emissão de DSF
✔ Gestão Multiloja com BI e previsão de demanda por Inteligência Artificial
✔ Multiplataforma: Acesse pelo Computador, Celular ou Tablet (Android/iOS)
✔ Segurança Bancária: 2FA TOTP, RBAC com 7 perfis e Auditoria Imutável em Blockchain

📦 MÓDULOS INCLUÍDOS:
1. Módulo 0: Segurança, RBAC Granular & Trilha de Auditoria Forense
2. Módulo 1: Cadastros Regulatórios (CMED/PMC, MS 13 dígitos, CRM, Pacientes)
3. Módulo 2: Frente de Caixa / PDV Ágil com Cupom Térmico e Pagamentos PIX/Cartão
4. Módulo 3: Estoque PEPS, Curva ABC e Importação Automática de XML NF-e
5. Módulo 4: Compras Inteligentes & Cotação Multi-Distribuidoras
6. Módulo 5: Fiscal, NFC-e/SAT e Transmissão Homologada SNGPC
7. Módulo 6: Financeiro Completo, Contas a Pagar/Receber e DRE em Tempo Real
8. Módulo 7: CRM, Fidelidade, Cashback e Perfil de Pacientes Crônicos
9. Módulo 8: Serviços Farmacêuticos Clínicos (Pressão, Glicemia, Injetáveis, DSF)
10. Módulo 9: Gestão Multiloja & Painel Consolidado de Filiais
11. Módulo 10: Backups Automáticos em Nuvem PostgreSQL Supabase

📞 CONTATO & DEMONSTRAÇÃO COMERCIAL:
WhatsApp: (88) 99373-5166
Email: neimargomes@gmail.com

Entre em contato e agende uma demonstração prática!`;

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const modules = [
    {
      num: '0',
      title: 'Segurança & RBAC',
      desc: '7 perfis de acesso, senhas criptografadas SHA-256, 2FA TOTP e auditoria imutável.',
      icon: ShieldCheck,
      color: 'from-slate-800 to-slate-900',
      tag: 'Segurança Máxima'
    },
    {
      num: '1',
      title: 'Cadastros & CMED',
      desc: 'Catálogo de medicamentos com PMC oficial, Registro MS de 13 dígitos e CPF validado.',
      icon: FileText,
      color: 'from-teal-600 to-teal-700',
      tag: 'Regulatório Anvisa'
    },
    {
      num: '2',
      title: 'PDV Frente de Caixa',
      desc: 'Venda rápida, leitor USB automático, cupom térmico ESC/POS e contingência offline.',
      icon: ShoppingCart,
      color: 'from-blue-600 to-blue-700',
      tag: 'Alta Velocidade'
    },
    {
      num: '3',
      title: 'Estoque PEPS / FIFO',
      desc: 'Baixa primeiro o lote mais próximo do vencimento. Importação de XML de distribuidoras.',
      icon: Boxes,
      color: 'from-amber-600 to-amber-700',
      tag: 'Zero Desperdício'
    },
    {
      num: '4',
      title: 'Compras & Cotação',
      desc: 'Comparador de preços de distribuidoras, cálculo de margem e sugestão de reposição.',
      icon: Truck,
      color: 'from-indigo-600 to-indigo-700',
      tag: 'Economia Real'
    },
    {
      num: '5',
      title: 'Fiscal & SNGPC',
      desc: 'Transmissão oficial de controlados para Anvisa, NFC-e autorizada e retenção de receitas.',
      icon: Landmark,
      color: 'from-rose-600 to-rose-700',
      tag: 'Conformidade 100%'
    },
    {
      num: '6',
      title: 'Financeiro & DRE',
      desc: 'Contas a pagar/receber, conciliação de cartões, fluxo de caixa e DRE em tempo real.',
      icon: DollarSign,
      color: 'from-emerald-600 to-emerald-700',
      tag: 'Lucratividade'
    },
    {
      num: '7',
      title: 'CRM & Fidelidade',
      desc: 'Cashback, pontos, alerta de recompra no WhatsApp e acompanhamento de crônicos.',
      icon: Users,
      color: 'from-purple-600 to-purple-700',
      tag: 'Retenção de Clientes'
    },
    {
      num: '8',
      title: 'Serviços RDC 44',
      desc: 'Consultório farmacêutico: pressão, glicemia, injetáveis e emissão de DSF.',
      icon: Stethoscope,
      color: 'from-cyan-600 to-cyan-700',
      tag: 'Atenção Farmacêutica'
    },
    {
      num: '9',
      title: 'Multiloja & BI IA',
      desc: 'Gestão consolidada de filiais, transferências e previsão de demanda com IA.',
      icon: Building2,
      color: 'from-blue-700 to-indigo-800',
      tag: 'Escalabilidade'
    },
    {
      num: '10',
      title: 'Nuvem & Backups',
      desc: 'Banco Supabase PostgreSQL na nuvem com backup automático e redundância.',
      icon: Wrench,
      color: 'from-slate-700 to-slate-800',
      tag: 'Disponibilidade 24/7'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#0057b8] via-[#0066cc] to-[#16a34a] text-white flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/30">
              <Sparkles className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">FarmaCore ERP · Apresentação Comercial</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30">
                  Folder Executivo
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-0.5">
                Material completo e ilustrado para apresentação e captação de novos clientes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyText}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-semibold backdrop-blur-xs transition-colors cursor-pointer"
              title="Copiar texto para enviar por WhatsApp ou Proposta"
            >
              {copied ? <CheckCircle2 className="w-4 h-4 text-green-300" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Texto Copiado!' : 'Copiar Texto Comercial'}</span>
            </button>

            <button 
              onClick={onClose}
              className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
              title="Fechar"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-8 text-slate-700 custom-scrollbar">
          {/* Banner Hero */}
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-slate-50 via-blue-50/40 to-emerald-50/40 border border-slate-200 relative overflow-hidden">
            <div className="max-w-2xl space-y-3 relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-300">
                <Star className="w-3.5 h-3.5 fill-teal-600 text-teal-600" />
                Software Especialista no Mercado Farmacêutico Brasileiro
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                Mais Agilidade no Caixa, Menos Perdas de Estoque e 100% em Dia com a Anvisa
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                O <strong>FarmaCore (UbjFarma)</strong> foi desenvolvido especificamente para atender as particularidades da farmácia moderna: controle rigoroso de lotes e vencimentos, receitas retidas no PDV, contingência offline automática e ferramentas para fidelizar seus clientes.
              </p>
            </div>
          </div>

          {/* 4 Grandes Pilares de Venda */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
              <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Wifi className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Contingência Offline</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Sua farmácia não para. Se a internet cair, o PDV continua vendendo normalmente e sincroniza tudo com a nuvem assim que restabelecida.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <Boxes className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">PEPS / FIFO Automático</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Diga adeus a medicamentos vencendo na prateleira. O sistema prioriza e baixa sempre o lote que vence antes, protegendo seu lucro.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                <Landmark className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Anvisa SNGPC & RDC 44</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Geração do XML oficial com Hash criptográfico SHA-256 e emissão de Declaração de Serviço Farmacêutico (DSF).
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <Smartphone className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Multi-Dispositivo</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Acesse do computador da farmácia, tablet de balcão ou celular do gestor na mesma rede Wi-Fi ou pela internet segura.
              </p>
            </div>
          </div>

          {/* Grid de Módulos Detalhados */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Módulos Completos do Sistema</h3>
                <p className="text-xs text-slate-500">Tudo o que sua farmácia precisa em uma única plataforma integrada</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {modules.map((m) => {
                const Icon = m.icon;
                return (
                  <div 
                    key={m.num}
                    className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${m.color} text-white flex items-center justify-center font-bold text-xs shadow-xs`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {m.tag}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm group-hover:text-[#0057b8] transition-colors">
                        Módulo {m.num} · {m.title}
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {m.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rodapé Comercial */}
          <div className="p-6 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h4 className="font-extrabold text-base text-white">Pronto para transformar a gestão da sua farmácia?</h4>
              <p className="text-xs text-slate-300">
                Sistema rápido, moderno, seguro e com implantação simplificada em Linux Ubuntu, Windows ou Nuvem.
              </p>
              <div className="text-xs font-mono text-teal-300 pt-1 flex flex-wrap items-center gap-x-2">
                <span>WhatsApp: <strong>(88) 99373-5166</strong></span>
                <span>·</span>
                <span>Email: <strong>neimargomes@gmail.com</strong></span>
              </div>
            </div>

            <button
              onClick={handleCopyText}
              className="px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer shrink-0"
            >
              {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copiado para Apresentação!' : 'Copiar Texto Comercial'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
