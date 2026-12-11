import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { BrandLogo } from '../common/BrandLogo';
import { 
  User, Lock, ArrowRight, ShieldCheck, 
  Building2, Eye, EyeOff, AlertCircle
} from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { login, branches, activeBranch, setActiveBranch, subscription } = usePharmacy();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [require2fa, setRequire2fa] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const ok = await login(username, password, totpCode);
      if (!ok) {
        setErrorMsg('Usuário ou senha inválidos. Verifique as credenciais ou código 2FA.');
      }
    } catch (err) {
      setErrorMsg('Erro de conexão ao processar credenciais.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 relative overflow-hidden bg-cover bg-center"
      style={{
        backgroundImage: `linear-gradient(165deg, rgba(6, 78, 42, 0.92) 0%, rgba(15, 118, 68, 0.88) 40%, rgba(240, 253, 244, 0.95) 100%), url('/fundo.svg'), url('/fundo.png')`
      }}
    >
      {/* Decorative Brand Color Accents */}
      <div className="absolute top-[-10%] left-[-5%] w-[28rem] h-[28rem] bg-emerald-400/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[28rem] h-[28rem] bg-lime-300/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Login Container */}
      <div className="max-w-md w-full relative z-10 animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-white/97 backdrop-blur-md rounded-3xl shadow-[0_20px_60px_rgba(6,78,42,0.28)] border border-emerald-100/80 overflow-hidden">
          {/* Top Brand Banner */}
          <div className="pt-8 pb-4 px-6 text-center border-b border-emerald-50 bg-gradient-to-b from-emerald-50/80 to-white">
            <BrandLogo variant="full" size="lg" className="mx-auto" />
            <p className="mt-2 text-[11px] font-medium text-emerald-800/80">Tecnologia que cuida do seu negócio</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>ERP Farmacêutico · Pequeno e Médio Porte</span>
              </div>
              <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black border ${
                subscription.daysRemaining <= 5 
                  ? 'bg-amber-50 text-amber-800 border-amber-300' 
                  : 'bg-emerald-50 text-emerald-800 border-emerald-300'
              }`}>
                <span>{subscription.planName.split('(')[0].trim()} · {subscription.daysRemaining > 0 ? `${subscription.daysRemaining}d` : 'Vencida'}</span>
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Branch selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  Filial de Acesso
                </span>
                <span className="text-[10px] text-slate-600 font-normal">Identificação de Loja</span>
              </label>
              <select
                value={activeBranch.id}
                onChange={(e) => {
                  const b = branches.find(item => item.id === e.target.value);
                  if (b) setActiveBranch(b);
                }}
                className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all text-slate-800 cursor-pointer"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Username */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-emerald-600" />
                Login de Acesso / Usuário
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Digite seu usuário"
                  className="w-full px-3.5 py-2.5 text-xs font-medium border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all text-slate-900"
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-green-600" />
                Senha de Segurança
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 text-xs font-medium border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all text-slate-900"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 2FA TOTP Field */}
            <div>
              <button
                type="button"
                onClick={() => setRequire2fa(!require2fa)}
                className="text-[11px] text-teal-700 hover:text-teal-800 font-semibold flex items-center gap-1 cursor-pointer mb-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{require2fa ? 'Ocultar Token 2FA' : 'Adicionar Token 2FA / Autenticador'}</span>
              </button>
              {require2fa && (
                <input
                  type="text"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000 (Código do app autenticador)"
                  className="w-full px-3.5 py-2 text-xs font-mono tracking-widest border border-teal-200 rounded-xl bg-teal-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-900"
                />
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-bold text-xs text-white ubj-gradient hover:brightness-105 shadow-md shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-60"
            >
              {loading ? (
                <span>Autenticando sessão...</span>
              ) : (
                <>
                  <span>Entrar no Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Security Banner Footer */}
          <div className="px-6 py-3 bg-slate-50/80 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-600 flex items-center justify-center gap-1.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Autenticação protegida por criptografia e trilha de auditoria
            </span>
          </div>
        </div>

        {/* Regulatory Footer */}
        <div className="mt-4 text-center text-[10px] text-slate-600 space-y-1">
          <div>UbjFarma ERP · Conforme Anvisa RDC 44/2009 e Portaria 344/98</div>
          <div className="text-slate-600">Ambiente Seguro com Trilha de Auditoria Forense e LGPD</div>
        </div>
      </div>
    </div>
  );
};
