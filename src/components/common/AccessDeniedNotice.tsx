import React from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { ShieldX, AlertTriangle, ArrowRight } from 'lucide-react';
import { SYSTEM_ROLES } from '../../services/rbacConfig';

interface Props {
  moduleTitle: string;
  requiredRoleNotice?: string;
  suggestedRoles?: string[];
}

export const AccessDeniedNotice: React.FC<Props> = ({ 
  moduleTitle, 
  requiredRoleNotice = 'Este módulo está restrito pelas políticas de governança e RBAC farmacêutico.',
  suggestedRoles = ['Administrador Master', 'Gerente Operacional']
}) => {
  const { activeUser, users, setActiveUser } = usePharmacy();
  const currentRoleDef = SYSTEM_ROLES.find(r => r.id === activeUser.role);

  return (
    <div className="p-8 max-w-3xl mx-auto mt-6 bg-white rounded-xl border border-rose-100 shadow-sm text-center">
      <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
        <ShieldX className="w-7 h-7" />
      </div>

      <h2 className="text-xl font-bold text-slate-800 tracking-tight mb-2">
        Acesso Restrito ao {moduleTitle}
      </h2>

      <p className="text-sm text-slate-600 mb-6 leading-relaxed max-w-xl mx-auto">
        {requiredRoleNotice} Seu perfil atual (<strong className="text-slate-900">{currentRoleDef?.name}</strong>) 
        não possui privilégios de visualização ou operação nesta rotina conforme a matriz de segurança RBAC.
      </p>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-6 text-left max-w-lg mx-auto">
        <div className="flex items-start gap-2 text-xs text-slate-600 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <span>
            Para testar ou visualizar este módulo no ambiente de avaliação, alterne para um dos perfis autorizados:
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {users.map(u => {
            const roleInfo = SYSTEM_ROLES.find(r => r.id === u.role);
            return (
              <button
                key={u.id}
                onClick={() => setActiveUser(u)}
                className={`text-xs px-2.5 py-1.5 rounded-md border font-medium flex items-center gap-1 transition-all ${
                  u.id === activeUser.id 
                    ? 'bg-slate-800 text-white border-slate-800' 
                    : 'bg-white text-slate-700 border-slate-200 hover:border-teal-500 hover:text-teal-700'
                }`}
              >
                <span>{roleInfo?.name || u.name}</span>
                <ArrowRight className="w-3 h-3 opacity-60" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
