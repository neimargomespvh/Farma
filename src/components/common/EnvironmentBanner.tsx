import React, { useState } from 'react';
import { ShieldAlert, Database, Cloud, HardDrive, Cpu, X, CheckCircle2 } from 'lucide-react';
import { usePharmacy } from '../../context/PharmacyContext';
import { DataMode } from '../../lib/dataMode';

export const EnvironmentBanner: React.FC = () => {
  const [isDismissed, setIsDismissed] = useState(false);
  const { dataMode, setDataMode, isCloudActive } = usePharmacy();
  const appMode = import.meta.env.VITE_APP_MODE || 'producao';

  // Do not render demo banner in production
  if (isDismissed || appMode !== 'demo') return null;

  const isDemo = appMode === 'demo';

  return (
    <div className={`px-3 sm:px-4 py-1.5 text-xs border-b flex items-center justify-between transition-all ${
      isDemo
        ? 'bg-amber-50/95 text-amber-950 border-amber-200'
        : 'bg-emerald-50/95 text-emerald-950 border-emerald-200'
    }`}>
      <div className="flex items-center gap-2 sm:gap-3 max-w-7xl mx-auto w-full flex-wrap justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          {isDemo ? (
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          )}

          <span className={`px-1.5 py-0.5 rounded font-black text-[9px] tracking-wider uppercase ${
            isDemo ? 'bg-amber-200 text-amber-950' : 'bg-emerald-200 text-emerald-950'
          }`}>
            {isDemo ? 'DEMO / HOMOLOGAÇÃO' : 'PRODUÇÃO'}
          </span>

          <span className="text-[11px] text-slate-700 hidden lg:inline">
            Persistência:
          </span>

          {/* Interactive Data Mode Switcher */}
          <div className="inline-flex items-center p-0.5 bg-white/80 rounded-md border border-slate-200 shadow-2xs gap-0.5">
            <button
              type="button"
              onClick={() => setDataMode('hybrid')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                dataMode === 'hybrid'
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Modo Híbrido: <100ms no PDV com sincronização de fundo e contingência garantida"
            >
              <Cpu className="w-2.5 h-2.5" />
              <span>Híbrido (IndexedDB + Cloud)</span>
            </button>

            <button
              type="button"
              onClick={() => setDataMode('cloud')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                dataMode === 'cloud'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Modo Nuvem: Gravação e leitura prioritária no Supabase PostgreSQL"
            >
              <Cloud className="w-2.5 h-2.5" />
              <span>Nuvem Direta</span>
            </button>

            <button
              type="button"
              onClick={() => setDataMode('local')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                dataMode === 'local'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Modo Local: IndexedDB isolado, sem chamadas externas de rede"
            >
              <HardDrive className="w-2.5 h-2.5" />
              <span>Local (IndexedDB)</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-500 hidden sm:inline">
            Status Nuvem: <strong className={isCloudActive ? 'text-emerald-700' : 'text-amber-700'}>{isCloudActive ? 'Ativo' : 'Offline/Local'}</strong>
          </span>

          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
            title="Ocultar aviso na sessão atual"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
