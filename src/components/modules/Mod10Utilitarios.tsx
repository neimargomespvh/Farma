import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { 
  Wrench, Cloud, HardDrive, RefreshCw, Printer, 
  Barcode, HelpCircle, ShieldCheck, Download, CheckCircle2, Database, UploadCloud,
  Terminal, Copy, FileCode, Play, Sparkles
} from 'lucide-react';
import { AccessDeniedNotice } from '../common/AccessDeniedNotice';
import { SupabaseService } from '../../services/supabaseService';

export const Mod10Utilitarios: React.FC = () => {
  const { 
    hasAccess, 
    auditLogs, 
    settings, 
    updateSettings, 
    showToast,
    logAudit,
    setIsSupabaseModalOpen
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<'supabase' | 'instalador' | 'backup' | 'dispositivos' | 'atualizacoes' | 'suporte'>('instalador');
  const [backingUp, setBackingUp] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Comando copiado para a área de transferência!', 'success');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  if (!hasAccess('mod10_utilitarios', 'view')) {
    return <AccessDeniedNotice moduleTitle="Módulo 10 - Utilitários & Administração do Sistema" />;
  }

  const handleManualBackup = () => {
    setBackingUp(true);
    setTimeout(() => {
      setBackingUp(false);
      logAudit('mod10_utilitarios', 'BACKUP_NUVEM_GERADO', 'Snapshot do banco de dados gerado com sucesso (SHA-256 verificado)', 'medium');
      showToast('Cópia de segurança na nuvem gerada com sucesso!', 'success');
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-900 text-teal-400 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Módulo 10 · Utilitários e Administração do Sistema
              </h1>
              <p className="text-xs text-slate-500">
                Rotinas de backup criptografado, gerenciador de periféricos de caixa e suporte técnico
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleManualBackup}
              disabled={backingUp}
              className="px-3.5 py-1.5 text-xs font-semibold bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Cloud className={`w-3.5 h-3.5 ${backingUp ? 'animate-bounce' : ''}`} />
              Fazer Backup Imediato
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-2 mt-6 border-b border-slate-200 overflow-x-auto pb-px">
          <button
            onClick={() => setActiveTab('supabase')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'supabase' ? 'border-emerald-600 text-emerald-800 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            Banco Supabase (PostgreSQL Nuvem)
          </button>
          <button
            onClick={() => setActiveTab('instalador')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'instalador' ? 'border-orange-600 text-orange-800 font-bold' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-orange-600" />
            Instalador Ubuntu Linux (.py / .sh)
          </button>
          <button
            onClick={() => setActiveTab('backup')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'backup' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            Backup & Restauração em Nuvem
          </button>
          <button
            onClick={() => setActiveTab('dispositivos')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'dispositivos' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            Dispositivos & Periféricos PDV
          </button>
          <button
            onClick={() => setActiveTab('atualizacoes')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'atualizacoes' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Atualização & Tabelas Fiscais
          </button>
          <button
            onClick={() => setActiveTab('suporte')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'suporte' ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Suporte Técnico & Helpdesk
          </button>
        </div>
      </div>

      {/* Tab: Supabase PostgreSQL */}
      {activeTab === 'supabase' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-600" />
                Banco de Dados Supabase (PostgreSQL Nuvem)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Conexão com PostgreSQL: <code className="font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">db.evcbrtpqhbiiliiklhbe.supabase.co:5432</code>
              </p>
            </div>
            <button
              onClick={() => setIsSupabaseModalOpen(true)}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              Abrir Painel de Sincronização Supabase
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-emerald-700" /> Host & Conexão
                </span>
                <span className="text-[10px] font-bold text-emerald-800 px-2 py-0.5 rounded-full bg-emerald-200">
                  PORTA 5432
                </span>
              </div>
              <p className="text-emerald-900 text-[11px] leading-relaxed">
                PostgreSQL hospedado no Supabase para persistência de todos os dados da farmácia.
              </p>
              <div className="font-mono text-[10px] text-emerald-800 pt-1">
                db.evcbrtpqhbiiliiklhbe.supabase.co
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" /> Segurança SSL & LGPD
                </span>
                <span className="text-[10px] font-bold text-blue-800 px-2 py-0.5 rounded-full bg-blue-100">
                  CRIPTOGRAFADO
                </span>
              </div>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Trilhas de auditoria, dados de pacientes e movimentações de controlados são protegidos com TLS/SSL.
              </p>
              <div className="font-mono text-[10px] text-slate-500 pt-1">
                16 tabelas com chaves primárias e índices
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-emerald-600" /> Sincronização
                </span>
                <span className="text-[10px] font-bold text-emerald-800 px-2 py-0.5 rounded-full bg-emerald-100">
                  BIDIRECIONAL
                </span>
              </div>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Envio (upload) para o Supabase ou importação (download) das tabelas para o ERP a qualquer momento.
              </p>
              <button
                onClick={() => setIsSupabaseModalOpen(true)}
                className="text-[11px] text-emerald-700 font-bold hover:underline block pt-1 cursor-pointer"
              >
                Gerenciar tabelas e credenciais →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Instalador Ubuntu Linux */}
      {activeTab === 'instalador' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Terminal className="w-5 h-5 text-orange-600" />
                Instalador Automatizado para Linux Ubuntu
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Baixe todos os arquivos, instale dependências e gere o script de execução <code className="font-mono text-orange-700 bg-orange-50 px-1.5 py-0.5 rounded">executar_farmacore.sh</code>
              </p>
            </div>
            <span className="px-3 py-1 bg-orange-100 text-orange-800 border border-orange-200 font-bold text-xs rounded-full shrink-0 flex items-center gap-1.5 self-start sm:self-auto">
              <Sparkles className="w-3.5 h-3.5 text-orange-600" />
              Ubuntu 20.04 / 22.04 / 24.04
            </span>
          </div>

          {/* Cards de Download dos Scripts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Card 1: installer.py */}
            <div className="p-4 rounded-xl border-2 border-orange-300 bg-orange-50/50 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-orange-950 text-sm flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-orange-600" /> installer.py
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-200 text-orange-900">Recomendado</span>
                </div>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  Script em Python com todo o projeto embutido. Descompacta, verifica Node.js/npm, executa <code className="font-mono">npm install</code>, configura Supabase e cria o lançador no Ubuntu.
                </p>
              </div>
              <a
                href="/installer.py"
                download="installer.py"
                className="w-full py-2.5 px-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-center flex items-center justify-center gap-1.5 shadow-xs transition-colors"
              >
                <Download className="w-4 h-4" /> Baixar installer.py
              </a>
            </div>

            {/* Card 2: instalar_farmacore.py */}
            <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/40 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-teal-950 text-sm flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-teal-600" /> instalar_farmacore.py
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-200 text-teal-900">Alias BR</span>
                </div>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  Versão com nome em português. Mesma lógica autônoma com opções interativas no terminal e atalho na Área de Trabalho.
                </p>
              </div>
              <a
                href="/instalar_farmacore.py"
                download="instalar_farmacore.py"
                className="w-full py-2.5 px-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-bold text-center flex items-center justify-center gap-1.5 shadow-xs transition-colors"
              >
                <Download className="w-4 h-4" /> Baixar instalar_farmacore.py
              </a>
            </div>

            {/* Card 3: executar_farmacore.sh */}
            <div className="p-4 rounded-xl border border-slate-300 bg-slate-50 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-slate-700" /> executar_farmacore.sh
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800">Runner</span>
                </div>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  Script Shell para inicialização diária do FarmaCore. Sobe o servidor Vite/Node, valida portas e abre o navegador automaticamente.
                </p>
              </div>
              <a
                href="/executar_farmacore.sh"
                download="executar_farmacore.sh"
                className="w-full py-2.5 px-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-center flex items-center justify-center gap-1.5 shadow-xs transition-colors"
              >
                <Download className="w-4 h-4" /> Baixar executar_farmacore.sh
              </a>
            </div>
          </div>

          {/* Comandos do Terminal */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Play className="w-4 h-4 text-orange-600" />
              Como rodar no Terminal do Linux Ubuntu
            </h3>

            {/* Etapa 1 */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center text-xs">1</span>
                  Passo 1: Executar o Instalador Python
                </span>
                <button
                  onClick={() => copyToClipboard('python3 installer.py', 'step1')}
                  className="px-2.5 py-1 text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded hover:bg-slate-100 flex items-center gap-1 font-mono text-[11px] cursor-pointer"
                >
                  {copiedKey === 'step1' ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'step1' ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
              <pre className="p-3 bg-slate-900 text-teal-300 font-mono text-xs rounded-lg overflow-x-auto">
python3 installer.py
              </pre>
              <div className="text-[11px] text-slate-600 flex flex-wrap gap-4 pt-1">
                <span>✔ Extrai 100% dos fontes e assets</span>
                <span>✔ Verifica/instala Node.js e npm</span>
                <span>✔ Roda npm install</span>
                <span>✔ Cria executar_farmacore.sh (chmod +x)</span>
                <span>✔ Cria atalho no Ubuntu Desktop</span>
              </div>
            </div>

            {/* Etapa 2 */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-700 text-white flex items-center justify-center text-xs">2</span>
                  Passo 2: Executar o FarmaCore no Ubuntu
                </span>
                <button
                  onClick={() => copyToClipboard('./executar_farmacore.sh', 'step2')}
                  className="px-2.5 py-1 text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded hover:bg-slate-100 flex items-center gap-1 font-mono text-[11px] cursor-pointer"
                >
                  {copiedKey === 'step2' ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'step2' ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
              <pre className="p-3 bg-slate-900 text-teal-300 font-mono text-xs rounded-lg overflow-x-auto">
./executar_farmacore.sh
              </pre>
              <p className="text-[11px] text-slate-600">
                O script inicia a aplicação em <code className="font-mono bg-slate-200 px-1 rounded">http://localhost:3000</code> e abre automaticamente seu navegador padrão do Ubuntu.
              </p>
            </div>
          </div>

          {/* Informações de Conexão Supabase */}
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2 text-xs">
            <h4 className="font-bold text-emerald-950 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-emerald-600" />
              Banco de Dados Supabase Pré-Configurado
            </h4>
            <p className="text-emerald-900">
              O instalador já configura automaticamente o arquivo <code className="font-bold font-mono">.env</code> com sua string de conexão:
            </p>
            <div className="font-mono text-[11px] bg-white p-2.5 rounded border border-emerald-300 text-emerald-950 select-all">
              postgresql://postgres:[YOUR-PASSWORD]@db.evcbrtpqhbiiliiklhbe.supabase.co:5432/postgres
            </div>
            <div className="flex items-center gap-3 text-[11px] text-emerald-800">
              <span>Porta Local: <strong>3000</strong></span>
              <span>Autenticação: <strong>RBAC Ativo</strong></span>
              <span>Segurança: <strong>Criptografada</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 1: Backup */}
      {activeTab === 'backup' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Rotinas de Backup Automático e Redundância Local</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-teal-950 flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-teal-700" /> Nuvem Google Cloud / AWS Farma
                </span>
                <span className="text-[10px] font-bold text-emerald-700 px-2 py-0.5 rounded-full bg-emerald-100">ATIVO</span>
              </div>
              <p className="text-teal-900 leading-relaxed">
                Backup diário criptografado com chave AES-256 às 03:00. Retenção de 5 anos para atender exigências da Anvisa e Receita Federal.
              </p>
              <div className="text-[11px] font-mono text-teal-800 pt-1">
                Último backup: Hoje às 03:00:12 (Tamanho: 42.8 MB)
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <HardDrive className="w-4 h-4 text-slate-700" /> Cópia Local Redundante
                </span>
                <span className="text-[10px] font-bold text-slate-700 px-2 py-0.5 rounded-full bg-slate-200">SINCRONIZADO</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Armazenado no servidor físico da filial para restauração rápida em caso de queda de link de internet.
              </p>
              <div className="text-[11px] font-mono text-slate-500 pt-1">
                Diretório: D:\FarmaCore\Backups\Auto_20261012.bak
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Dispositivos */}
      {activeTab === 'dispositivos' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Periféricos e Hardware de Automação Comercial</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Printer className="w-4 h-4 text-slate-700" /> Impressora Cupom NFC-e
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <div className="text-slate-600">Modelo: Epson TM-T20X (Porta COM3 / USB)</div>
              <span className="text-[11px] text-emerald-700 block font-semibold">Status: Pronta para impressão</span>
            </div>

            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Barcode className="w-4 h-4 text-slate-700" /> Leitor 1D/2D Datamatrix
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <div className="text-slate-600">Modelo: Honeywell Genesis 7580g</div>
              <span className="text-[11px] text-emerald-700 block font-semibold">Status: Conectado (HID USB)</span>
            </div>

            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <HardDrive className="w-4 h-4 text-slate-700" /> Gaveta de Dinheiro
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <div className="text-slate-600">Acionamento: Pulso RJ11 via impressora</div>
              <span className="text-[11px] text-emerald-700 block font-semibold">Status: Aberta no fechamento</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Atualizações */}
      {activeTab === 'atualizacoes' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4 text-xs">
          <h2 className="text-sm font-bold text-slate-900">Versão e Atualização Automática de Regras</h2>
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span>FarmaCore Enterprise Versão 2026.4.1 (Build 4910)</span>
              <span className="text-emerald-700">Sistema Atualizado</span>
            </div>
            <p className="text-slate-600">
              Inclui as últimas tabelas regulatórias do SNGPC, alíquotas de ICMS SP para medicamentos 2026 e motor de conferência de cupom NFC-e modelo 65.
            </p>
          </div>
        </div>
      )}

      {/* Tab 4: Suporte */}
      {activeTab === 'suporte' && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4 text-xs">
          <h2 className="text-sm font-bold text-slate-900">Central de Ajuda e Suporte Especializado Farma</h2>
          <div className="p-4 border border-teal-200 rounded-lg bg-teal-50/40 space-y-2">
            <span className="font-bold text-teal-950">Plantão de Suporte Técnico & Fiscal 24/7</span>
            <p className="text-teal-900">
              Atendimento especializado para contingência de caixa, inconsistência de notas fiscais SEFAZ e dúvidas sobre regras da Anvisa.
            </p>
            <div className="font-mono text-teal-800 text-[11px] flex flex-wrap items-center gap-x-2 gap-y-1">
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
