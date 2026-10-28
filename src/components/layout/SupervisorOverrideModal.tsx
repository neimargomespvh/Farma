import React, { useState } from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { ShieldAlert, KeyRound, X, CheckCircle2 } from 'lucide-react';

export const SupervisorOverrideModal: React.FC = () => {
  const { supervisorRequest, authorizeSupervisorOverride, dismissSupervisorOverride } = usePharmacy();
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!supervisorRequest) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const success = authorizeSupervisorOverride(password);
    if (!success) {
      setErrorMsg('Senha incorreta! Utilize a credencial autorizada de Gerente ou Administrador.');
    } else {
      setPassword('');
    }
  };

  const handleQuickSupervisorAuth = () => {
    setPassword('1234');
    authorizeSupervisorOverride('1234');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-amber-500 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-amber-100" />
            <div>
              <h3 className="font-semibold text-base leading-tight">Alçada de Supervisão / Gerência</h3>
              <p className="text-xs text-amber-100">Controle de Segurança e Auditoria RBAC</p>
            </div>
          </div>
          <button
            onClick={dismissSupervisorOverride}
            className="text-amber-100 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
            <span className="font-semibold block mb-0.5">Ação Crítica Requer Autorização:</span>
            <p className="text-slate-700">{supervisorRequest.actionDescription}</p>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            O operador atual não possui permissão autônoma para esta ação. Insira a credencial de um 
            <strong className="text-slate-800"> Gerente</strong> ou <strong className="text-slate-800">Administrador</strong> para autorizar e registrar na trilha de auditoria.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Senha do Supervisor / Gerente
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Digite a senha de supervisor (ex: 1234)"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  autoFocus
                />
              </div>
              {errorMsg && (
                <p className="text-xs text-rose-600 mt-1 font-medium">{errorMsg}</p>
              )}
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleQuickSupervisorAuth}
                className="text-xs text-slate-500 hover:text-amber-700 underline text-left"
              >
                Autorização Rápida de Gerente (1234)
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={dismissSupervisorOverride}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Autorizar Ação
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
