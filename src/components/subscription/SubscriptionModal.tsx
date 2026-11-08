import React, { useState } from 'react';
import { 
  X, ShieldCheck, Key, RefreshCw, QrCode, CreditCard, 
  Copy, Check, AlertTriangle, Clock, Sparkles, Building2, 
  CheckCircle2, AlertCircle, ShieldAlert, Award
} from 'lucide-react';
import { SubscriptionInfo } from '../../types/pharmacy';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: SubscriptionInfo;
  onApplyLicenseKey: (key: string) => { success: boolean; message: string };
  onApplyEmergencyCode: (code: string) => { success: boolean; message: string };
  onRenewDays: (days: number) => void;
  onSimulateExpiration: () => void;
  onResetSubscription: () => void;
  isMasterUser?: boolean;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  subscription,
  onApplyLicenseKey,
  onApplyEmergencyCode,
  onRenewDays,
  onSimulateExpiration,
  onResetSubscription,
  isMasterUser = false
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'renew' | 'key' | 'admin'>('info');
  const [licenseKeyInput, setLicenseKeyInput] = useState('');
  const [emergencyCodeInput, setEmergencyCodeInput] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, keyId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyId);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseKeyInput.trim()) return;
    const res = onApplyLicenseKey(licenseKeyInput);
    setFeedback({
      message: res.message,
      type: res.success ? 'success' : 'error'
    });
    if (res.success) {
      setLicenseKeyInput('');
    }
  };

  const handleEmergencySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emergencyCodeInput.trim()) return;
    const res = onApplyEmergencyCode(emergencyCodeInput);
    setFeedback({
      message: res.message,
      type: res.success ? 'success' : 'error'
    });
    if (res.success) {
      setEmergencyCodeInput('');
    }
  };

  const [expY, expM, expD] = subscription.expirationDate.split('-');
  const formattedExpDate = `${expD}/${expM}/${expY}`;

  const qrCodePixUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=10&data=${encodeURIComponent(`00020126580014BR.GOV.BCB.PIX0136${subscription.pixKey}520400005303986540${subscription.monthlyFee.toFixed(2)}5802BR5915UBJFARMA SISTEMAS6009PORTO VELHO62070503***6304`)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-blue-50/80 via-white to-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#0057b8]/10 text-[#0057b8] rounded-xl">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>Controle de Assinatura & Licenciamento</span>
                <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full border ${
                  subscription.isBlocked 
                    ? 'bg-rose-100 text-rose-800 border-rose-300' 
                    : subscription.status === 'grace_period'
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                }`}>
                  {subscription.isBlocked ? 'Bloqueado' : subscription.status === 'grace_period' ? 'Tolerância' : 'Regular'}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Gerenciamento de vigência, chaves criptográficas e renovação da farmácia
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-6 border-b border-slate-200 bg-slate-50/60 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => { setActiveTab('info'); setFeedback(null); }}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'info'
                ? 'border-[#0057b8] text-[#0057b8]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Dados da Licença</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('renew'); setFeedback(null); }}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'renew'
                ? 'border-teal-600 text-teal-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Renovação via PIX</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('key'); setFeedback(null); }}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'key'
                ? 'border-blue-600 text-blue-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Ativar Chave / Emergência</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('admin'); setFeedback(null); }}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'admin'
                ? 'border-indigo-600 text-indigo-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ferramentas de Teste</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Feedback message */}
          {feedback && (
            <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              feedback.type === 'success' 
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' 
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}>
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="font-semibold">{feedback.message}</span>
            </div>
          )}

          {/* TAB 1: DADOS DA LICENÇA */}
          {activeTab === 'info' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Cliente Vinculado:</span>
                  <p className="font-bold text-slate-900 text-xs">{subscription.customerName}</p>
                  <p className="text-[11px] text-slate-600 font-mono">CNPJ: {subscription.cnpj}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Plano & Recursos:</span>
                  <p className="font-bold text-teal-800 text-xs">{subscription.planName}</p>
                  <p className="text-[11px] text-slate-600">
                    Limite: {subscription.maxBranches} filiais • {subscription.maxUsers} usuários
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Vigência & Vencimento:</span>
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-slate-900 text-sm">{formattedExpDate}</p>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      subscription.daysRemaining <= 5 
                        ? 'bg-rose-100 text-rose-800' 
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {subscription.daysRemaining > 0 
                        ? `${subscription.daysRemaining} dias restantes` 
                        : `Vencido há ${Math.abs(subscription.daysRemaining)} dias`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Tolerância carência: {subscription.gracePeriodDays} dias</p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Status do Travamento:</span>
                  <p className={`font-bold text-xs ${subscription.isBlocked ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {subscription.isBlocked ? 'SISTEMA BLOQUEADO (Sem acesso)' : 'ACESSO LIBERADO (Operacional)'}
                  </p>
                  <p className="text-[11px] text-slate-500">Anti-retrocesso temporal de relógio: Ativo</p>
                </div>
              </div>

              {/* Chave de Licença Atual */}
              <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs space-y-1.5">
                <div className="flex items-center justify-between text-slate-400 text-[11px]">
                  <span>Chave de Licença Registrada:</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(subscription.licenseKey, 'license-key')}
                    className="hover:text-white flex items-center gap-1 text-[10px] cursor-pointer"
                  >
                    {copiedKey === 'license-key' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'license-key' ? 'Copiada' : 'Copiar'}</span>
                  </button>
                </div>
                <div className="text-amber-300 break-all select-all">{subscription.licenseKey}</div>
                <div className="text-[10px] text-slate-500 truncate">
                  Assinatura HMAC: {subscription.signature}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RENOVAÇÃO VIA PIX */}
          {activeTab === 'renew' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="flex flex-col items-center justify-center p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <img 
                    src={qrCodePixUrl} 
                    alt="QR Code PIX UbjFarma" 
                    className="w-36 h-36 object-contain rounded"
                  />
                  <span className="text-[11px] font-bold text-slate-700 mt-1">Escaneie para Renovar</span>
                  <span className="text-xs font-black text-[#0057b8]">R$ {subscription.monthlyFee.toFixed(2)}/mês</span>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-800">Pagamento Instantâneo via PIX</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Copie a chave PIX abaixo ou leia o QR Code com o aplicativo do seu banco:
                  </p>

                  <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-300 p-2 rounded-xl text-xs font-mono text-slate-800">
                    <span className="truncate">{subscription.pixKey}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(subscription.pixKey, 'pix-key')}
                      className="ml-auto p-1 bg-white hover:bg-slate-50 border border-slate-300 rounded text-slate-700 font-bold shrink-0 text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'pix-key' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'pix-key' ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRenewDays(30);
                        setFeedback({ message: 'Pagamento confirmado! Assinatura renovada por +30 dias.', type: 'success' });
                      }}
                      className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Confirmar Pagamento (+30 dias)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ATIVAR CHAVE / EMERGÊNCIA */}
          {activeTab === 'key' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <form onSubmit={handleKeySubmit} className="space-y-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-bold text-slate-800">
                  Inserir Nova Chave de Licença:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={licenseKeyInput}
                    onChange={(e) => setLicenseKeyInput(e.target.value)}
                    placeholder="UBJ-PRO-20261231-XXXXXXXX"
                    className="flex-1 px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-slate-900"
                  />
                  <button
                    type="submit"
                    className="py-2 px-3.5 bg-[#0057b8] hover:bg-blue-600 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors shadow-xs"
                  >
                    Ativar
                  </button>
                </div>
                <p className="text-[10px] text-slate-500">
                  A chave criptográfica valida e altera a validade sem necessidade de internet.
                </p>
              </form>

              <form onSubmit={handleEmergencySubmit} className="space-y-2.5 p-4 rounded-xl bg-amber-50/80 border border-amber-200">
                <label className="block text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-700" />
                  Código de Liberação Temporária (48 Horas):
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={emergencyCodeInput}
                    onChange={(e) => setEmergencyCodeInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-32 px-3 py-2 text-center text-sm font-mono font-black tracking-widest bg-white border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 text-amber-950"
                  />
                  <button
                    type="submit"
                    className="py-2 px-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors shadow-xs"
                  >
                    Liberar por 48h
                  </button>
                </div>
                <p className="text-[10px] text-amber-800">
                  Código de 6 dígitos gerado pela central de suporte da UbjFarma para o dia de hoje.
                </p>
              </form>
            </div>
          )}

          {/* TAB 4: FERRAMENTAS DE TESTE (ADMIN) */}
          {activeTab === 'admin' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-xl space-y-2">
                <h4 className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Demonstração e Validação do Travamento de Acesso
                </h4>
                <p className="text-xs text-indigo-800 leading-relaxed">
                  Para comprovar que a trava de segurança funciona com perfeição e impede qualquer operação quando a assinatura estiver vencida, utilize os botões de simulação abaixo:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSimulateExpiration();
                    onClose();
                  }}
                  className="p-3 bg-rose-50 hover:bg-rose-100 border border-rose-300 rounded-xl text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    <span>Simular Vencimento Imediato</span>
                  </div>
                  <p className="text-[11px] text-rose-700 mt-1">
                    Altera a data para 5 dias atrás e fecha o sistema na <strong>Tela de Bloqueio Rígido</strong>.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onRenewDays(30);
                    setFeedback({ message: 'Assinatura renovada por +30 dias com sucesso!', type: 'success' });
                  }}
                  className="p-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                    <RefreshCw className="w-4 h-4 text-emerald-600" />
                    <span>Adicionar +30 Dias</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 mt-1">
                    Estende a licença a partir da data atual e recalcula a assinatura HMAC.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onRenewDays(365);
                    setFeedback({ message: 'Licença anual (+365 dias) ativada com sucesso!', type: 'success' });
                  }}
                  className="p-3 bg-blue-50 hover:bg-blue-100 border border-blue-300 rounded-xl text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-blue-800 font-bold text-xs">
                    <Award className="w-4 h-4 text-blue-600" />
                    <span>Licença Anual (+365 Dias)</span>
                  </div>
                  <p className="text-[11px] text-blue-700 mt-1">
                    Garante 1 ano completo de vigência com chave criptográfica Pro.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onResetSubscription();
                    setFeedback({ message: 'Assinatura restaurada para o padrão comercial ativo.', type: 'success' });
                  }}
                  className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-xl text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-xs">
                    <ShieldCheck className="w-4 h-4 text-slate-600" />
                    <span>Restaurar Padrão de Fábrica</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Restaura os 30 dias regulares originais e limpa qualquer violação.
                  </p>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>Suporte Técnico: {subscription.supportPhone}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold cursor-pointer transition-colors"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
