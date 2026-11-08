import React, { useState } from 'react';
import { 
  ShieldCheck, ShieldAlert, Key, RefreshCw, QrCode, 
  CreditCard, Copy, Check, Clock, Sparkles, Building2, 
  CheckCircle2, AlertCircle, Award, Calendar, Lock, Unlock
} from 'lucide-react';
import { SubscriptionInfo } from '../../../types/pharmacy';
import { 
  generateLicenseKey, 
  generateEmergencyDailyCode 
} from '../../../services/subscriptionService';

interface SubscriptionManagementTabProps {
  subscription: SubscriptionInfo;
  onApplyLicenseKey: (key: string) => { success: boolean; message: string };
  onApplyEmergencyCode: (code: string) => { success: boolean; message: string };
  onRenewDays: (days: number) => void;
  onSimulateExpiration: () => void;
  onResetSubscription: () => void;
  isMasterUser?: boolean;
}

export const SubscriptionManagementTab: React.FC<SubscriptionManagementTabProps> = ({
  subscription,
  onApplyLicenseKey,
  onApplyEmergencyCode,
  onRenewDays,
  onSimulateExpiration,
  onResetSubscription,
  isMasterUser = false
}) => {
  const [licenseInput, setLicenseInput] = useState('');
  const [emergencyInput, setEmergencyInput] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Estados do Gerador de Chaves (Para Master / Suporte)
  const [genPlan, setGenPlan] = useState<'basic' | 'pro' | 'enterprise'>(subscription.planId);
  const [genDays, setGenDays] = useState<number>(30);
  const [genCnpj, setGenCnpj] = useState<string>(subscription.cnpj);
  const [generatedKeyResult, setGeneratedKeyResult] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleApplyKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseInput.trim()) return;
    const res = onApplyLicenseKey(licenseInput);
    setFeedback({
      message: res.message,
      type: res.success ? 'success' : 'error'
    });
    if (res.success) {
      setLicenseInput('');
    }
  };

  const handleApplyEmergency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emergencyInput.trim()) return;
    const res = onApplyEmergencyCode(emergencyInput);
    setFeedback({
      message: res.message,
      type: res.success ? 'success' : 'error'
    });
    if (res.success) {
      setEmergencyInput('');
    }
  };

  const handleGenerateKey = () => {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + genDays);
    const dateStr = targetDate.toISOString().slice(0, 10);
    const key = generateLicenseKey(genCnpj, genPlan, dateStr);
    setGeneratedKeyResult(key);
  };

  const [expY, expM, expD] = subscription.expirationDate.split('-');
  const formattedExpDate = `${expD}/${expM}/${expY}`;
  const emergencyDailyCode = generateEmergencyDailyCode(subscription.cnpj);

  return (
    <div className="space-y-6">
      {/* Top Banner Status */}
      <div className={`p-6 rounded-2xl border shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
        subscription.isBlocked 
          ? 'bg-rose-50 border-rose-200 text-rose-950'
          : subscription.status === 'grace_period'
          ? 'bg-amber-50 border-amber-200 text-amber-950'
          : 'bg-gradient-to-r from-emerald-50/80 via-white to-blue-50/60 border-slate-200'
      }`}>
        <div className="flex items-center gap-4">
          <div className={`p-3.5 rounded-2xl shadow-inner shrink-0 ${
            subscription.isBlocked 
              ? 'bg-rose-600 text-white animate-pulse'
              : subscription.status === 'grace_period'
              ? 'bg-amber-500 text-white'
              : 'bg-emerald-600 text-white'
          }`}>
            {subscription.isBlocked ? (
              <ShieldAlert className="w-8 h-8" />
            ) : (
              <ShieldCheck className="w-8 h-8" />
            )}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Status da Licença: {subscription.isBlocked ? 'BLOQUEADA (Vencida)' : 'REGULAR & ATIVA'}
              </h2>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                subscription.isBlocked 
                  ? 'bg-rose-100 text-rose-800 border-rose-300' 
                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
              }`}>
                {subscription.planName}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Vencimento registrado para <strong>{formattedExpDate}</strong> ({subscription.daysRemaining > 0 ? `${subscription.daysRemaining} dias restantes` : `Vencido há ${Math.abs(subscription.daysRemaining)} dias`}).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onRenewDays(30);
              setFeedback({ message: 'Assinatura renovada por +30 dias com sucesso!', type: 'success' });
            }}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Renovar (+30 Dias)</span>
          </button>

          <button
            type="button"
            onClick={onSimulateExpiration}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            title="Simula o vencimento para testar a tela de bloqueio"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Testar Trava de Vencimento</span>
          </button>
        </div>
      </div>

      {/* Feedback message */}
      {feedback && (
        <div className={`p-4 rounded-xl text-xs flex items-center gap-2.5 ${
          feedback.type === 'success' 
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' 
            : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span className="font-bold">{feedback.message}</span>
        </div>
      )}

      {/* Grid: Detalhes da Licença e Ativação de Chave */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Card 1: Informações de Segurança e Integridade */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Award className="w-4 h-4 text-[#0057b8]" />
            <h3 className="font-bold text-sm text-slate-900">Parâmetros Operacionais da Licença</h3>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] text-slate-500 font-semibold uppercase">CNPJ Vinculado:</span>
              <p className="font-mono font-bold text-slate-800 truncate">{subscription.cnpj}</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] text-slate-500 font-semibold uppercase">Tolerância (Carência):</span>
              <p className="font-bold text-slate-800">{subscription.gracePeriodDays} dias pós-vencimento</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] text-slate-500 font-semibold uppercase">Limite de Filiais:</span>
              <p className="font-bold text-slate-800">{subscription.maxBranches} Lojas</p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] text-slate-500 font-semibold uppercase">Limite de Usuários:</span>
              <p className="font-bold text-slate-800">{subscription.maxUsers} Operadores</p>
            </div>
          </div>

          {/* Chave de Licença Atual */}
          <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-[11px]">
              <span>Chave Registrada no Sistema:</span>
              <button
                type="button"
                onClick={() => handleCopy(subscription.licenseKey, 'key-curr')}
                className="hover:text-white flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'key-curr' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'key-curr' ? 'Copiada' : 'Copiar'}</span>
              </button>
            </div>
            <div className="text-amber-300 break-all select-all font-bold">
              {subscription.licenseKey}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              Assinatura HMAC: {subscription.signature}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
            <span>Anti-retrocesso temporal de relógio: <strong>Ativo</strong></span>
            <button
              type="button"
              onClick={() => {
                onResetSubscription();
                setFeedback({ message: 'Licença restaurada para os padrões originais com sucesso.', type: 'success' });
              }}
              className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
            >
              Restaurar Padrão de Fábrica
            </button>
          </div>
        </div>

        {/* Card 2: Ativação Manual de Chave ou Emergência */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Key className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-slate-900">Ativação de Chave & Desbloqueio</h3>
          </div>

          <form onSubmit={handleApplyKey} className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-800">
              Aplicar Nova Chave de Licença (License Key):
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value)}
                placeholder="UBJ-PRO-20261231-A1B2C3D4"
                className="flex-1 px-3 py-2 text-xs font-mono uppercase bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-slate-900"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#0057b8] hover:bg-blue-600 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors shadow-xs"
              >
                Ativar
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Valida a assinatura criptográfica e atualiza a validade do sistema imediatamente.
            </p>
          </form>

          {/* Desbloqueio Emergencial 48h */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                Liberação Temporária de Emergência (48h):
              </label>
              {isMasterUser && (
                <span className="text-[10px] font-mono text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-300" title="Código diário gerado para este CNPJ hoje">
                  Código de Hoje: <strong>{emergencyDailyCode}</strong>
                </span>
              )}
            </div>

            <form onSubmit={handleApplyEmergency} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={emergencyInput}
                onChange={(e) => setEmergencyInput(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-28 px-3 py-2 text-center text-sm font-mono font-bold tracking-widest bg-amber-50/60 border border-amber-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 text-amber-950"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors shadow-xs"
              >
                Liberar 48 Horas
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Card 3: Gerador de Chaves de Licença (Privilégio Master / Suporte) */}
      <div className="bg-slate-900 text-slate-100 p-6 rounded-2xl border border-slate-800 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <span>Gerador de Chaves Criptográficas de Licença</span>
                <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Exclusivo Suporte & Master
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Gere chaves oficiais para ativação de novas assinaturas ou renovações de farmácias clientes
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-slate-400 font-semibold mb-1">CNPJ Alvo:</label>
            <input
              type="text"
              value={genCnpj}
              onChange={(e) => setGenCnpj(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-400 font-semibold mb-1">Plano da Licença:</label>
            <select
              value={genPlan}
              onChange={(e) => setGenPlan(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="basic">UbjFarma Básico (1 Loja)</option>
              <option value="pro">UbjFarma Pro (Multiloja & Fiscal)</option>
              <option value="enterprise">UbjFarma Enterprise (Ilimitado)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-400 font-semibold mb-1">Período de Validade:</label>
            <select
              value={genDays}
              onChange={(e) => setGenDays(Number(e.target.value))}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value={30}>30 Dias (Mensal)</option>
              <option value={90}>90 Dias (Trimestral)</option>
              <option value={180}>180 Dias (Semestral)</option>
              <option value={365}>365 Dias (Anual)</option>
              <option value={730}>730 Dias (2 Anos)</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={handleGenerateKey}
            className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Key className="w-4 h-4 text-slate-950" />
            <span>Gerar Chave Criptográfica</span>
          </button>

          {generatedKeyResult && (
            <div className="flex-1 w-full flex items-center gap-2 bg-slate-950 border border-amber-500/50 p-2.5 rounded-xl font-mono text-xs text-amber-300">
              <span className="truncate select-all font-bold">{generatedKeyResult}</span>
              <button
                type="button"
                onClick={() => handleCopy(generatedKeyResult, 'gen-result')}
                className="ml-auto px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded text-[11px] font-sans font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedKey === 'gen-result' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'gen-result' ? 'Copiado!' : 'Copiar'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
