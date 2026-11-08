import React, { useState } from 'react';
import { 
  ShieldAlert, Lock, Key, Clock, AlertTriangle, CheckCircle2, 
  Copy, Check, Phone, Mail, HelpCircle, Download, RefreshCw, 
  CreditCard, QrCode, ArrowRight, FileSpreadsheet, Sparkles
} from 'lucide-react';
import { SubscriptionInfo } from '../../types/pharmacy';
import { BrandLogo } from '../common/BrandLogo';
import { StorageService } from '../../services/storage';

interface SubscriptionLockScreenProps {
  subscription: SubscriptionInfo;
  onApplyLicenseKey: (key: string) => { success: boolean; message: string };
  onApplyEmergencyCode: (code: string) => { success: boolean; message: string };
  onRenewDays: (days: number) => void;
  onResetSubscription?: () => void;
}

export const SubscriptionLockScreen: React.FC<SubscriptionLockScreenProps> = ({
  subscription,
  onApplyLicenseKey,
  onApplyEmergencyCode,
  onRenewDays,
  onResetSubscription
}) => {
  const [licenseInput, setLicenseInput] = useState('');
  const [emergencyInput, setEmergencyInput] = useState('');
  const [activeTab, setActiveTab] = useState<'pix' | 'key' | 'emergency'>('pix');
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseInput.trim()) return;
    const result = onApplyLicenseKey(licenseInput);
    setFeedback({
      message: result.message,
      type: result.success ? 'success' : 'error'
    });
    if (result.success) {
      setLicenseInput('');
    }
  };

  const handleEmergencySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emergencyInput.trim()) return;
    const result = onApplyEmergencyCode(emergencyInput);
    setFeedback({
      message: result.message,
      type: result.success ? 'success' : 'error'
    });
    if (result.success) {
      setEmergencyInput('');
    }
  };

  const handleCopyPix = () => {
    navigator.clipboard.writeText(subscription.pixKey);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 3000);
  };

  const handleExportEmergencyBackup = () => {
    setIsExporting(true);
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
      downloadAnchor.setAttribute("download", `UbjFarma-Backup-Emergencial-${subscription.cnpj.replace(/\D/g, '')}-${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setFeedback({
        message: 'Backup emergencial exportado com sucesso! Seus dados fiscais e de estoque estão salvos.',
        type: 'success'
      });
    } catch (e) {
      setFeedback({
        message: 'Erro ao gerar backup emergencial.',
        type: 'error'
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Formata data brasileira
  const [expY, expM, expD] = subscription.expirationDate.split('-');
  const formattedExpDate = `${expD}/${expM}/${expY}`;

  // QR Code URL para simulação de pagamento PIX
  const qrCodePixUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=10&data=${encodeURIComponent(`00020126580014BR.GOV.BCB.PIX0136${subscription.pixKey}520400005303986540${subscription.monthlyFee.toFixed(2)}5802BR5915UBJFARMA SISTEMAS6009PORTO VELHO62070503***6304`)}`;

  return (
    <div 
      className="min-h-screen w-full flex items-center justify-center p-3 sm:p-6 bg-slate-950 text-slate-100 relative overflow-y-auto selection:bg-rose-600 selection:text-white"
      style={{
        backgroundImage: `radial-gradient(ellipse at 50% 0%, rgba(225, 29, 72, 0.15), transparent 70%), radial-gradient(ellipse at 80% 100%, rgba(30, 58, 138, 0.2), transparent 70%)`
      }}
    >
      <div className="max-w-3xl w-full my-auto animate-in fade-in zoom-in-95 duration-200 py-6">
        
        {/* Top Header Card */}
        <div className="bg-slate-900/90 border border-rose-900/50 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-950/80 border border-rose-700/60 text-rose-400 rounded-2xl shadow-inner shrink-0">
                <ShieldAlert className="w-8 h-8 animate-pulse text-rose-500" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-black uppercase tracking-wider mb-1">
                  <Lock className="w-3 h-3" />
                  Trava de Segurança Ativa
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Sistema Bloqueado · Assinatura Vencida
                </h1>
                <p className="text-xs text-slate-400">
                  O período de vigência da licença operacional da sua farmácia expirou.
                </p>
              </div>
            </div>

            <div className="shrink-0 flex items-center sm:flex-col sm:items-end justify-between border-t sm:border-t-0 border-slate-800 pt-3 sm:pt-0">
              <BrandLogo variant="horizontal" size="md" className="brightness-125" />
              <span className="text-[11px] text-slate-500 font-mono mt-1">UbjFarma Security v2.5</span>
            </div>
          </div>

          {/* Status Diagnostic Banner */}
          <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-800/40 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Cliente / Farmácia:</span>
              <p className="font-bold text-slate-200 truncate">{subscription.customerName}</p>
              <p className="text-[11px] text-slate-400 font-mono">CNPJ: {subscription.cnpj}</p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Plano Contratado:</span>
              <p className="font-bold text-amber-300">{subscription.planName}</p>
              <p className="text-[11px] text-slate-400">Até {subscription.maxBranches} filiais • {subscription.maxUsers} usuários</p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Data de Vencimento:</span>
              <p className="font-extrabold text-rose-400 text-sm">{formattedExpDate}</p>
              <p className="text-[11px] text-rose-300/80">
                {subscription.tamperDetected 
                  ? 'Violação temporal detectada'
                  : `Vencido há ${Math.abs(subscription.daysRemaining)} dias`}
              </p>
            </div>
          </div>

          {subscription.tamperDetected && (
            <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-600/50 text-amber-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold text-amber-300">Alerta de Integridade de Segurança:</strong>
                <span>{subscription.tamperReason || 'Detectada discrepância na validação criptográfica da data do sistema.'}</span>
              </div>
            </div>
          )}

          {/* Feedback message */}
          {feedback && (
            <div className={`p-3.5 rounded-xl text-xs flex items-center gap-2.5 transition-all ${
              feedback.type === 'success' 
                ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-200' 
                : 'bg-rose-950/80 border border-rose-500/60 text-rose-200'
            }`}>
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span className="font-medium">{feedback.message}</span>
            </div>
          )}

          {/* Tab Selection for Unlocking */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <button
                type="button"
                onClick={() => { setActiveTab('pix'); setFeedback(null); }}
                className={`px-3 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'pix'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Renovar via PIX Instantâneo</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('key'); setFeedback(null); }}
                className={`px-3 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'key'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>Inserir Chave de Licença</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('emergency'); setFeedback(null); }}
                className={`px-3 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'emergency'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Liberação Emergencial (48h)</span>
              </button>
            </div>

            {/* TAB 1: RENOVAÇÃO VIA PIX */}
            {activeTab === 'pix' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl text-slate-900 text-center">
                  <img 
                    src={qrCodePixUrl} 
                    alt="QR Code PIX para Renovação UbjFarma" 
                    className="w-40 h-40 object-contain rounded"
                  />
                  <span className="text-[11px] font-bold mt-2 text-slate-700">
                    Aponte o app do seu banco para renovar
                  </span>
                  <span className="text-xs font-extrabold text-[#0057b8]">
                    Mensalidade: R$ {subscription.monthlyFee.toFixed(2)}
                  </span>
                </div>

                <div className="flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-teal-400" />
                      Chave PIX (Copia e Cola):
                    </h4>
                    <p className="text-xs text-slate-400">
                      Após efetuar o pagamento, seu comprovante é validado instantaneamente e a liberação é imediata.
                    </p>

                    <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 p-2 rounded-xl text-xs font-mono text-teal-300">
                      <span className="truncate">{subscription.pixKey}</span>
                      <button
                        type="button"
                        onClick={handleCopyPix}
                        className="ml-auto p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg shrink-0 flex items-center gap-1 text-[11px] font-sans font-bold cursor-pointer"
                        title="Copiar Chave PIX"
                      >
                        {copiedPix ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedPix ? 'Copiado!' : 'Copiar'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Ação de simulação de renovação (Para Administrador / Demonstração) */}
                  <div className="pt-2 border-t border-slate-800/80 space-y-2">
                    <span className="text-[11px] text-slate-400 block font-semibold">
                      Ação Administrativa / Validação Imediata:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onRenewDays(30);
                          setFeedback({
                            message: 'Assinatura renovada com sucesso por +30 dias!',
                            type: 'success'
                          });
                        }}
                        className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Confirmar Pagamento (+30 dias)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onRenewDays(365);
                          setFeedback({
                            message: 'Licença Anual (+365 dias) ativada com sucesso!',
                            type: 'success'
                          });
                        }}
                        className="py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        title="Renovar por 1 Ano Inteiro"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>+1 Ano</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: INSERIR CHAVE DE LICENÇA */}
            {activeTab === 'key' && (
              <form onSubmit={handleKeySubmit} className="space-y-3 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                    <span>Chave Criptográfica de Licença:</span>
                    <span className="text-[10px] text-slate-500 font-mono">Ex: UBJ-PRO-20261231-A1B2C3D4</span>
                  </label>
                  <input
                    type="text"
                    value={licenseInput}
                    onChange={(e) => setLicenseInput(e.target.value)}
                    placeholder="Insira a chave fornecida pelo suporte da UbjFarma..."
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 uppercase"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-400">
                    A chave é vinculada exclusivamente ao CNPJ {subscription.cnpj}.
                  </span>
                  <button
                    type="submit"
                    className="py-2 px-4 bg-[#0057b8] hover:bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Validar e Ativar Licença</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 3: LIBERAÇÃO EMERGENCIAL DE 48 HORAS */}
            {activeTab === 'emergency' && (
              <form onSubmit={handleEmergencySubmit} className="space-y-3 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <div className="space-y-1">
                  <h5 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-400" />
                    Desbloqueio de Tolerância Temporária (48 Horas)
                  </h5>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Em casos emergenciais (ex: final de semana, compensação bancária pendente), o suporte da UbjFarma pode fornecer um código temporário de 6 dígitos para liberar o PDV e o caixa por 48 horas.
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <input
                    type="text"
                    maxLength={6}
                    value={emergencyInput}
                    onChange={(e) => setEmergencyInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-36 text-center tracking-widest text-base font-mono font-black py-2 bg-slate-900 border border-amber-600/60 rounded-xl text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />

                  <button
                    type="submit"
                    className="py-2 px-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <span>Liberar por 48 Horas</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Bottom Actions: Export Backup & Support Contacts */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleExportEmergencyBackup}
                disabled={isExporting}
                className="text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Exportar backup dos dados da farmácia para manter conformidade com Anvisa/Sefaz"
              >
                <Download className="w-3.5 h-3.5 text-teal-400" />
                <span>Exportar Backup Fiscal Emergencial (JSON)</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-slate-400">
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-teal-400" />
                <span>{subscription.supportPhone}</span>
              </span>
              <span className="flex items-center gap-1">
                <Mail className="w-3 h-3 text-blue-400" />
                <span>{subscription.supportEmail}</span>
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
