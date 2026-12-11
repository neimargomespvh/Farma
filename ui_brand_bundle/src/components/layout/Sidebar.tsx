import React from 'react';
import { ModuleId } from '../../types/pharmacy';
import { usePharmacy } from '../../context/PharmacyContext';
import { 
  LayoutDashboard, ShieldCheck, FolderKanban, ShoppingCart, Boxes, Truck, 
  Landmark, DollarSign, Users, Stethoscope, Building2, Wrench,
  Lock, X, ChevronLeft, ChevronRight, Menu
} from 'lucide-react';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (module: ModuleId) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeModule, 
  onSelectModule,
  isMobileOpen = false,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse
}) => {
  const { 
    hasAccess, 
    products, 
    sngpcTransmissions, 
    activeCashierSession, 
    purchaseOrders,
    clinicalServices 
  } = usePharmacy();

  // Badges
  const expiringCount = products.filter(p => 
    p.batches.some(b => {
      const daysUntil = (new Date(b.expirationDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
      return daysUntil <= 90;
    })
  ).length;

  const lowStockCount = products.filter(p => p.currentStock <= p.stockMin).length;
  const pendingOrders = purchaseOrders.filter(po => po.status === 'aguardando_aprovacao' || po.status === 'rascunho').length;
  const pendingSngpc = sngpcTransmissions.filter(s => s.status === 'pendente').length;

  const menuItems: { id: ModuleId; label: string; sub: string; icon: any; badge?: { text: string; color: string } }[] = [
    {
      id: 'dashboard',
      label: 'Painel Geral & Dashboard',
      sub: 'Visão Executiva & Indicadores',
      icon: LayoutDashboard,
      badge: { text: 'UbjFarma', color: 'bg-emerald-900/50 text-emerald-200 border border-emerald-700/60' }
    },
    {
      id: 'mod0_seguranca',
      label: 'Módulo 0 · Segurança & RBAC',
      sub: 'Perfis, Permissões, Logs & 2FA',
      icon: ShieldCheck
    },
    {
      id: 'mod1_cadastros',
      label: 'Módulo 1 · Cadastros & Configs',
      sub: 'Medicamentos, CRM, PBMs, NFC-e',
      icon: FolderKanban
    },
    {
      id: 'mod2_pdv',
      label: 'Módulo 2 · PDV Frente de Caixa',
      sub: 'Venda, Controlados, Farmácia Pop',
      icon: ShoppingCart,
      badge: activeCashierSession ? { text: 'Aberto', color: 'bg-emerald-100 text-emerald-800' } : undefined
    },
    {
      id: 'mod3_estoque',
      label: 'Módulo 3 · Estoque & Lotes',
      sub: 'PEPS/FIFO, XML NF-e, Curva ABC',
      icon: Boxes,
      badge: expiringCount > 0 ? { text: `${expiringCount} venc.`, color: 'bg-amber-100 text-amber-800' } : undefined
    },
    {
      id: 'mod4_compras',
      label: 'Módulo 4 · Compras & Cotação',
      sub: 'Cotação Multi-Distribuidora & MCC',
      icon: Truck,
      badge: pendingOrders > 0 ? { text: `${pendingOrders} pend.`, color: 'bg-blue-100 text-blue-800' } : undefined
    },
    {
      id: 'mod5_fiscal',
      label: 'Módulo 5 · Fiscal & Regulatório',
      sub: 'SNGPC Anvisa, NFC-e & SPED',
      icon: Landmark,
      badge: pendingSngpc > 0 ? { text: 'SNGPC!', color: 'bg-rose-100 text-rose-800' } : undefined
    },
    {
      id: 'mod6_financeiro',
      label: 'Módulo 6 · Financeiro & DRE',
      sub: 'Contas, Fluxo, DRE & Comissões',
      icon: DollarSign
    },
    {
      id: 'mod7_crm',
      label: 'Módulo 7 · CRM & Fidelidade',
      sub: 'Recompra WhatsApp & Pontos',
      icon: Users
    },
    {
      id: 'mod8_servicos',
      label: 'Módulo 8 · Serviços RDC 44',
      sub: 'Pressão, Glicemia, Injetáveis & DSF',
      icon: Stethoscope,
      badge: clinicalServices.length > 0 ? { text: `${clinicalServices.length} atend.`, color: 'bg-teal-100 text-teal-800' } : undefined
    },
    {
      id: 'mod9_multiloja',
      label: 'Módulo 9 · Multiloja & BI IA',
      sub: 'Dashboard Consolidado & Demanda',
      icon: Building2
    },
    {
      id: 'mod10_utilitarios',
      label: 'Módulo 10 · Utilitários & Admin',
      sub: 'Assinatura, APK, Supabase & Linux',
      icon: Wrench,
      badge: { text: 'Admin Master', color: 'bg-amber-100 text-amber-950 border border-amber-300' }
    }
  ];

  const handleSelect = (id: ModuleId) => {
    onSelectModule(id);
    // Ocultação automática no celular / tablet ao clicar em qualquer módulo
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Backdrop para Celular e Tablet (Overlay Escuro) */}
      {isMobileOpen && (
        <div 
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Retrátil / Drawer */}
      <aside 
        className={`
          ubj-sidebar
          fixed lg:sticky top-0 lg:top-16 z-50 lg:z-30
          h-screen lg:h-[calc(100vh-4rem)]
          text-slate-300 flex flex-col shrink-0
          transition-all duration-300 ease-in-out shadow-2xl lg:shadow-none
          ${isCollapsed ? 'lg:w-[4.5rem]' : 'lg:w-72'}
          w-[min(20rem,88vw)]
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Top Header / Subheader */}
        <div className="px-4 py-3.5 border-b border-emerald-900/50 text-[11px] font-semibold tracking-wider uppercase text-emerald-100/60 flex items-center justify-between">
          {/* Mobile view top bar */}
          <div className="flex items-center justify-between w-full lg:hidden">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              <span className="text-white font-bold text-xs tracking-wide">Módulos FarmaCore</span>
            </div>
            <button
              onClick={onCloseMobile}
              className="p-1 rounded-lg text-emerald-100/70 hover:text-white hover:bg-emerald-900/40 transition-colors cursor-pointer"
              title="Fechar Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Desktop view header */}
          <div className="hidden lg:flex items-center justify-between w-full">
            {!isCollapsed ? (
              <>
                <span className="truncate">Módulos do Sistema</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-mono text-[10px]">11</span>
                  {onToggleCollapse && (
                    <button
                      onClick={onToggleCollapse}
                      className="p-1 rounded-md text-emerald-100/60 hover:text-white hover:bg-emerald-900/40 transition-colors ml-1 cursor-pointer"
                      title="Recolher Menu (Ocultar Nomes)"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="w-full flex justify-center">
                {onToggleCollapse && (
                  <button
                    onClick={onToggleCollapse}
                    className="p-1 rounded-md text-emerald-100/60 hover:text-white hover:bg-emerald-900/40 transition-colors cursor-pointer"
                    title="Expandir Menu Completo"
                  >
                    <ChevronRight className="w-4 h-4 text-emerald-400" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Nav List de Módulos */}
        <nav className="p-2 space-y-1 flex-1 overflow-y-auto custom-scrollbar">
          {menuItems.map(item => {
            const isAllowed = hasAccess(item.id, 'view');
            const isSelected = activeModule === item.id;
            const Icon = item.icon;

            return (
              <div key={item.id} className="relative group">
                <button
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full text-left rounded-xl transition-all duration-200 flex items-center group relative cursor-pointer ${
                    isCollapsed ? 'justify-center p-3' : 'justify-between px-3 py-2.5 text-xs'
                  } ${
                    isSelected
                      ? 'ubj-sidebar-item-active font-semibold'
                      : isAllowed
                        ? 'hover:bg-emerald-900/35 text-slate-300 hover:text-white'
                        : 'text-slate-500 hover:bg-emerald-950/30 hover:text-slate-300'
                  }`}
                  title={isCollapsed ? `${item.label} - ${item.sub}` : undefined}
                >
                  <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'justify-center' : ''}`}>
                    <Icon className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-white' : isAllowed ? 'text-emerald-400/80 group-hover:text-emerald-300' : 'text-slate-600'
                    }`} />
                    
                    {!isCollapsed && (
                      <div className="truncate text-left">
                        <div className="truncate font-medium leading-snug">{item.label}</div>
                        <div className={`truncate text-[10px] ${isSelected ? 'text-emerald-50/90' : 'text-slate-500'}`}>{item.sub}</div>
                      </div>
                    )}
                  </div>

                  {!isCollapsed && (
                    <div className="flex items-center gap-1.5 shrink-0 ml-1">
                      {item.badge && (
                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-xs ${item.badge.color}`}>
                          {item.badge.text}
                        </span>
                      )}
                      {!isAllowed && (
                        <span title="Acesso restrito para o seu perfil atual (RBAC)">
                          <Lock className="w-3.5 h-3.5 text-slate-500" />
                        </span>
                      )}
                    </div>
                  )}

                  {/* Dot indicator when collapsed and has badge */}
                  {isCollapsed && item.badge && (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-900" />
                  )}
                </button>

                {/* Floating Tooltip in Collapsed Mode (Desktop) */}
                {isCollapsed && (
                  <div className="hidden lg:group-hover:flex flex-col absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 px-3 py-2 bg-slate-950 text-white text-xs rounded-xl shadow-2xl border border-slate-700 whitespace-nowrap pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                    <div className="font-bold text-slate-100">{item.label}</div>
                    <div className="text-[10px] text-slate-400">{item.sub}</div>
                    {item.badge && (
                      <div className="mt-1">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${item.badge.color}`}>
                          {item.badge.text}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer Info */}
        <div className="p-3 border-t border-slate-800 text-[11px] text-slate-400">
          {!isCollapsed ? (
            <>
              <div className="flex items-center justify-between">
                <span>Versão Farmacêutica</span>
                <span className="font-mono text-slate-300">2026.4.1</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                <span>Conformidade Anvisa</span>
                <span className="text-emerald-400 font-semibold">RDC 44 / Portaria 344</span>
              </div>
            </>
          ) : (
            <div className="text-center font-mono text-[10px] text-teal-400">
              v2026
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
