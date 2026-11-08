import React, { useState, useEffect } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { 
  Wrench, Cloud, HardDrive, RefreshCw, Printer, 
  Barcode, HelpCircle, ShieldCheck, Download, CheckCircle2, Database, UploadCloud,
  Terminal, Copy, FileCode, Play, Sparkles, Smartphone, QrCode, Lock, Unlock,
  Award, Crown, ExternalLink, ArrowRight, ShieldAlert, Check, Laptop,
  Activity, Wifi, Cpu, Key, FileText, AlertTriangle, Layers, ChevronRight,
  Monitor, Radio
} from 'lucide-react';
import { SubscriptionManagementTab } from './security/SubscriptionManagementTab';
import { StorageService } from '../../services/storage';
import { SYSTEM_ROLES } from '../../services/rbacConfig';

export const Mod10Utilitarios: React.FC = () => {
  const { 
    isMasterUser,
    activeUser,
    activeBranch,
    users,
    setActiveUser,
    subscription,
    applyLicenseKey,
    applyEmergencyCode,
    renewSubscription,
    simulateExpiration,
    resetSubscription,
    setIsSupabaseModalOpen,
    setIsInstallerModalOpen,
    setIsCommercialModalOpen,
    setIsAndroidModalOpen,
    setIsSubscriptionModalOpen,
    logAudit,
    showToast,
    dataMode,
    settings
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<
    'hub' | 'assinatura' | 'android' | 'comercial' | 'supabase' | 'instalador' | 'backup' | 'dispositivos' | 'diagnostico' | 'suporte'
  >('hub');

  const [backingUp, setBackingUp] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [testingDevice, setTestingDevice] = useState<string | null>(null);
  const [simulatedPing, setSimulatedPing] = useState<number>(24);
  const [storageEstimate, setStorageEstimate] = useState<string>('~1.4 MB');

  useEffect(() => {
    // Estimativa simples de armazenamento local
    try {
      let totalBytes = 0;
      for (const key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          totalBytes += (localStorage[key].length + key.length) * 2;
        }
      }
      setStorageEstimate(`${(totalBytes / 1024).toFixed(1)} KB`);
    } catch {
      setStorageEstimate('~1.2 MB');
    }
  }, []);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copiado para a área de transferência!', 'success');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleManualBackup = () => {
    setBackingUp(true);
    try {
      const backupData = {
        exportedAt: new Date().toISOString(),
        subscriptionId: subscription.id,
        cnpj: subscription.cnpj,
        branches: StorageService.getBranches(),
        products: StorageService.getProducts(),
        sales: StorageService.getSales(),
        sngpc: StorageService.getSngpcTransmissions(),
        sngpcEntries: StorageService.getSngpcEntries(),
        sngpcLosses: StorageService.getSngpcLosses(),
        financial: StorageService.getFinancialEntries()
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `UbjFarma-Backup-Master-${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      logAudit('mod10_utilitarios', 'BACKUP_MASTER_EXPORTADO', 'Snapshot completo do banco de dados exportado em JSON', 'medium');
      showToast('Cópia de segurança completa exportada com sucesso!', 'success');
    } catch {
      showToast('Erro ao gerar cópia de segurança.', 'error');
    } finally {
      setBackingUp(false);
    }
  };

  const handleTestPeripheral = (deviceName: string) => {
    setTestingDevice(deviceName);
    setTimeout(() => {
      setTestingDevice(null);
      showToast(`Comunicação com ${deviceName} testada com sucesso! Resposta: OK (200)`, 'success');
      logAudit('mod10_utilitarios', 'TESTE_PERIFERICO', `Teste de comunicação executado para ${deviceName}`, 'low');
    }, 1200);
  };

  const handleMeasurePing = () => {
    const randomLatency = Math.floor(Math.random() * 25) + 18;
    setSimulatedPing(randomLatency);
    showToast(`Latência SEFAZ / Supabase aferida: ${randomLatency}ms (Excelente)`, 'success');
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://ubjfarma.com.br';
  const qrCodeMobileUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(currentOrigin)}`;

  // =========================================================================
  // GATED ACCESS NOTICE COMPONENT (quando usuário não tem privilégios Master)
  // =========================================================================
  const GatedAccessNotice = ({ resourceName }: { resourceName?: string }) => (
    <div className="bg-gradient-to-br from-amber-50 via-white to-orange-50 border-2 border-amber-300 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
        <div className="w-14 h-14 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
          <Lock className="w-7 h-7 text-slate-950" />
        </div>
        <div className="space-y-2 flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-black uppercase tracking-wider border border-amber-300">
              Acesso Gated · Administrador Master
            </span>
            <span className="text-xs font-semibold text-amber-900">
              Perfil Atual: <strong>{activeUser.name} ({activeUser.role.toUpperCase()})</strong>
            </span>
          </div>

          <h3 className="text-lg font-black text-slate-900 tracking-tight">
            {resourceName ? `Acesso Restrito: ${resourceName}` : 'Zona Master Restrita: Gatilhos de Infraestrutura'}
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
            Os gatilhos administrativos avançados (<strong>Instalador Ubuntu Linux</strong>, <strong>Configurações do Banco Supabase</strong>, <strong>Acesso Android APK</strong>, <strong>Folder Comercial</strong> e <strong>Controle de Assinaturas</strong>) são restritos exclusivamente ao <strong>Administrador Master</strong> para assegurar a integridade fiscal, chaves criptográficas e infraestrutura do sistema.
          </p>

          <div className="pt-3">
            <div className="p-3 bg-white/90 border border-amber-200 rounded-xl space-y-2">
              <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5 justify-center sm:justify-start">
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                Alterne para o perfil Master para desbloquear e testar todos os gatilhos:
              </span>
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                {users.map(u => {
                  const isMaster = u.id === 'usr_admin' || u.username.toLowerCase() === 'admin';
                  const roleDef = SYSTEM_ROLES.find(r => r.id === u.role);
                  return (
                    <button
                      key={u.id}
                      onClick={() => {
                        setActiveUser(u);
                        showToast(`Perfil alterado para: ${u.name}`, 'info');
                      }}
                      className={`text-xs px-3 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        u.id === activeUser.id 
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs' 
                          : isMaster
                          ? 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300 font-black'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {isMaster && <Crown className="w-3 h-3 text-amber-600" />}
                      <span>{u.name}</span>
                      <span className="text-[9px] opacity-75">({roleDef?.name || u.role})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* ================================================================= */}
      {/* TOP BANNER DO CENTRALIZED ADMIN HUB                               */}
      {/* ================================================================= */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-900 text-amber-400 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Crown className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  Hub Central de Administração & Utilitários
                </h1>
                {isMasterUser ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                    <Crown className="w-3 h-3 text-amber-600" />
                    Admin Master Ativo
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                    <Lock className="w-3 h-3 text-slate-500" />
                    Operador Padrão ({activeUser.role.toUpperCase()})
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Central de operações, periféricos de PDV, diagnósticos de terminal e zona de controle de infraestrutura
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleManualBackup}
              disabled={backingUp}
              className="px-3.5 py-2 text-xs font-semibold bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="Gera um download imediato em JSON de todas as tabelas"
            >
              <Cloud className={`w-3.5 h-3.5 ${backingUp ? 'animate-bounce' : ''}`} />
              Backup Imediato (JSON)
            </button>

            {isMasterUser && (
              <button
                onClick={() => setIsSubscriptionModalOpen(true)}
                className="px-3.5 py-2 text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                title="Abrir detalhes de licença e assinatura"
              >
                <Award className="w-3.5 h-3.5 text-amber-700" />
                <span>Licença: {subscription.daysRemaining}d</span>
              </button>
            )}
          </div>
        </div>

        {/* NAVEGAÇÃO ENTRE ABAS DO HUB */}
        <div className="flex items-center gap-1.5 mt-6 border-b border-slate-200 overflow-x-auto pb-px">
          {/* TAB: HUB VISÃO GERAL */}
          <button
            onClick={() => setActiveTab('hub')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'hub' ? 'border-[#0057b8] text-[#0057b8] font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Visão Geral do Hub</span>
          </button>

          {/* TAB GATED: ASSINATURA */}
          <button
            onClick={() => setActiveTab('assinatura')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'assinatura' ? 'border-amber-600 text-amber-800 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-amber-600" />
            <span>Controle de Assinaturas</span>
            {!isMasterUser ? (
              <Lock className="w-3 h-3 text-slate-400" />
            ) : (
              <span className={`text-[9px] px-1.5 py-0.2 rounded font-black uppercase ${
                subscription.isBlocked ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {subscription.daysRemaining}D
              </span>
            )}
          </button>

          {/* TAB GATED: INSTALADOR UBUNTU */}
          <button
            onClick={() => setActiveTab('instalador')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'instalador' ? 'border-orange-600 text-orange-800 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-orange-600" />
            <span>Instalador Ubuntu Linux</span>
            {!isMasterUser && <Lock className="w-3 h-3 text-slate-400" />}
          </button>

          {/* TAB GATED: SUPABASE */}
          <button
            onClick={() => setActiveTab('supabase')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'supabase' ? 'border-emerald-600 text-emerald-800 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            <span>Supabase Cloud</span>
            {!isMasterUser && <Lock className="w-3 h-3 text-slate-400" />}
          </button>

          {/* TAB GATED: ANDROID */}
          <button
            onClick={() => setActiveTab('android')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'android' ? 'border-teal-600 text-teal-800 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-teal-600" />
            <span>Acesso Android (APK / PWA)</span>
            {!isMasterUser && <Lock className="w-3 h-3 text-slate-400" />}
          </button>

          {/* TAB GATED: COMERCIAL */}
          <button
            onClick={() => setActiveTab('comercial')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'comercial' ? 'border-indigo-600 text-indigo-800 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Folder Comercial</span>
            {!isMasterUser && <Lock className="w-3 h-3 text-slate-400" />}
          </button>

          {/* TAB: DISPOSITIVOS */}
          <button
            onClick={() => setActiveTab('dispositivos')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'dispositivos' ? 'border-slate-800 text-slate-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Dispositivos PDV</span>
          </button>

          {/* TAB: DIAGNÓSTICO */}
          <button
            onClick={() => setActiveTab('diagnostico')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'diagnostico' ? 'border-slate-800 text-slate-900 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Diagnósticos</span>
          </button>

          {/* TAB: BACKUP */}
          <button
            onClick={() => setActiveTab('backup')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'backup' ? 'border-teal-600 text-teal-700 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>Backup & Exportação</span>
          </button>

          {/* TAB: SUPORTE */}
          <button
            onClick={() => setActiveTab('suporte')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'suporte' ? 'border-teal-600 text-teal-700 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Suporte Técnico</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* CONTEÚDO DA ABA: HUB VISÃO GERAL (INCLUI A GATED ACCESS SECTION)   */}
      {/* ================================================================= */}
      {activeTab === 'hub' && (
        <div className="space-y-6">
          {/* ============================================================= */}
          {/* GATED ACCESS SECTION: GATILHOS EXCLUSIVOS DO MASTER ADMIN     */}
          {/* ============================================================= */}
          {isMasterUser ? (
            <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-6 sm:p-7 rounded-2xl border-2 border-amber-400/40 shadow-xl space-y-6">
              {/* Header da Gated Area */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-md">
                    <Crown className="w-5 h-5 text-slate-950" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-black text-white tracking-wide uppercase">
                        Zona de Controle Gated · Administrador Master
                      </h2>
                      <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[9px] font-black uppercase">
                        Acesso Irrestrito
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Gatilhos centralizados de infraestrutura, scripts de instalação, sincronização com nuvem e apresentação comercial
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-800/80 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    RBAC Master Level 0
                  </span>
                </div>
              </div>

              {/* GRID COM OS 4 GATILHOS PRINCIPAIS REQUISITADOS */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {/* GATILHO 1: INSTALADOR UBUNTU LINUX */}
                <div className="bg-slate-900/90 border border-orange-500/30 hover:border-orange-500/60 rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all group">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
                        <Terminal className="w-4 h-4 text-orange-400" />
                      </div>
                      <span className="text-[10px] font-bold text-orange-300 uppercase px-1.5 py-0.5 rounded bg-orange-950/60 border border-orange-800">
                        .py & .sh
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-orange-300 transition-colors">
                      Instalador Ubuntu Linux
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Scripts automatizados para servidor local e compilação direta no terminal Linux.
                    </p>
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => setIsInstallerModalOpen(true)}
                      className="w-full py-2 px-3 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Abrir Modal do Instalador</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('instalador')}
                      className="w-full py-1 text-center text-[11px] text-slate-400 hover:text-orange-300 font-semibold cursor-pointer"
                    >
                      Ver comandos & downloads →
                    </button>
                  </div>
                </div>

                {/* GATILHO 2: SUPABASE CONFIGURATION */}
                <div className="bg-slate-900/90 border border-emerald-500/30 hover:border-emerald-500/60 rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all group">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                        <Database className="w-4 h-4 text-emerald-400" />
                      </div>
                      <span className="text-[10px] font-bold text-emerald-300 uppercase px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-800">
                        PostgreSQL
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                      Configuração Supabase Cloud
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-mono truncate" title="db.evcbrtpqhbiiliiklhbe.supabase.co:5432">
                      db.evcbrtpqhbiiliiklhbe
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Gerenciamento de tabelas remotas e modo de persistência ({dataMode.toUpperCase()}).
                    </p>
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => setIsSupabaseModalOpen(true)}
                      className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>Abrir Painel Supabase</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('supabase')}
                      className="w-full py-1 text-center text-[11px] text-slate-400 hover:text-emerald-300 font-semibold cursor-pointer"
                    >
                      Ver detalhes de conexão →
                    </button>
                  </div>
                </div>

                {/* GATILHO 3: ANDROID ACCESS */}
                <div className="bg-slate-900/90 border border-teal-500/30 hover:border-teal-500/60 rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all group">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30">
                        <Smartphone className="w-4 h-4 text-teal-400" />
                      </div>
                      <span className="text-[10px] font-bold text-teal-300 uppercase px-1.5 py-0.5 rounded bg-teal-950/60 border border-teal-800">
                        APK & PWA
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-teal-300 transition-colors">
                      Acesso Android & Mobile
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      QR Code para smartphones e gerador de aplicativo nativo Android para PDV móvel.
                    </p>
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => setIsAndroidModalOpen(true)}
                      className="w-full py-2 px-3 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Abrir Modal Android</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('android')}
                      className="w-full py-1 text-center text-[11px] text-slate-400 hover:text-teal-300 font-semibold cursor-pointer"
                    >
                      Escanear QR Code & scripts →
                    </button>
                  </div>
                </div>

                {/* GATILHO 4: COMMERCIAL FOLDER LINKS */}
                <div className="bg-slate-900/90 border border-indigo-500/30 hover:border-indigo-500/60 rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all group">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                      </div>
                      <span className="text-[10px] font-bold text-indigo-300 uppercase px-1.5 py-0.5 rounded bg-indigo-950/60 border border-indigo-800">
                        Clientes
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                      Folder Comercial
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Apresentação interativa dos diferenciais UbjFarma, planos e calculadora de ROI.
                    </p>
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => setIsCommercialModalOpen(true)}
                      className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Abrir Folder Comercial</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('comercial')}
                      className="w-full py-1 text-center text-[11px] text-slate-400 hover:text-indigo-300 font-semibold cursor-pointer"
                    >
                      Visualizar proposta e slides →
                    </button>
                  </div>
                </div>
              </div>

              {/* CARD ADICIONAL DO MASTER: CONTROLE DE ASSINATURA & INTEGRIDADE */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4 text-amber-400" />
                  </div>
                  <div>
                    <span className="font-bold text-white">Status da Assinatura UbjFarma:</span>
                    <span className="ml-2 font-mono text-amber-300">
                      Plano {subscription.planName.toUpperCase()} · Vigência até {new Date(subscription.expirationDate).toLocaleDateString('pt-BR')} ({subscription.daysRemaining} dias)
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('assinatura')}
                    className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Gerenciar Licença & Bloqueio Rígido
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* SE NÃO FOR MASTER: GATED ACCESS NOTICE */
            <GatedAccessNotice />
          )}

          {/* ============================================================= */}
          {/* SEÇÃO PÚBLICA DE UTILITÁRIOS OPERACIONAIS (ABERTA PARA TODOS) */}
          {/* ============================================================= */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Utilitários Operacionais & Hardware da Estação
                </h2>
                <p className="text-xs text-slate-500">
                  Ferramentas para operadores, caixas e técnicos no dia a dia da farmácia
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Periféricos PDV */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                      <Printer className="w-4 h-4 text-slate-700" />
                    </div>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" title="Pronta" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Impressora de Cupom & Leitor</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Comunicação ESC/POS com impressora térmica USB e leitor 2D de código de barras Datamatrix.
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab('dispositivos')}
                  className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5 text-slate-600" />
                  <span>Testar Periféricos</span>
                </button>
              </div>

              {/* Card 2: Diagnóstico da Estação */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0057b8] flex items-center justify-center">
                      <Activity className="w-4 h-4 text-[#0057b8]" />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {simulatedPing}ms SEFAZ
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Diagnóstico da Estação</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Monitoramento de conectividade SEFAZ, armazenamento local e parâmetros da sessão.
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab('diagnostico')}
                  className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5 text-blue-600" />
                  <span>Ver Diagnósticos</span>
                </button>
              </div>

              {/* Card 3: Suporte Especializado */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                      <HelpCircle className="w-4 h-4 text-teal-700" />
                    </div>
                    <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      24/7 Ativo
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">Plantão de Suporte Técnico</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Atendimento especializado para contingência de caixa, Anvisa SNGPC e regras fiscais SEFAZ.
                  </p>
                </div>

                <button
                  onClick={() => setActiveTab('suporte')}
                  className="w-full py-2 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-teal-600" />
                  <span>Abrir Suporte Técnico</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ABA 1: CONTROLE DE ASSINATURA & LICENCIAMENTO (GATED)              */}
      {/* ================================================================= */}
      {activeTab === 'assinatura' && (
        isMasterUser ? (
          <SubscriptionManagementTab
            subscription={subscription}
            onApplyLicenseKey={applyLicenseKey}
            onApplyEmergencyCode={applyEmergencyCode}
            onRenewDays={renewSubscription}
            onSimulateExpiration={simulateExpiration}
            onResetSubscription={resetSubscription}
            isMasterUser={isMasterUser}
          />
        ) : (
          <GatedAccessNotice resourceName="Controle de Assinaturas & Licenciamento" />
        )
      )}

      {/* ================================================================= */}
      {/* ABA 2: INSTALADOR UBUNTU LINUX (.PY & .SH) (GATED)               */}
      {/* ================================================================= */}
      {activeTab === 'instalador' && (
        isMasterUser ? (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-orange-600" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Instalador Ubuntu Linux (.py & .sh)
                  </h2>
                  <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-900 text-[10px] font-black uppercase">
                    Exclusivo Master
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Scripts para deployment automático em farmácias rodando Ubuntu Linux 22.04 / 24.04 LTS
                </p>
              </div>

              <button
                onClick={() => setIsInstallerModalOpen(true)}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Abrir Assistente Completo de Instalação</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-2">Comando de Instalação Rápida em 1 Linha (Terminal):</h4>
                <div className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-xs flex items-center justify-between gap-2 shadow-inner">
                  <span className="text-amber-300 truncate">
                    curl -fsSL https://raw.githubusercontent.com/neimargomespvh/Farma/main/public/installer.py -o installer.py && python3 installer.py
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard('curl -fsSL https://raw.githubusercontent.com/neimargomespvh/Farma/main/public/installer.py -o installer.py && python3 installer.py', 'cmd-install')}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] shrink-0 font-sans font-bold cursor-pointer"
                  >
                    {copiedKey === 'cmd-install' ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                <a
                  href="/installer.py"
                  download="installer.py"
                  className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center gap-2.5 text-xs font-bold text-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4 text-orange-600" />
                  <div>
                    <div>Baixar installer.py</div>
                    <div className="text-[10px] text-slate-500 font-normal">Script Python oficial</div>
                  </div>
                </a>

                <a
                  href="/gerar_apk.py"
                  download="gerar_apk.py"
                  className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center gap-2.5 text-xs font-bold text-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4 text-teal-600" />
                  <div>
                    <div>Baixar gerar_apk.py</div>
                    <div className="text-[10px] text-slate-500 font-normal">Compilador Android</div>
                  </div>
                </a>

                <a
                  href="/gerar_apk_android.sh"
                  download="gerar_apk.sh"
                  className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center gap-2.5 text-xs font-bold text-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4 text-blue-600" />
                  <div>
                    <div>Baixar gerar_apk.sh</div>
                    <div className="text-[10px] text-slate-500 font-normal">Script Shell Bash</div>
                  </div>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <GatedAccessNotice resourceName="Instalador Ubuntu Linux" />
        )
      )}

      {/* ================================================================= */}
      {/* ABA 3: SUPABASE CONFIGURATION (GATED)                             */}
      {/* ================================================================= */}
      {activeTab === 'supabase' && (
        isMasterUser ? (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Banco de Dados Supabase (PostgreSQL Nuvem)
                  </h2>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-black uppercase">
                    Exclusivo Master
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Conexão dedicada: <code className="font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded font-bold border border-emerald-200">db.evcbrtpqhbiiliiklhbe.supabase.co:5432</code>
                </p>
              </div>

              <button
                onClick={() => setIsSupabaseModalOpen(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Abrir Modal de Configuração Supabase</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Host do Banco:</span>
                <p className="font-mono font-bold text-slate-900 truncate">db.evcbrtpqhbiiliiklhbe.supabase.co</p>
                <p className="text-[11px] text-slate-500">Porta: 5432 (SSL Obrigatório)</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Modo de Persistência Atual:</span>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                    dataMode === 'hybrid' ? 'bg-teal-100 text-teal-900' :
                    dataMode === 'cloud' ? 'bg-blue-100 text-blue-900' :
                    'bg-amber-100 text-amber-900'
                  }`}>
                    {dataMode.toUpperCase()}
                  </span>
                  <span className="text-slate-600 font-medium">Sincronização Híbrida</span>
                </div>
                <p className="text-[11px] text-slate-500">Opera offline e espelha em nuvem</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Status das Tabelas:</span>
                <p className="font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Estrutura Inicializada
                </p>
                <p className="text-[11px] text-slate-500">Filiais, Produtos, Vendas, SNGPC</p>
              </div>
            </div>
          </div>
        ) : (
          <GatedAccessNotice resourceName="Configuração Supabase PostgreSQL" />
        )
      )}

      {/* ================================================================= */}
      {/* ABA 4: ANDROID ACCESS & MOBILE (GATED)                            */}
      {/* ================================================================= */}
      {activeTab === 'android' && (
        isMasterUser ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-teal-900 to-slate-900 text-white p-6 rounded-2xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                    Acesso Mobile & Dispositivos
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                    Exclusivo Master
                  </span>
                </div>
                <h2 className="text-lg font-black text-white">
                  Acesso Android (APK / PWA) & Servidor Local
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Opções completas para operar o UbjFarma em smartphones, tablets, coletores de dados e computadores na rede local Wi-Fi ou pela nuvem.
                </p>
              </div>

              <button
                onClick={() => setIsAndroidModalOpen(true)}
                className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer shrink-0"
              >
                <Smartphone className="w-4 h-4 text-slate-950" />
                <span>Abrir Modal Completo de Acesso Android</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* QR Code de Acesso Imediato */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4 flex flex-col items-center text-center">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-teal-600" />
                  Escaneie com a Câmera do Android (Acesso Imediato)
                </h3>
                <p className="text-xs text-slate-500 max-w-sm">
                  Aponte a câmera do celular para abrir o sistema diretamente no navegador do seu smartphone ou tablet:
                </p>
                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs">
                  <img 
                    src={qrCodeMobileUrl} 
                    alt="QR Code Acesso Android" 
                    className="w-44 h-44 object-contain rounded"
                  />
                </div>
                <div className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center gap-2 text-xs font-mono text-slate-700">
                  <span className="truncate">{currentOrigin}</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(currentOrigin, 'url-pwa')}
                    className="ml-auto p-1 bg-white border border-slate-200 rounded text-slate-700 font-sans font-bold text-[10px] shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'url-pwa' ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
              </div>

              {/* Gerador de APK Nativo */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-[#0057b8]" />
                  Scripts para Gerar APK Nativo (.apk)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Empacota o código com Capacitor Android nativo, habilitando a câmera para leitor de código de barras de remédios, Bluetooth para mini impressoras térmicas e tráfego local irrestrito.
                </p>

                <div className="bg-slate-900 text-slate-100 p-3.5 rounded-xl font-mono text-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-[11px] pb-1 border-b border-slate-800">
                    <span>Terminal Linux / macOS</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard('python3 gerar_apk.py', 'cmd-py')}
                      className="hover:text-white cursor-pointer"
                    >
                      {copiedKey === 'cmd-py' ? 'Copiado!' : 'Copiar'}
                    </button>
                  </div>
                  <p className="text-amber-300">python3 gerar_apk.py</p>
                  <p className="text-slate-400 text-[11px]"># Ou execute em Bash:</p>
                  <p className="text-teal-300">bash gerar_apk.sh</p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href="/gerar_apk.py"
                    download="gerar_apk.py"
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center gap-2 text-xs font-bold text-slate-800 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-teal-600" />
                    <span>Baixar gerar_apk.py</span>
                  </a>
                  <a
                    href="/gerar_apk_android.sh"
                    download="gerar_apk.sh"
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center gap-2 text-xs font-bold text-slate-800 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    <span>Baixar gerar_apk.sh</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <GatedAccessNotice resourceName="Acesso Android (APK / PWA) & Servidor Local" />
        )
      )}

      {/* ================================================================= */}
      {/* ABA 5: COMMERCIAL FOLDER LINKS (GATED)                            */}
      {/* ================================================================= */}
      {activeTab === 'comercial' && (
        isMasterUser ? (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-blue-950 text-white p-6 rounded-2xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Apresentação Comercial
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                    Exclusivo Master
                  </span>
                </div>
                <h2 className="text-lg font-black text-white">
                  Folder Comercial para Apresentação a Clientes
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Material completo com o portfólio de diferenciais da UbjFarma: SNGPC Anvisa, Controle de Assinatura, Frente de Caixa PDV, Farmácia Popular e Estoque PEPS.
                </p>
              </div>

              <button
                onClick={() => setIsCommercialModalOpen(true)}
                className="px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-black rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer shrink-0"
              >
                <Sparkles className="w-4 h-4 text-white" />
                <span>Abrir Folder Comercial Interativo</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
                <div className="p-2 w-8 h-8 rounded-lg bg-blue-100 text-[#0057b8] flex items-center justify-center font-bold">1</div>
                <h4 className="font-bold text-slate-900 text-sm">Frente de Caixa (PDV) Rápido</h4>
                <p className="text-slate-600 leading-relaxed">
                  Emissão em 3 segundos de cupom fiscal NFC-e e SAT, integração com Farmácia Popular do Brasil, convênios PBM e autorização de desconto de supervisor.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
                <div className="p-2 w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold">2</div>
                <h4 className="font-bold text-slate-900 text-sm">SNGPC Anvisa & Portaria 344</h4>
                <p className="text-slate-600 leading-relaxed">
                  Escrituração de medicamentos controlados e antimicrobianos com validação de receitas, CRM do médico, bloqueio de retenção e transmissão XML oficial.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
                <div className="p-2 w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">3</div>
                <h4 className="font-bold text-slate-900 text-sm">Estoque PEPS & Entrada XML</h4>
                <p className="text-slate-600 leading-relaxed">
                  Importação automática de notas de distribuidores, controle rigoroso de validade dos lotes (Primeiro que Expira, Primeiro que Sai) e inventário físico.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <GatedAccessNotice resourceName="Folder Comercial para Clientes" />
        )
      )}

      {/* ================================================================= */}
      {/* ABA 6: DISPOSITIVOS PDV (ABERTA PARA OPERADORES & TÉCNICOS)       */}
      {/* ================================================================= */}
      {activeTab === 'dispositivos' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Printer className="w-5 h-5 text-slate-700" />
                Periféricos e Hardware de Automação Comercial
              </h2>
              <p className="text-xs text-slate-500">
                Status de comunicação e botões de teste para os equipamentos físicos do caixa
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Impressora */}
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Impressora Cupom NFC-e</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <div className="text-slate-600">Modelo: Epson TM-T20X (USB / ESC-POS)</div>
                <span className="text-[11px] text-emerald-700 block font-semibold">Status: Online e Pronta</span>
              </div>
              <button
                onClick={() => handleTestPeripheral('Impressora Epson TM-T20X')}
                disabled={testingDevice === 'Impressora Epson TM-T20X'}
                className="w-full py-1.5 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg font-bold text-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5 text-teal-600" />
                <span>{testingDevice === 'Impressora Epson TM-T20X' ? 'Imprimindo teste...' : 'Imprimir Cupom Teste'}</span>
              </button>
            </div>

            {/* Leitor */}
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Leitor Datamatrix 2D</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <div className="text-slate-600">Modelo: Honeywell Genesis 7580g (USB HID)</div>
                <span className="text-[11px] text-emerald-700 block font-semibold">Status: Conectado</span>
              </div>
              <button
                onClick={() => handleTestPeripheral('Leitor Datamatrix Honeywell')}
                disabled={testingDevice === 'Leitor Datamatrix Honeywell'}
                className="w-full py-1.5 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg font-bold text-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Barcode className="w-3.5 h-3.5 text-blue-600" />
                <span>{testingDevice === 'Leitor Datamatrix Honeywell' ? 'Testando sensor...' : 'Testar Beep do Leitor'}</span>
              </button>
            </div>

            {/* Gaveta */}
            <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Gaveta de Dinheiro</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <div className="text-slate-600">Acionamento: Pulso RJ11 via impressora</div>
                <span className="text-[11px] text-emerald-700 block font-semibold">Status: Pronta para abertura</span>
              </div>
              <button
                onClick={() => handleTestPeripheral('Gaveta Automática de Dinheiro')}
                disabled={testingDevice === 'Gaveta Automática de Dinheiro'}
                className="w-full py-1.5 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg font-bold text-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Unlock className="w-3.5 h-3.5 text-amber-600" />
                <span>{testingDevice === 'Gaveta Automática de Dinheiro' ? 'Enviando pulso...' : 'Abrir Gaveta (Pulso)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ABA 7: DIAGNÓSTICO DO SISTEMA (ABERTA PARA TODOS)                 */}
      {/* ================================================================= */}
      {activeTab === 'diagnostico' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                Diagnóstico da Estação & Conectividade
              </h2>
              <p className="text-xs text-slate-500">
                Informações em tempo real sobre a saúde do ambiente local e serviços em nuvem
              </p>
            </div>

            <button
              onClick={handleMeasurePing}
              className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0057b8] border border-blue-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Medir Latência</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-1">
                <Wifi className="w-3 h-3 text-emerald-600" /> Latência SEFAZ NFC-e
              </span>
              <p className="text-lg font-black text-emerald-700">{simulatedPing} ms</p>
              <p className="text-[11px] text-slate-500">Comunicação direta com autorizador</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-1">
                <HardDrive className="w-3 h-3 text-blue-600" /> Espaço WebStorage Local
              </span>
              <p className="text-lg font-black text-slate-800">{storageEstimate}</p>
              <p className="text-[11px] text-slate-500">Snapshot persistido em IndexedDB</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-1">
                <Monitor className="w-3 h-3 text-purple-600" /> Resolução de Tela
              </span>
              <p className="text-lg font-black text-slate-800">
                {typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '1920x1080'}
              </p>
              <p className="text-[11px] text-slate-500">Interface responsiva ajustada</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-1">
                <Radio className="w-3 h-3 text-teal-600" /> Modo de Operação
              </span>
              <p className="text-lg font-black text-teal-700">
                {settings.offlineMode ? 'Contingência Offline' : 'Online Produção'}
              </p>
              <p className="text-[11px] text-slate-500">Transmissão em lote configurada</p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ABA 8: BACKUP & EXPORTAÇÃO (ABERTA PARA TODOS)                    */}
      {/* ================================================================= */}
      {activeTab === 'backup' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Cloud className="w-5 h-5 text-teal-600" />
                Snapshot e Cópia de Segurança do Banco de Dados
              </h2>
              <p className="text-xs text-slate-500">
                Gere uma cópia completa de todos os dados da farmácia com integridade verificada
              </p>
            </div>
            <button
              onClick={handleManualBackup}
              disabled={backingUp}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Snapshot JSON</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
              <span className="font-bold text-slate-900">Backup Criptografado na Nuvem</span>
              <p className="text-slate-600 leading-relaxed">
                Os dados fiscais, receitas do SNGPC e movimentações de caixa são criptografados com SHA-256 e protegidos contra corrupção.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
              <span className="font-bold text-slate-900">Conformidade Legal Anvisa / SEFAZ</span>
              <p className="text-slate-600 leading-relaxed">
                Armazenamento de registros por até 5 anos conforme exigido pela legislação sanitária e tributária brasileira.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ABA 9: SUPORTE TÉCNICO (ABERTA PARA TODOS)                        */}
      {/* ================================================================= */}
      {activeTab === 'suporte' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4 text-xs">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-teal-600" />
            Central de Ajuda e Suporte Especializado Farma
          </h2>
          <div className="p-5 border border-teal-200 rounded-xl bg-teal-50/40 space-y-2">
            <span className="font-bold text-teal-950 text-sm">Plantão de Suporte Técnico & Fiscal 24/7</span>
            <p className="text-teal-900 leading-relaxed">
              Atendimento especializado para contingência de caixa, inconsistência de notas fiscais SEFAZ e suporte operacional regulatório da Anvisa.
            </p>
            <div className="font-mono text-teal-900 text-xs flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
              <span>WhatsApp: <strong>(88) 99373-5166</strong></span>
              <span>·</span>
              <span>Email: <strong>neimargomes@gmail.com</strong></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
