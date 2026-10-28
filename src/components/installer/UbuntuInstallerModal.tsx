import React, { useState } from 'react';
import { 
  Terminal, Download, CheckCircle2, Copy, FileCode, Play, 
  ExternalLink, HardDrive, ShieldCheck, Cpu, X, Sparkles, AlertCircle, Archive
} from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';

interface UbuntuInstallerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UbuntuInstallerModal: React.FC<UbuntuInstallerModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = usePharmacy();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Comando copiado para a área de transferência!', 'success');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleDownloadFile = async (filename: string, mimeType = 'text/x-python;charset=utf-8') => {
    try {
      setIsDownloading(filename);
      showToast(`Iniciando download de ${filename}...`, 'info');
      const res = await fetch(`/${filename}`);
      if (!res.ok) throw new Error('Falha ao baixar o arquivo');
      
      const blob = await res.blob();
      
      // Checagem de segurança para garantir que não veio página HTML de erro
      const firstChunk = await blob.slice(0, 100).text();
      if (firstChunk.trim().startsWith('<!DOCTYPE') || firstChunk.trim().startsWith('<html') || firstChunk.includes('min-height: 100vh')) {
        showToast('Erro: O servidor retornou uma página HTML em vez do arquivo de instalação. Tente baixar o arquivo ZIP.', 'error');
        setIsDownloading(null);
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`${filename} baixado com sucesso! Salvo na sua pasta de Downloads.`, 'success');
    } catch (err) {
      showToast(`Erro ao baixar ${filename}.`, 'error');
    } finally {
      setIsDownloading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white flex items-center justify-between border-b border-slate-700/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight">Instalador Python para Linux Ubuntu</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/20 text-orange-300 border border-orange-500/30">
                  Ubuntu 20.04 / 22.04 / 24.04
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Baixe o instalador automatizado ou o pacote ZIP com o sistema farmacêutico completo
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700">
          {/* Card de Alerta sobre o erro SyntaxError: invalid decimal literal min-height */}
          <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-xl text-amber-950 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Atenção: Por que ocorreu o erro "min-height: 100vh; SyntaxError"?</span>
            </div>
            <p className="text-[11px] text-amber-900 leading-relaxed">
              Esse erro acontece quando o arquivo <code className="font-mono bg-amber-200 px-1 rounded font-bold">installer.py</code> foi baixado via <code className="font-mono bg-amber-200 px-1 rounded">wget/curl</code> sem estar autenticado no navegador, o que faz o servidor salvar uma página HTML de login do Google em vez do código Python real.
            </p>
            <p className="text-[11px] text-amber-900 leading-relaxed">
              <strong>Como resolver:</strong> Clique diretamente nos botões abaixo dentro deste navegador para baixar o arquivo genuíno para sua pasta de Downloads.
            </p>
          </div>

          {/* Quick Action Download Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* setup_full.py - NOVO SCRIPT FULL TUDO-EM-UM */}
            <div className="p-3.5 rounded-xl border-2 border-emerald-500 bg-gradient-to-b from-emerald-50 to-emerald-100/60 flex flex-col justify-between space-y-2.5 shadow-sm ring-2 ring-emerald-400/30">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-emerald-600" /> setup_full.py
                  </span>
                  <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-emerald-600 text-white shadow-2xs">FULL 100%</span>
                </div>
                <p className="text-emerald-950/80 text-[11px] mt-1 font-medium leading-normal">
                  Cria <strong>.venv</strong>, pastas, restaura arquivos, instala npm, <strong>testa DB Supabase</strong> e abre no navegador.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadFile('setup_full.py')}
                disabled={isDownloading === 'setup_full.py'}
                className="w-full py-2 px-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-lg font-bold text-center flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isDownloading === 'setup_full.py' ? 'Baixando...' : 'Baixar setup_full.py'}</span>
              </button>
            </div>

            {/* setup_full.sh - Runner Shell */}
            <div className="p-3.5 rounded-xl border border-teal-300 bg-teal-50/60 flex flex-col justify-between space-y-2.5 shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-teal-950 text-xs flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-teal-700" /> setup_full.sh
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-teal-200 text-teal-900">Bash Shell</span>
                </div>
                <p className="text-slate-600 text-[11px] mt-1 leading-normal">
                  Inicializador Bash nativo para terminal Linux Ubuntu com detecção automática do Python 3.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadFile('setup_full.sh', 'application/x-sh')}
                disabled={isDownloading === 'setup_full.sh'}
                className="w-full py-2 px-2 bg-teal-700 hover:bg-teal-800 active:scale-95 text-white rounded-lg font-bold text-center flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isDownloading === 'setup_full.sh' ? 'Baixando...' : 'Baixar setup_full.sh'}</span>
              </button>
            </div>

            {/* farmacore.zip */}
            <div className="p-3.5 rounded-xl border-2 border-blue-300 bg-blue-50/50 flex flex-col justify-between space-y-2.5 shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-950 text-xs flex items-center gap-1.5">
                    <Archive className="w-4 h-4 text-blue-600" /> farmacore.zip
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-200 text-blue-900">ZIP Puro</span>
                </div>
                <p className="text-slate-600 text-[11px] mt-1 leading-normal">
                  Arquivo ZIP contendo todos os módulos, schemas, documentação e migrations SQL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadFile('farmacore.zip', 'application/zip')}
                disabled={isDownloading === 'farmacore.zip'}
                className="w-full py-2 px-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-lg font-bold text-center flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isDownloading === 'farmacore.zip' ? 'Baixando...' : 'Baixar farmacore.zip'}</span>
              </button>
            </div>

            {/* atualizar_e_executar.py */}
            <div className="p-3.5 rounded-xl border border-slate-300 bg-slate-50 flex flex-col justify-between space-y-2.5 shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 truncate">
                    <FileCode className="w-4 h-4 text-slate-600" /> atualizar_e_executar.py
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-200 text-slate-700">Autônomo</span>
                </div>
                <p className="text-slate-600 text-[11px] mt-1 leading-normal">
                  Script de sincronização incremental para atualização de instâncias já existentes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadFile('atualizar_e_executar.py')}
                disabled={isDownloading === 'atualizar_e_executar.py'}
                className="w-full py-2 px-2 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white rounded-lg font-bold text-center flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isDownloading === 'atualizar_e_executar.py' ? 'Baixando...' : 'Baixar Atualizador'}</span>
              </button>
            </div>
          </div>

          {/* Passo a Passo no Terminal Ubuntu */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Como executar no terminal do Ubuntu (Passo a Passo)
            </h3>

            {/* Opção Recomendada: Via setup_full.py */}
            <div className="p-4 rounded-xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50/80 to-teal-50/60 space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-950 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">★</span>
                  Comando Full Tudo-em-Um (Cria .venv, Pastas, Instala Tudo, Testa DB e Executa):
                </span>
                <button
                  onClick={() => copyToClipboard('python3 setup_full.py', 'step_full')}
                  className="px-2.5 py-1 text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded hover:bg-slate-100 flex items-center gap-1 font-mono text-[11px] cursor-pointer shadow-2xs"
                >
                  {copiedKey === 'step_full' ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'step_full' ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
              <p className="text-slate-600 text-xs">
                Se você baixou na pasta Downloads ou está na pasta do projeto, execute no terminal:
              </p>
              <pre className="p-3 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-lg overflow-x-auto">
python3 setup_full.py
              </pre>
              <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500">
                <span>Ou copie o arquivo da pasta Downloads: <code className="font-mono bg-white/80 px-1 py-0.5 rounded border border-slate-200">cp ~/Downloads/setup_full.py . && python3 setup_full.py</code></span>
              </div>
            </div>

            {/* Opção 2: Runner Shell nativo setup_full.sh */}
            <div className="p-4 rounded-xl border border-teal-300 bg-teal-50/40 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-teal-700 text-white flex items-center justify-center text-xs">2</span>
                  Executar via Shell Script direto (Linux Ubuntu):
                </span>
                <button
                  onClick={() => copyToClipboard('chmod +x setup_full.sh && ./setup_full.sh', 'step_sh')}
                  className="px-2.5 py-1 text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded hover:bg-slate-100 flex items-center gap-1 font-mono text-[11px] cursor-pointer"
                >
                  {copiedKey === 'step_sh' ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'step_sh' ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
              <pre className="p-3 bg-slate-900 text-teal-300 font-mono text-[11px] rounded-lg overflow-x-auto">
chmod +x setup_full.sh && ./setup_full.sh
              </pre>
            </div>

            {/* Opção 3: Via farmacore.zip direto */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">3</span>
                  Se preferir descompactar o farmacore.zip manualmente:
                </span>
                <button
                  onClick={() => copyToClipboard('unzip -o ~/Downloads/farmacore.zip && npm install && npm run dev', 'step_zip')}
                  className="px-2.5 py-1 text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded hover:bg-slate-100 flex items-center gap-1 font-mono text-[11px] cursor-pointer"
                >
                  {copiedKey === 'step_zip' ? <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'step_zip' ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
              <pre className="p-3 bg-slate-900 text-blue-300 font-mono text-[11px] rounded-lg overflow-x-auto">
unzip -o ~/Downloads/farmacore.zip && npm install && npm run dev
              </pre>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            FarmaCore ERP · Conexão Supabase PostgreSQL integrada
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
