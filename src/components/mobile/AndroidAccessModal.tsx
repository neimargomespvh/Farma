import React, { useState, useEffect } from 'react';
import { 
  Smartphone, Wifi, Globe, Download, QrCode, Copy, Check, 
  Terminal, ShieldCheck, ArrowRight, X, ExternalLink, HardDrive, 
  Layers, CheckCircle2, AlertCircle, Share2
} from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';

interface AndroidAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NetworkInfo {
  port: number;
  localIps: string[];
  primaryLocalIp: string;
  onlineUrl: string;
}

export const AndroidAccessModal: React.FC<AndroidAccessModalProps> = ({ isOpen, onClose }) => {
  const { dataMode, isCloudActive } = usePharmacy();
  const [activeTab, setActiveTab] = useState<'pwa' | 'apk' | 'server'>('pwa');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  const [networkInfo, setNetworkInfo] = useState<NetworkInfo>({
    port: 3000,
    localIps: [],
    primaryLocalIp: '192.168.1.100',
    onlineUrl: typeof window !== 'undefined' ? window.location.origin : 'https://ais-dev-f3ix4yws4ztwycs5jwapu4-136320041262.us-west2.run.app'
  });

  useEffect(() => {
    // Escuta evento do navegador para instalação PWA direta
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Busca IPs locais e info do servidor
    fetch('/api/network-info')
      .then(res => res.json())
      .then(data => {
        if (data && data.localIps) {
          setNetworkInfo({
            port: data.port || 3000,
            localIps: data.localIps,
            primaryLocalIp: data.primaryLocalIp || data.localIps[0] || 'localhost',
            onlineUrl: data.onlineUrl || window.location.origin
          });
        }
      })
      .catch(() => {
        // Fallback para hostname atual
        if (typeof window !== 'undefined') {
          setNetworkInfo(prev => ({
            ...prev,
            onlineUrl: window.location.origin,
            primaryLocalIp: window.location.hostname
          }));
        }
      });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  if (!isOpen) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : networkInfo.onlineUrl;
  const localLanUrl = `http://${networkInfo.primaryLocalIp}:${networkInfo.port}`;
  const displayOnlineUrl = currentOrigin.startsWith('http') ? currentOrigin : networkInfo.onlineUrl;

  const activeUrlForQr = activeTab === 'server' ? localLanUrl : displayOnlineUrl;
  const qrCodeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(activeUrlForQr)}`;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleInstallPwa = async () => {
    if (!deferredPrompt) {
      alert('Para instalar no Android:\n1. Toque nos 3 pontos do Chrome (canto superior direito)\n2. Selecione "Adicionar à tela inicial" ou "Instalar aplicativo"');
      return;
    }
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === 'accepted') {
      setInstallSuccess(true);
      setDeferredPrompt(null);
      setIsInstallable(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-linear-to-r from-[#0057b8] to-teal-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-xs border border-white/20">
              <Smartphone className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg">Acesso Android, Celular & Servidor Híbrido</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-400 text-emerald-950">
                  Online + Local
                </span>
              </div>
              <p className="text-xs text-blue-100">
                Acesse o FarmaCore no celular Android, tablet ou terminais de balcão via Wi-Fi ou Nuvem
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-3 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('pwa')}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'pwa'
                ? 'border-[#0057b8] text-[#0057b8]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>1. Instalar no Android (PWA)</span>
            <span className="text-[9px] bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-bold">Recomendado</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('apk')}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'apk'
                ? 'border-[#0057b8] text-[#0057b8]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>2. Gerador de APK Nativo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('server')}
            className={`pb-2.5 px-3 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'server'
                ? 'border-[#0057b8] text-[#0057b8]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Wifi className="w-4 h-4" />
            <span>3. Servidor Local & Rede</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-slate-800 text-sm">

          {/* TAB 1: PWA (Instantâneo no Celular) */}
          {activeTab === 'pwa' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-emerald-950 text-sm">O FarmaCore ERP já é um Progressive Web App (PWA) Completo</h4>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    Você não precisa de lojas de aplicativos nem compilação manual para ter o app no Android.
                    Ao abrir a URL no Google Chrome, ele se instala como um <strong>aplicativo nativo de tela cheia</strong>, com ícone na área de trabalho e <strong>banco de dados offline (IndexedDB)</strong>.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                {/* QR Code */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col items-center text-center space-y-3">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-[#0057b8]" />
                    Aponte a câmera do seu celular Android:
                  </span>
                  
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 shadow-xs">
                    <img
                      src={qrCodeImageUrl}
                      alt="QR Code de Acesso Android"
                      className="w-44 h-44 object-contain rounded"
                    />
                  </div>

                  <span className="text-[11px] text-slate-500">
                    Ao escanear, o FarmaCore abrirá direto no seu navegador Android.
                  </span>
                </div>

                {/* Passo a passo */}
                <div className="space-y-3">
                  <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                    Como instalar no Android em 2 passos:
                  </h5>

                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="w-5 h-5 rounded-full bg-[#0057b8] text-white flex items-center justify-center text-xs font-bold shrink-0">1</span>
                      <div className="text-xs">
                        <strong>Abra a URL no Chrome do celular:</strong>
                        <div className="mt-1 flex items-center gap-1 bg-white px-2 py-1 rounded border border-slate-200 text-slate-700 font-mono text-[11px] truncate">
                          <span className="truncate">{displayOnlineUrl}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(displayOnlineUrl, 'online-url')}
                            className="ml-auto text-slate-400 hover:text-slate-700"
                            title="Copiar URL"
                          >
                            {copiedKey === 'online-url' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="w-5 h-5 rounded-full bg-[#0057b8] text-white flex items-center justify-center text-xs font-bold shrink-0">2</span>
                      <p className="text-xs text-slate-700">
                        Toque nos <strong>3 pontinhos</strong> do Chrome e selecione <strong>"Adicionar à tela inicial"</strong> ou <strong>"Instalar aplicativo"</strong>.
                      </p>
                    </div>

                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="w-5 h-5 rounded-full bg-[#0057b8] text-white flex items-center justify-center text-xs font-bold shrink-0">3</span>
                      <p className="text-xs text-slate-700">
                        <strong>Pronto!</strong> O ícone da UbjFarma aparecerá junto aos seus outros apps, funcionando mesmo se a internet cair.
                      </p>
                    </div>
                  </div>

                  {/* Botão de instalação direta se suportado */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleInstallPwa}
                      className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>{installSuccess ? 'Instalação Solicitada com Sucesso!' : 'Instalar UbjFarma no Dispositivo Agora'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GERADOR DE APK NATIVO */}
          {activeTab === 'apk' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
                <Terminal className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-blue-950 text-sm">Geração de APK Android UbjFarma (.apk)</h4>
                  <p className="text-xs text-blue-800 leading-relaxed">
                    Você pode gerar o APK diretamente pela nuvem (GitHub Actions sem instalar nada) ou localmente em qualquer computador (Windows, Linux ou Mac) usando nossos scripts automatizados.
                  </p>
                </div>
              </div>

              {/* Destaque: GitHub Actions */}
              <div className="p-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-xl shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded text-[10px] font-bold uppercase tracking-wider">
                      Recomendado • 100% em Nuvem
                    </span>
                    <h5 className="font-bold text-sm text-white">Compilar APK no GitHub Actions</h5>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Como seu repositório já está sincronizado, o GitHub compila o arquivo <strong>UbjFarma-ERP-v1.0.apk</strong> de graça e disponibiliza o download direto em menos de 2 minutos.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href="https://github.com/neimargomespvh/Farma/actions"
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 bg-[#0057b8] hover:bg-blue-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <span>Ir para GitHub Actions (Compilar APK)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="space-y-3">
                <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                  Ou Execute Localmente no Terminal (1 Comando):
                </h5>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Linux / Mac */}
                  <div className="bg-slate-900 text-slate-100 rounded-xl p-3.5 font-mono text-xs space-y-2">
                    <div className="flex items-center justify-between text-slate-400 text-[11px] pb-1 border-b border-slate-800">
                      <span>Linux / Ubuntu / macOS</span>
                      <button
                        type="button"
                        onClick={() => handleCopy('bash scripts/gerar_apk.sh', 'apk-sh')}
                        className="text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'apk-sh' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Copiar</span>
                      </button>
                    </div>
                    <p className="text-amber-200">bash scripts/gerar_apk.sh</p>
                  </div>

                  {/* Windows / Python */}
                  <div className="bg-slate-900 text-slate-100 rounded-xl p-3.5 font-mono text-xs space-y-2">
                    <div className="flex items-center justify-between text-slate-400 text-[11px] pb-1 border-b border-slate-800">
                      <span>Windows / Qualquer SO (Python)</span>
                      <button
                        type="button"
                        onClick={() => handleCopy('python scripts/gerar_apk.py', 'apk-py')}
                        className="text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'apk-py' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>Copiar</span>
                      </button>
                    </div>
                    <p className="text-teal-300">python scripts/gerar_apk.py</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <a
                    href="/gerar_apk_android.sh"
                    download="gerar_apk.sh"
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center gap-2.5 transition-colors group cursor-pointer"
                  >
                    <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg group-hover:bg-emerald-200">
                      <Download className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900">Baixar gerar_apk.sh</div>
                      <div className="text-[10px] text-slate-500">Para Linux/macOS</div>
                    </div>
                  </a>

                  <a
                    href="/gerar_apk.py"
                    download="gerar_apk.py"
                    className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center gap-2.5 transition-colors group cursor-pointer"
                  >
                    <div className="p-1.5 bg-blue-100 text-blue-800 rounded-lg group-hover:bg-blue-200">
                      <Download className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900">Baixar gerar_apk.py</div>
                      <div className="text-[10px] text-slate-500">Multiplataforma</div>
                    </div>
                  </a>

                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2.5">
                    <div className="p-1.5 bg-purple-100 text-purple-800 rounded-lg">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-900">br.com.ubjfarma.erp</div>
                      <div className="text-[10px] text-slate-500">Câmera, BT e Rede</div>
                    </div>
                  </div>
                </div>

                {/* Passos Android Studio */}
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5">
                  <h6 className="font-bold text-xs text-slate-900">Compilar via Android Studio (Opcional):</h6>
                  <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1 pl-1">
                    <li>Execute um dos scripts acima para inicializar a pasta <code>./android</code>.</li>
                    <li>Abra o <strong>Android Studio</strong> e clique em <strong>Open</strong> selecionando a pasta <code>./android</code>.</li>
                    <li>Vá no menu superior: <strong>Build → Build Bundle(s) / APK(s) → Build APK(s)</strong>.</li>
                    <li>O APK final estará em <code>android/app/build/outputs/apk/debug/app-debug.apk</code>.</li>
                  </ol>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SERVIDOR LOCAL E ONLINE */}
          {activeTab === 'server' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                <Wifi className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-amber-950 text-sm">Arquitetura Híbrida: Servidor Local na Rede + Nuvem Online</h4>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    O FarmaCore permite que você rode o servidor localmente no computador da farmácia (para alta velocidade e contingência sem internet) e sincronize tudo automaticamente com o <strong>Supabase PostgreSQL na Nuvem</strong>.
                  </p>
                </div>
              </div>

              {/* Status dos Ambientes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Local */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-emerald-600" />
                      1. Servidor Local (Rede Wi-Fi / LAN)
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      0.0.0.0:{networkInfo.port}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    Outros computadores, celulares e tablets conectados na mesma rede Wi-Fi da farmácia acessam por:
                  </p>

                  <div className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between font-mono text-xs">
                    <span className="text-[#0057b8] font-bold">{localLanUrl}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(localLanUrl, 'lan-url')}
                      className="text-slate-400 hover:text-slate-700"
                      title="Copiar URL Local"
                    >
                      {copiedKey === 'lan-url' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <a
                      href="/iniciar_servidor_local.sh"
                      download="iniciar_servidor_local.sh"
                      className="flex-1 py-1.5 px-2.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 text-[11px] font-bold text-center transition-colors"
                    >
                      Script Linux (.sh)
                    </a>
                    <a
                      href="/iniciar_servidor_local.bat"
                      download="iniciar_servidor_local.bat"
                      className="flex-1 py-1.5 px-2.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 text-[11px] font-bold text-center transition-colors"
                    >
                      Script Windows (.bat)
                    </a>
                  </div>
                </div>

                {/* Online */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-blue-600" />
                      2. Servidor Online (Nuvem / Supabase)
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isCloudActive ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>
                      {isCloudActive ? 'PostgreSQL Conectado' : 'Modo Local'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    Acesso global seguro de qualquer lugar pelo navegador (4G, 5G, computadores remotos):
                  </p>

                  <div className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between font-mono text-xs">
                    <span className="text-blue-700 font-bold truncate">{displayOnlineUrl}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(displayOnlineUrl, 'online-url-tab3')}
                      className="text-slate-400 hover:text-slate-700 ml-2 shrink-0"
                      title="Copiar URL Online"
                    >
                      {copiedKey === 'online-url-tab3' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-500 pt-1">
                    Banco de Dados: <code>db.evcbrtpqhbiiliiklhbe.supabase.co</code>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Servidor ativo em 0.0.0.0:{networkInfo.port} (Híbrido LAN/Nuvem)</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg text-xs transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
