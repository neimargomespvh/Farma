import React from 'react';
import { AlertTriangle, Clock, ArrowRight, ShieldAlert } from 'lucide-react';
import { SubscriptionInfo } from '../../types/pharmacy';

interface SubscriptionWarningBannerProps {
  subscription: SubscriptionInfo;
  onOpenDetails: () => void;
}

export const SubscriptionWarningBanner: React.FC<SubscriptionWarningBannerProps> = ({
  subscription,
  onOpenDetails
}) => {
  // Se não estiver em tolerância ou perto de expirar, não renderiza
  if (subscription.status !== 'expiring_soon' && subscription.status !== 'grace_period') {
    return null;
  }

  const [expY, expM, expD] = subscription.expirationDate.split('-');
  const formattedExpDate = `${expD}/${expM}/${expY}`;

  const isGrace = subscription.status === 'grace_period';

  return (
    <aside 
      aria-label="Aviso de Vencimento de Licença"
      className={`px-4 py-2 text-xs font-semibold flex items-center justify-between border-b transition-all ${
        isGrace 
          ? 'bg-rose-600 text-white border-rose-700 shadow-sm animate-pulse'
          : 'bg-amber-500 text-slate-950 border-amber-600 shadow-2xs'
      }`}
    >
      <div className="max-w-7xl mx-auto w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isGrace ? (
            <ShieldAlert className="w-4 h-4 shrink-0 text-white" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 text-slate-950" />
          )}
          <span>
            {isGrace ? (
              <>
                <strong>AVISO CRÍTICO:</strong> A licença desta farmácia <strong>VENCEU em {formattedExpDate}</strong> e está em período de tolerância. O bloqueio total do PDV ocorrerá em breve.
              </>
            ) : (
              <>
                <strong>AVISO DE LICENÇA:</strong> A assinatura do UbjFarma vence em <strong>{subscription.daysRemaining} {subscription.daysRemaining === 1 ? 'dia' : 'dias'}</strong> ({formattedExpDate}).
              </>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenDetails}
          className={`px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all self-start sm:self-auto cursor-pointer ${
            isGrace
              ? 'bg-white text-rose-700 hover:bg-rose-50 shadow-xs'
              : 'bg-slate-950 text-white hover:bg-slate-800 shadow-xs'
          }`}
        >
          <span>Renovar Assinatura</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </aside>
  );
};
