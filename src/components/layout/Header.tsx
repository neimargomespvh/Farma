import React from 'react';
import { usePharmacy } from '../../context/PharmacyContext';
import { SYSTEM_ROLES } from '../../services/rbacConfig';
import { BrandLogo } from '../common/BrandLogo';
import { 
  Building2, UserCheck, AlertCircle, 
  Wifi, CheckCircle, RotateCcw, AlertTriangle, LogOut, LayoutDashboard, Database, Terminal,
  Menu, X, PanelLeftClose, PanelLeftOpen, Crown, Lock, Sparkles, Smartphone
} from 'lucide-react';

interface HeaderProps {
  onGoToDashboard?: () => void;
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  onGoToDashboard,
  onToggleMobileMenu,
  isMobileMenuOpen = false,
  isCollapsed = false,
  onToggleCollapse
}) => {
  const { 
    activeUser, 
    users, 
    setActiveUser, 
    branches, 
    activeBranch, 
    setActiveBranch,
    activeCashierSession,
    settings,
    updateSettings,
    resetSystem,
    toast,
    sngpcTransmissions,
    logout,
    setIsSupabaseModalOpen,
    setIsInstallerModalOpen,
    setIsCommercialModalOpen,
    setIsAndroidModalOpen,
    isMasterUser,
    dataMode,
    setDataMode,
    subscription,
    setIsSubscriptionModalOpen
  } = usePharmacy();

  const activeRoleDef = SYSTEM_ROLES.find(r => r.id === activeUser.role);
  const pendingSngpc = sngpcTransmissions.find(s => s.status === 'pendente');

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-emerald-100/80 sticky top-0 z-40 text-slate-800 shadow-[0_1px_0_rgba(22,163,74,0.06),0_8px_24px_rgba(15,23,42,0.04)]">
      {/* Toast Alert bar if present */}
      {toast && (
        <div className={`px-4 py-2 text-xs font-medium flex items-center justify-between transition-all ${
          toast.type === 'error' ? 'bg-rose-600 text-white' :
          toast.type === 'warning' ? 'bg-amber-500 text-white' :
          toast.type === 'success' ? 'bg-[#16a34a] text-white' :
          'bg-[#15803d] text-white'
        }`}>
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> :
             toast.type === 'warning' ? <AlertTriangle className="w-4 h-4 shrink-0" /> :
             <CheckCircle className="w-4 h-4 shrink-0" />}
            <span className="truncate">{toast.message}</span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile Menu Button + Brand Identity + Desktop Collapse */}
        <div className="flex items-center gap-2">
          {/* Mobile hamburger button */}
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="p-2 -ml-1 text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 rounded-xl lg:hidden transition-colors cursor-pointer"
            title={isMobileMenuOpen ? "Fechar Menu de Módulos" : "Abrir Menu de Módulos"}
            aria-label="Menu de Módulos"
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5 text-emerald-600" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          {/* Brand Logo */}
          <div 
            onClick={onGoToDashboard} 
            className="flex items-center gap-2 shrink-0 cursor-pointer group"
            title="Ir para o Dashboard da UbjFarma"
          >
            <BrandLogo variant="horizontal" size="md" className="scale-90 sm:scale-100 origin-left" />
          </div>

          {/* Desktop Sidebar Collapse Toggle */}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 ml-1 text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
              title={isCollapsed ? "Expandir Menu Lateral (Módulos)" : "Recolher Menu Lateral (Módulos)"}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-emerald-600" />
              ) : (
                <PanelLeftClose className="w-4 h-4 text-slate-600" />
              )}
            </button>
          )}
        </div>

        {/* Center: System Status & Reg Alerts (visible on tablet/desktop) */}
        <div className="hidden md:flex items-center gap-2.5 text-xs">
          {/* Branch Selector: Master switches freely, local users are locked to their company */}
          {isMasterUser ? (
            <div className="flex items-center gap-1.5 bg-amber-50/90 border border-amber-300 rounded-lg px-2.5 py-1 shadow-2xs" title="Usuário Master: Permissão total em todas as empresas e livre alternância">
              <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <select
                value={activeBranch.id}
                onChange={(e) => {
                  const b = branches.find(item => item.id === e.target.value);
                  if (b) setActiveBranch(b);
                }}
                className="bg-transparent text-xs font-bold text-amber-950 focus:outline-none cursor-pointer max-w-[130px] lg:max-w-[190px] truncate"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
              <span className="hidden xl:inline text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 border border-amber-300">
                MASTER
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-slate-100/90 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 shadow-2xs" title="Sessão fixada na empresa local designada">
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="text-xs font-bold text-slate-800 max-w-[130px] lg:max-w-[190px] truncate">
                {activeBranch.name} ({activeBranch.code})
              </span>
              <span className="hidden xl:inline text-[9px] font-semibold uppercase px-1 py-0.5 rounded bg-slate-200 text-slate-700">
                LOCAL
              </span>
            </div>
          )}

          {/* SNGPC Deadline Indicator */}
          {pendingSngpc && (
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>SNGPC: {pendingSngpc.daysRemainingToDeadline}d restantes</span>
            </div>
          )}

          {/* POS Status */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">
            <span className={`w-2 h-2 rounded-full ${activeCashierSession ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            <span>{activeCashierSession ? `Caixa ${activeCashierSession.terminalNumber}` : 'Caixa Fechado'}</span>
          </div>

          {/* SEFAZ Status & Offline Toggle */}
          <button
            onClick={() => updateSettings({ ...settings, offlineMode: !settings.offlineMode })}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer text-xs ${
              settings.offlineMode 
                ? 'bg-rose-50 text-rose-700 border-rose-200' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
            title="Clique para alternar entre SEFAZ Online e Contingência Offline"
          >
            <Wifi className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{settings.offlineMode ? 'Contingência Offline' : 'SEFAZ NFC-e'}</span>
            <span className="lg:hidden">{settings.offlineMode ? 'Offline' : 'Online'}</span>
          </button>

          {/* Controles Administrativos Exclusivos do Administrador Master */}
          {isMasterUser && (
            <>
              {/* Supabase Cloud Storage */}
              <button
                onClick={() => setIsSupabaseModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-colors cursor-pointer font-semibold shadow-2xs"
                title="Abrir painel de banco de dados Supabase PostgreSQL"
              >
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden xl:inline">Supabase Cloud</span>
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-extrabold uppercase ${
                  dataMode === 'hybrid' ? 'bg-teal-200 text-teal-950 border border-teal-300' :
                  dataMode === 'cloud' ? 'bg-blue-200 text-blue-950 border border-blue-300' :
                  'bg-amber-200 text-amber-950 border border-amber-300'
                }`}>
                  {dataMode === 'hybrid' ? 'HÍBRIDO' : dataMode === 'cloud' ? 'CLOUD' : 'LOCAL'}
                </span>
              </button>

              {/* Android & Mobile Access */}
              <button
                onClick={() => setIsAndroidModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-900 transition-colors cursor-pointer font-bold shadow-2xs"
                title="Acessar pelo Android, Celular, Tablet ou Rede Local (PWA / APK)"
              >
                <Smartphone className="w-3.5 h-3.5 text-teal-600" />
                <span className="hidden xl:inline">Android & Mobile</span>
                <span className="text-[9px] px-1 py-0.2 rounded font-black uppercase bg-teal-200 text-teal-950">
                  APK/PWA
                </span>
              </button>

              {/* Ubuntu Linux Installer */}
              <button
                onClick={() => setIsInstallerModalOpen(true)}
                className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-800 transition-colors cursor-pointer font-semibold shadow-2xs"
                title="Baixar instalador Python e script .sh para Linux Ubuntu"
              >
                <Terminal className="w-3.5 h-3.5 text-orange-600" />
                <span>Instalador Ubuntu</span>
              </button>

              {/* Folder Comercial & Proposta */}
              <button
                onClick={() => setIsCommercialModalOpen(true)}
                className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 transition-colors cursor-pointer font-bold shadow-2xs"
                title="Apresentação Comercial & Folder para Clientes FarmaCore"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Folder Comercial</span>
              </button>

              {/* Licença & Assinatura UbjFarma */}
              <button
                onClick={() => setIsSubscriptionModalOpen(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer font-bold shadow-2xs ${
                  subscription.isBlocked 
                    ? 'bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100 animate-pulse'
                    : subscription.status === 'grace_period'
                    ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                    : subscription.daysRemaining <= 5
                    ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                }`}
                title="Controle de Assinatura & Vigência da Licença UbjFarma"
              >
                <CheckCircle className={`w-3.5 h-3.5 ${
                  subscription.isBlocked ? 'text-rose-600' : subscription.daysRemaining <= 5 ? 'text-amber-600' : 'text-emerald-600'
                }`} />
                <span className="hidden xl:inline">Licença</span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase ${
                  subscription.isBlocked 
                    ? 'bg-rose-200 text-rose-950 border border-rose-300' 
                    : subscription.daysRemaining <= 0 
                    ? 'bg-amber-200 text-amber-950 border border-amber-300' 
                    : 'bg-emerald-200 text-emerald-950 border border-emerald-300'
                }`}>
                  {subscription.isBlocked 
                    ? 'BLOQUEADO' 
                    : subscription.daysRemaining <= 0 
                    ? 'TOLERÂNCIA' 
                    : `${subscription.daysRemaining}D`}
                </span>
              </button>
            </>
          )}
        </div>

        {/* Right: Quick RBAC Role Switcher & User Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* RBAC Selector */}
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
            <div className="flex items-center gap-1 pl-1.5 sm:pl-2">
              <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span className="text-[11px] font-medium text-slate-600 hidden sm:inline">Perfil:</span>
            </div>
            
            <select
              value={activeUser.id}
              onChange={(e) => {
                const u = users.find(item => item.id === e.target.value);
                if (u) setActiveUser(u);
              }}
              className="bg-white border border-slate-200 text-xs font-semibold text-slate-800 rounded-md px-1.5 sm:px-2 py-1 focus:outline-none focus:ring-1 focus:ring-teal-500 cursor-pointer max-w-[120px] sm:max-w-[190px] truncate"
            >
              {users.map(u => {
                const isMaster = u.id === 'usr_admin' || u.username.toLowerCase() === 'admin';
                return (
                  <option key={u.id} value={u.id}>
                    {isMaster ? '👑 ' : ''}{u.name} {isMaster ? '(Master)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Badge of active role */}
          <span className={`text-[11px] font-semibold px-2 py-1 rounded-md border hidden lg:inline-block ${activeRoleDef?.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
            {activeRoleDef?.name.split('(')[0].trim()}
          </span>

          {/* Dashboard Shortcut button */}
          {onGoToDashboard && (
            <button
              onClick={onGoToDashboard}
              title="Ir para o Dashboard Principal"
              className="p-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors flex items-center gap-1 text-xs font-semibold cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
          )}

          {/* Reset button */}
          <button
            onClick={() => {
              if (confirm('Deseja reinicializar os dados e restaurar as tabelas para os padrões operacionais de fábrica?')) {
                resetSystem();
              }
            }}
            title="Restaurar padrões operacionais de fábrica"
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Logout button */}
          <button
            onClick={logout}
            title="Encerrar Sessão (Fazer Logout)"
            className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-rose-200 transition-colors flex items-center gap-1 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline">Sair</span>
          </button>
        </div>
      </div>
    </header>
  );
};
