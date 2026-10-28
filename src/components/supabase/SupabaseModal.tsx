import React, { useState, useEffect } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { SupabaseService, SupabaseConfig } from '../../services/supabaseService';
import { 
  Database, CheckCircle2, AlertTriangle, RefreshCw, 
  UploadCloud, DownloadCloud, Copy, Check, Eye, EyeOff, 
  X, Server, ShieldCheck, Sparkles, Terminal, Activity,
  ExternalLink, Key, Globe, Layers, ArrowUpRight, CheckCheck
} from 'lucide-react';

interface SupabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseModal: React.FC<SupabaseModalProps> = ({ isOpen, onClose }) => {
  const { 
    branches, users, products, clients, prescribers, 
    suppliers, pbms, sales, cashierSessions, sngpcTransmissions, 
    financialEntries, clinicalServices, transfers, 
    purchaseOrders, auditLogs, settings, showToast, loadDataFromRemote
  } = usePharmacy();

  const [config, setConfig] = useState<SupabaseConfig>(SupabaseService.getConfig());
  const [url, setUrl] = useState(config.url || `https://${config.projectRef}.supabase.co`);
  const [anonKey, setAnonKey] = useState(config.anonKey || '');
  const [password, setPassword] = useState(config.password || '');
  const [showPassword, setShowPassword] = useState(false);
  const [showAnonKey, setShowAnonKey] = useState(false);
  const [activeTab, setActiveTab] = useState<'status' | 'sync' | 'sql'>('status');

  const [testingPg, setTestingPg] = useState(false);
  const [pgTestResult, setPgTestResult] = useState<{ success: boolean; message: string; latencyMs?: number } | null>(null);

  const [testingRest, setTestingRest] = useState(false);
  const [restTestResult, setRestTestResult] = useState<{ success: boolean; message: string; latencyMs?: number } | null>(null);

  const [creatingTables, setCreatingTables] = useState(false);
  const [createTablesResult, setCreateTablesResult] = useState<{ success: boolean; message: string; tablesCreated?: string[] } | null>(null);

  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncStats, setSyncStats] = useState<any>(null);

  const [fetching, setFetching] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const current = SupabaseService.getConfig();
      setConfig(current);
      setUrl(current.url || `https://${current.projectRef}.supabase.co`);
      setAnonKey(current.anonKey || '');
      setPassword(current.password || '');
      setPgTestResult(null);
      setRestTestResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const totalBatches = products.reduce((acc, p) => acc + (p.batches?.length || 0), 0);

  const handleSaveCredentials = () => {
    const updated = SupabaseService.saveConfig({ 
      password,
      url,
      anonKey
    });
    setConfig(updated);
    showToast('Credenciais do Supabase salvas e cliente atualizado!', 'success');
  };

  const handleTestPostgres = async () => {
    if (!password) {
      showToast('Por favor, informe a senha do banco PostgreSQL do Supabase.', 'warning');
      return;
    }
    setTestingPg(true);
    setPgTestResult(null);
    try {
      const res = await SupabaseService.testConnection(password);
      setPgTestResult(res);
      if (res.success) {
        showToast('Conexão direta PostgreSQL ativa (' + (res.latencyMs || 0) + 'ms)!', 'success');
      } else {
        showToast('Falha na conexão PostgreSQL: ' + res.message, 'error');
      }
    } catch (e: any) {
      setPgTestResult({ success: false, message: e.message || 'Erro inesperado' });
    } finally {
      setTestingPg(false);
    }
  };

  const handleTestRest = async () => {
    if (!anonKey) {
      showToast('Insira a chave Anon Public Key para testar a REST API.', 'warning');
      return;
    }
    // Salva antes de testar para garantir cliente atualizado
    SupabaseService.saveConfig({ url, anonKey });
    setTestingRest(true);
    setRestTestResult(null);
    try {
      const res = await SupabaseService.testRestConnection();
      setRestTestResult(res);
      if (res.success) {
        showToast('Conexão REST @supabase/supabase-js ativa!', 'success');
      } else {
        showToast('Falha na conexão REST: ' + res.message, 'error');
      }
    } catch (e: any) {
      setRestTestResult({ success: false, message: e.message || 'Erro inesperado' });
    } finally {
      setTestingRest(false);
    }
  };

  const handleTestBoth = async () => {
    await Promise.all([
      password ? handleTestPostgres() : Promise.resolve(),
      anonKey ? handleTestRest() : Promise.resolve()
    ]);
  };

  const handleCreateTables = async () => {
    if (!password) {
      showToast('Informe a senha do Supabase para criar as tabelas.', 'warning');
      return;
    }
    setCreatingTables(true);
    setCreateTablesResult(null);
    try {
      const res = await SupabaseService.initTables(password);
      setCreateTablesResult(res);
      if (res.success) {
        showToast('Tabelas farmacêuticas criadas com sucesso no Supabase!', 'success');
      } else {
        showToast('Erro ao criar tabelas: ' + res.message, 'error');
      }
    } catch (e: any) {
      setCreateTablesResult({ success: false, message: e.message || 'Erro ao criar tabelas' });
    } finally {
      setCreatingTables(false);
    }
  };

  const handleSyncAll = async () => {
    if (!password) {
      showToast('Informe a senha do Supabase para sincronizar.', 'warning');
      return;
    }
    setSyncing(true);
    setSyncProgress(25);
    try {
      const payload = {
        branches,
        users,
        products,
        clients,
        prescribers,
        suppliers,
        pbms,
        sales,
        cashierSessions,
        sngpcTransmissions,
        financialEntries,
        clinicalServices,
        transfers,
        purchaseOrders,
        auditLogs,
        settings
      };

      setSyncProgress(65);
      const res = await SupabaseService.syncAllToSupabase(payload, password);
      setSyncProgress(100);

      if (res.success) {
        setSyncStats(res.stats);
        const updated = SupabaseService.getConfig();
        setConfig(updated);
        showToast('Todos os registros farmacêuticos foram gravados no Supabase!', 'success');
      } else {
        showToast('Erro na sincronização: ' + res.message, 'error');
      }
    } catch (e: any) {
      showToast('Erro ao sincronizar: ' + e.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleFetchAll = async () => {
    if (!password) {
      showToast('Informe a senha do Supabase para importar dados.', 'warning');
      return;
    }
    if (!confirm('Deseja restaurar os dados salvos no Supabase? Os dados em memória do ERP serão sincronizados com as tabelas na nuvem.')) {
      return;
    }
    setFetching(true);
    try {
      const res = await SupabaseService.fetchFromSupabase(password);
      if (res.success && res.data) {
        if (loadDataFromRemote) {
          loadDataFromRemote(res.data);
        }
        showToast('Todos os dados do Supabase foram carregados no ERP!', 'success');
      } else {
        showToast('Falha ao importar do Supabase: ' + res.message, 'error');
      }
    } catch (e: any) {
      showToast('Erro ao importar: ' + e.message, 'error');
    } finally {
      setFetching(false);
    }
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SupabaseService.getSqlScript());
    setCopiedSql(true);
    showToast('Script SQL copiado! Cole no SQL Editor do Supabase.', 'info');
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const handleCopyUri = () => {
    const formattedUri = SupabaseService.getConnectionUrl({ ...config, password: password || '[SUA-SENHA]' });
    navigator.clipboard.writeText(formattedUri);
    setCopiedUri(true);
    showToast('URI de conexão copiada para a área de transferência!', 'info');
    setTimeout(() => setCopiedUri(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 via-teal-700 to-blue-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-emerald-200 border border-white/20 shadow-xs">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-base tracking-tight">Supabase PostgreSQL & Cloud Sync</h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[10px] font-bold border border-emerald-400/30">
                  {config.projectRef}
                </span>
              </div>
              <p className="text-xs text-emerald-100/90 font-mono flex items-center gap-1.5">
                <span>db.{config.projectRef}.supabase.co:5432</span>
                <span>·</span>
                <span className="text-[10px] text-emerald-200">PostgreSQL 15+</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`https://supabase.com/dashboard/project/${config.projectRef}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-100 text-xs font-semibold transition-colors"
              title="Abrir painel oficial do Supabase"
            >
              <span>Painel Supabase</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('status')}
            className={`py-3 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'status'
                ? 'border-emerald-600 text-emerald-800 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Conexão & Credenciais</span>
          </button>
          <button
            onClick={() => setActiveTab('sync')}
            className={`py-3 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'sync'
                ? 'border-emerald-600 text-emerald-800 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Sincronização em Massa</span>
          </button>
          <button
            onClick={() => setActiveTab('sql')}
            className={`py-3 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'sql'
                ? 'border-emerald-600 text-emerald-800 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Schema DDL & Tabelas</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-slate-700 text-xs">
          {activeTab === 'status' && (
            <div className="space-y-4">
              {/* Informative Card */}
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-emerald-900">
                    Sincronização Dual com Supabase (REST + PostgreSQL Direto)
                  </p>
                  <p className="text-emerald-800 text-[11px] leading-relaxed">
                    O FarmaCore suporta dois canais de comunicação com a sua nuvem Supabase:
                    <strong> PostgreSQL direto</strong> (ideal para backup completo, DDL e relatórios) e 
                    <strong> API REST/Realtime</strong> (para sincronização contínua de vendas, clientes e lotes).
                  </p>
                </div>
              </div>

              {/* Form de Configuração */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      URL da Instância Supabase
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://evcbrtpqhbiiliiklhbe.supabase.co"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-[11px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Host & Porta PostgreSQL
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={`${config.host}:${config.port} (db: ${config.database})`}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono text-[11px] text-slate-600 cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Chave Anon Key */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Chave Pública Supabase (Anon Key)
                    </label>
                    <a
                      href={`https://supabase.com/dashboard/project/${config.projectRef}/settings/api`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-0.5"
                    >
                      <span>Obter no painel Supabase API</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="relative">
                    <input
                      type={showAnonKey ? 'text' : 'password'}
                      value={anonKey}
                      onChange={(e) => setAnonKey(e.target.value)}
                      placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                      className="w-full pl-3 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAnonKey(!showAnonKey)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showAnonKey ? 'Ocultar' : 'Exibir'}
                    >
                      {showAnonKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Senha do Banco de Dados PostgreSQL (Database Password)
                    </label>
                    <a
                      href={`https://supabase.com/dashboard/project/${config.projectRef}/settings/database`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-0.5"
                    >
                      <span>Redefinir no painel se esqueceu</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Digite a senha criada no banco PostgreSQL do Supabase"
                      className="w-full pl-3 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showPassword ? 'Ocultar' : 'Exibir'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Action to Save */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleSaveCredentials}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Salvar Credenciais</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyUri}
                    className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[11px] rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                  >
                    {copiedUri ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedUri ? 'Copiado!' : 'Copiar URI PostgreSQL'}</span>
                  </button>
                </div>

                {/* URI Preview */}
                <div>
                  <div className="p-2.5 rounded-xl bg-slate-950 text-emerald-400 font-mono text-[10px] break-all select-all">
                    {SupabaseService.getConnectionUrl({ ...config, password: password || '[SUA-SENHA]' })}
                  </div>
                </div>
              </div>

              {/* Action Buttons: Dual Test */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={testingPg}
                  onClick={handleTestPostgres}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingPg ? 'animate-spin' : ''}`} />
                  {testingPg ? 'Testando PostgreSQL...' : 'Testar Conexão PostgreSQL'}
                </button>

                <button
                  type="button"
                  disabled={testingRest}
                  onClick={handleTestRest}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                >
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  {testingRest ? 'Testando REST...' : 'Testar Conexão REST (Anon)'}
                </button>
              </div>

              {/* Results */}
              {pgTestResult && (
                <div className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  pgTestResult.success 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {pgTestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold">
                      {pgTestResult.success ? 'Conexão Direta PostgreSQL Bem-sucedida!' : 'Erro na Conexão PostgreSQL'}
                    </div>
                    <div className="text-[11px] mt-0.5">{pgTestResult.message}</div>
                    {pgTestResult.latencyMs !== undefined && (
                      <div className="text-[10px] font-mono mt-1 text-emerald-700">
                        Latência da consulta: {pgTestResult.latencyMs}ms
                      </div>
                    )}
                  </div>
                </div>
              )}

              {restTestResult && (
                <div className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  restTestResult.success 
                    ? 'bg-blue-50 border-blue-200 text-blue-800' 
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {restTestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold">
                      {restTestResult.success ? 'Conexão REST @supabase/supabase-js Ativa!' : 'Erro na Conexão REST'}
                    </div>
                    <div className="text-[11px] mt-0.5">{restTestResult.message}</div>
                    {restTestResult.latencyMs !== undefined && (
                      <div className="text-[10px] font-mono mt-1 text-blue-700">
                        Latência REST: {restTestResult.latencyMs}ms
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'sync' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800 text-xs">Inventário de Dados para Sincronização</h3>
                    <p className="text-[11px] text-slate-500">
                      Último push: {config.lastSyncAt ? new Date(config.lastSyncAt).toLocaleString('pt-BR') : 'Ainda não sincronizado nesta sessão'}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    16 Módulos Prontos
                  </span>
                </div>

                {/* Entity counts badges */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
                    <span className="block font-black text-sm text-slate-900">{products.length}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Produtos</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
                    <span className="block font-black text-sm text-emerald-700">{totalBatches}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Lotes / PEPS</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
                    <span className="block font-black text-sm text-slate-900">{users.length}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Usuários RBAC</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
                    <span className="block font-black text-sm text-slate-900">{clients.length}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Clientes / CRM</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
                    <span className="block font-black text-sm text-slate-900">{sales.length}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Vendas Balcão</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
                    <span className="block font-black text-sm text-slate-900">{cashierSessions.length}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Sessões Caixa</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
                    <span className="block font-black text-sm text-slate-900">{financialEntries.length}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Financeiro</span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200 text-center">
                    <span className="block font-black text-sm text-slate-900">{auditLogs.length}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Logs Auditoria</span>
                  </div>
                </div>
              </div>

              {/* Progress bar if syncing */}
              {syncing && (
                <div className="space-y-1.5 p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                    <span>Enviando tabelas e lotes para o Supabase...</span>
                    <span>{syncProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-emerald-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${syncProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Sync Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-900 text-xs">
                    <UploadCloud className="w-4 h-4 text-emerald-600" />
                    <span>Upload Completo (Push para Nuvem)</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Transmite todas as filiais, usuários, produtos, lotes individuais com PEPS, clientes CRM, vendas e auditoria para o PostgreSQL.
                  </p>
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={handleSyncAll}
                    className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Sincronizando no Supabase...' : 'Sincronizar Tudo para o Supabase'}
                  </button>
                </div>

                <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/50 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-blue-900 text-xs">
                    <DownloadCloud className="w-4 h-4 text-blue-600" />
                    <span>Download Completo (Pull da Nuvem)</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Recupera o estado armazenado no Supabase para todas as filiais, produtos e movimentações, hidratando os dados ativos do ERP.
                  </p>
                  <button
                    type="button"
                    disabled={fetching}
                    onClick={handleFetchAll}
                    className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-50"
                  >
                    <DownloadCloud className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} />
                    {fetching ? 'Carregando Dados...' : 'Restaurar Dados do Supabase'}
                  </button>
                </div>
              </div>

              {/* Sync Stats Output */}
              {syncStats && (
                <div className="p-3.5 rounded-2xl bg-white border border-emerald-300 shadow-2xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Resumo de Registros Gravados no Supabase:
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-slate-700">
                    {Object.entries(syncStats).map(([key, count]) => (
                      <div key={key} className="p-1.5 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between">
                        <span className="text-slate-500">{key}:</span>
                        <strong>{String(count)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'sql' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-800 text-xs">Estrutura DDL Farmacêutica Completa</h3>
                  <p className="text-[11px] text-slate-500">
                    Você pode criar as tabelas automaticamente pelo botão abaixo ou colar o script no SQL Editor do Supabase.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={creatingTables}
                    onClick={handleCreateTables}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    <Server className={`w-3.5 h-3.5 ${creatingTables ? 'animate-spin' : ''}`} />
                    <span>{creatingTables ? 'Executando DDL...' : 'Criar Tabelas Automaticamente'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSql ? 'Copiado!' : 'Copiar SQL'}</span>
                  </button>
                </div>
              </div>

              {/* Table creation result */}
              {createTablesResult && (
                <div className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  createTablesResult.success 
                    ? 'bg-blue-50 border-blue-200 text-blue-800' 
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {createTablesResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold">{createTablesResult.message}</div>
                    {createTablesResult.tablesCreated && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {createTablesResult.tablesCreated.map(t => (
                          <span key={t} className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded font-mono text-[10px]">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                <pre className="p-4 text-[10px] font-mono text-emerald-400 overflow-x-auto max-h-[340px] leading-relaxed">
                  {SupabaseService.getSqlScript()}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            <span>PostgreSQL 15+ · Supabase Cloud · Região: sa-east-1 / us-west · RLS Habilitado</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 rounded-xl font-bold text-slate-700 transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
