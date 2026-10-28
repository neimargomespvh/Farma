import React from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { ModuleId } from '../../types/pharmacy';
import { BrandLogo } from '../common/BrandLogo';
import { DashboardAnalyticsSection } from './dashboard/DashboardAnalyticsSection';
import { 
  ShoppingCart, Boxes, Landmark, Stethoscope, Truck, 
  DollarSign, Users, ShieldCheck, ArrowRight, AlertTriangle, 
  CheckCircle2, Clock, Activity, Building2, TrendingUp, Sparkles,
  QrCode, UserCheck, Flame, Database, Terminal, Smartphone
} from 'lucide-react';

interface ModDashboardProps {
  onNavigate: (module: ModuleId) => void;
}

export const ModDashboard: React.FC<ModDashboardProps> = ({ onNavigate }) => {
  const { 
    activeUser, 
    activeBranch, 
    products, 
    sales, 
    activeCashierSession, 
    sngpcTransmissions, 
    clinicalServices,
    purchaseOrders,
    financialEntries,
    hasAccess,
    setIsSupabaseModalOpen,
    setIsInstallerModalOpen,
    setIsCommercialModalOpen,
    setIsAndroidModalOpen
  } = usePharmacy();

  // Metrics
  const todaySales = sales.filter(s => s.status === 'concluida');
  const todayTotal = todaySales.reduce((acc, curr) => acc + curr.total, 0) + (activeCashierSession ? activeCashierSession.cashSales + activeCashierSession.pixSales + activeCashierSession.cardSales : 4850.20);
  const totalItemsSold = todaySales.reduce((acc, curr) => acc + curr.items.length, 0) + 128;
  const ticketMedio = todaySales.length > 0 ? todayTotal / todaySales.length : 52.80;

  const expiringBatchesCount = products.filter(p => 
    p.batches.some(b => {
      const daysLeft = (new Date(b.expirationDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
      return daysLeft <= 90;
    })
  ).length;

  const pendingSngpc = sngpcTransmissions.find(s => s.status === 'pendente');
  const ruptureCount = products.filter(p => p.currentStock <= p.stockMin).length;

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner with fundo.svg / fundo.png background */}
      <div 
        className="rounded-2xl p-6 sm:p-8 text-slate-800 shadow-md border border-slate-200/90 relative overflow-hidden bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(255, 255, 255, 0.96) 0%, rgba(240, 248, 255, 0.90) 55%, rgba(255, 255, 255, 0.85) 100%), url('/fundo.svg'), url('/fundo.png')`
        }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3">
              <BrandLogo variant="horizontal" size="lg" />
              <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0057b8] border border-blue-200 text-[11px] font-bold">
                Painel Executivo
              </span>
            </div>
            
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight pt-1">
              Olá, {activeUser.name}!
            </h1>
            
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Bem-vindo ao sistema de gestão farmacêutica integrada da <strong className="text-[#0057b8]">UbjFarma</strong>. Unidade conectada: <strong className="text-slate-800">{activeBranch.name}</strong>. Todos os módulos regulatórios da Anvisa e rotinas fiscais estão ativos.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/90 border border-slate-200 font-semibold text-slate-700 shadow-2xs">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                {activeBranch.code} · {activeBranch.city} - {activeBranch.state}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800 shadow-2xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                SEFAZ NFC-e Produção Online
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 border border-blue-200 font-semibold text-blue-800 shadow-2xs">
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                Perfil: {activeUser.role.toUpperCase()}
              </span>
              <button
                onClick={() => setIsAndroidModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-teal-50 border border-teal-300 font-bold text-teal-900 shadow-2xs hover:bg-teal-100 transition-colors cursor-pointer"
                title="Acessar pelo celular Android, tablet ou rede local (APK / PWA)"
              >
                <Smartphone className="w-3.5 h-3.5 text-teal-600" />
                <span>Acesso Android (APK / PWA) & Servidor Local</span>
              </button>
              <button
                onClick={() => setIsCommercialModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 border border-indigo-300 font-bold text-indigo-900 shadow-2xs hover:bg-indigo-100 transition-colors cursor-pointer"
                title="Abrir folder ilustrado e apresentação comercial para clientes"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Folder Comercial para Clientes</span>
              </button>
              <button
                onClick={() => setIsSupabaseModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-300 font-semibold text-emerald-800 shadow-2xs hover:bg-emerald-100 transition-colors cursor-pointer"
                title="Conexão com PostgreSQL Supabase"
              >
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                <span>Supabase PostgreSQL: db.evcbrtpqhbiiliiklhbe</span>
              </button>
              <button
                onClick={() => setIsInstallerModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-orange-50 border border-orange-300 font-semibold text-orange-800 shadow-2xs hover:bg-orange-100 transition-colors cursor-pointer"
                title="Baixar instalador Python e script .sh para Linux Ubuntu"
              >
                <Terminal className="w-3.5 h-3.5 text-orange-600" />
                <span>Instalador Ubuntu Linux (.py & .sh)</span>
              </button>
            </div>
          </div>

          {/* Quick Action Box */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-slate-200 shadow-sm shrink-0 flex flex-col justify-between space-y-3 min-w-[240px]">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Status do Terminal</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                activeCashierSession ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-700'
              }`}>
                {activeCashierSession ? 'CAIXA ABERTO' : 'CAIXA FECHADO'}
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <button
                onClick={() => onNavigate('mod2_pdv')}
                className="w-full py-2 px-3 bg-gradient-to-r from-[#0057b8] to-[#16a34a] hover:from-[#0047a5] hover:to-[#15803d] text-white font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Acessar PDV / Caixa (F2)
              </button>

              <button
                onClick={() => onNavigate('mod5_fiscal')}
                className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Landmark className="w-3.5 h-3.5 text-green-400" />
                SNGPC Anvisa & Livros
              </button>

              <button
                onClick={() => setIsSupabaseModalOpen(true)}
                className="w-full py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                Supabase Cloud Sync
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Vendas Hoje */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium">Faturamento Estimado Hoje</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#0057b8] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono font-black text-2xl text-slate-900 tracking-tight">
            R$ {todayTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-green-700 font-semibold flex items-center gap-1">
            <span>+14.8% vs. semana anterior</span>
          </div>
        </div>

        {/* Card 2: Ticket Médio */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium">Ticket Médio por Cliente</span>
            <div className="w-8 h-8 rounded-xl bg-green-50 text-[#16a34a] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono font-black text-2xl text-slate-900 tracking-tight">
            R$ {ticketMedio.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500">
            {totalItemsSold} unidades dispensadas
          </div>
        </div>

        {/* Card 3: SNGPC Prazo */}
        <div className={`p-5 rounded-2xl border shadow-2xs space-y-2 ${
          pendingSngpc ? 'bg-amber-50/70 border-amber-200' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">SNGPC Anvisa (RDC 22)</span>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              pendingSngpc ? 'bg-amber-100 text-amber-800' : 'bg-green-50 text-green-700'
            }`}>
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono font-black text-2xl text-slate-900 tracking-tight">
            {pendingSngpc ? `${pendingSngpc.daysRemainingToDeadline} dias` : 'Regularizado'}
          </div>
          <div className="text-[11px] text-emerald-800 font-medium">
            {pendingSngpc ? 'Prazo legal para transmissão XML' : 'Todas as movimentações transmitidas à ANVISA'}
          </div>
        </div>

        {/* Card 4: Alertas de Vencimento */}
        <div className={`p-5 rounded-2xl border shadow-2xs space-y-2 ${
          expiringBatchesCount > 0 ? 'bg-rose-50/70 border-rose-200' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Lotes a Vencer (&lt; 90d)</span>
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono font-black text-2xl text-rose-700 tracking-tight">
            {expiringBatchesCount} produtos
          </div>
          <div className="text-[11px] text-rose-800 font-medium">
            Priorizar na dispensação PEPS/FIFO
          </div>
        </div>
      </div>

      {/* BI Analytics & Data Visualizations (Recharts) */}
      <DashboardAnalyticsSection onNavigate={onNavigate} />

      {/* Grid of Main Functional Modules */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">
            Navegação Rápida nos Módulos Farma
          </h2>
          <span className="text-xs text-slate-500">Acesso regulado pela matriz RBAC</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Módulo 2: PDV */}
          <button
            onClick={() => onNavigate('mod2_pdv')}
            className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-blue-500 hover:shadow-md transition-all text-left flex flex-col justify-between group cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0057b8] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#0057b8] border border-blue-200">
                  Módulo 2
                </span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 group-hover:text-[#0057b8] transition-colors">
                PDV Frente de Caixa
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                Venda rápida de balcão, bipagem EAN, dispensação de controlados com captura de receita, PBM e Farmácia Popular.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#0057b8]">
              <span>Abrir Caixa / Vender</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Módulo 3: Estoque */}
          <button
            onClick={() => onNavigate('mod3_estoque')}
            className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-green-500 hover:shadow-md transition-all text-left flex flex-col justify-between group cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-green-50 text-[#16a34a] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Boxes className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-50 text-green-800 border border-green-200">
                  Módulo 3
                </span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 group-hover:text-[#16a34a] transition-colors">
                Estoque, Lotes & PEPS
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                Entrada automática por XML de distribuidora, rastreabilidade por lote/validade, curva ABC e transferências entre lojas.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#16a34a]">
              <span>Consultar Estoque / XML</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Módulo 5: Fiscal & SNGPC */}
          <button
            onClick={() => onNavigate('mod5_fiscal')}
            className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all text-left flex flex-col justify-between group cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Landmark className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Módulo 5
                </span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors">
                Fiscal & SNGPC Anvisa
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                Transmissão XML SNGPC (RDC 22/2014), guarda digital Farmácia Popular (5 anos) e Livros Sanitários para VISA.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-700">
              <span>Transmitir à Anvisa</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Módulo 8: Serviços Farmacêuticos */}
          <button
            onClick={() => onNavigate('mod8_servicos')}
            className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-teal-500 hover:shadow-md transition-all text-left flex flex-col justify-between group cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                  Módulo 8
                </span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 group-hover:text-teal-700 transition-colors">
                Serviços RDC 44 & DSF
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                Aferição de pressão arterial, glicemia capilar, injetáveis e emissão de Declaração de Serviço Farmacêutico com CRF.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-teal-700">
              <span>Novo Atendimento Clínico</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Módulo 4: Compras */}
          <button
            onClick={() => onNavigate('mod4_compras')}
            className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-blue-500 hover:shadow-md transition-all text-left flex flex-col justify-between group cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Truck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                  Módulo 4
                </span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-700 transition-colors">
                Compras & Cotação (MCC)
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                Comparativo multi-distribuidoras (SantaCruz, Profarma, Panpharma), menor preço e agrupamento de pedidos da rede.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-blue-700">
              <span>Comparar Cotações</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Módulo 0: Segurança & RBAC */}
          <button
            onClick={() => onNavigate('mod0_seguranca')}
            className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-slate-800 hover:shadow-md transition-all text-left flex flex-col justify-between group cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-teal-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                  Módulo 0
                </span>
              </div>
              <h3 className="font-bold text-sm text-slate-900 group-hover:text-slate-800 transition-colors">
                Segurança & Matriz RBAC
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                Gestão de operadores, matriz de permissões granulares, 2FA, controle de filiais e trilha forense de auditoria.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-800">
              <span>Gerenciar Perfis & Permissões</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
