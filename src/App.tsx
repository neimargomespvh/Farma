import React, { useState } from 'react';
import { PharmacyProvider, usePharmacy } from './context/PharmacyContext';
import { ModuleId } from './types/pharmacy';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoginScreen } from './components/auth/LoginScreen';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { SupervisorOverrideModal } from './components/layout/SupervisorOverrideModal';
import { SupabaseModal } from './components/supabase/SupabaseModal';
import { UbuntuInstallerModal } from './components/installer/UbuntuInstallerModal';
import { AndroidAccessModal } from './components/mobile/AndroidAccessModal';

// Modules
import { ModDashboard } from './components/modules/ModDashboard';
import { Mod0Security } from './components/modules/Mod0Security';
import { Mod1Cadastros } from './components/modules/Mod1Cadastros';
import { Mod2PDV } from './components/modules/Mod2PDV';
import { Mod3Estoque } from './components/modules/Mod3Estoque';
import { Mod4Compras } from './components/modules/Mod4Compras';
import { Mod5Fiscal } from './components/modules/Mod5Fiscal';
import { Mod6Financeiro } from './components/modules/Mod6Financeiro';
import { Mod7CRM } from './components/modules/Mod7CRM';
import { Mod8Servicos } from './components/modules/Mod8Servicos';
import { Mod9Multiloja } from './components/modules/Mod9Multiloja';
import { Mod10Utilitarios } from './components/modules/Mod10Utilitarios';

import { CommercialPresentationModal } from './components/common/CommercialPresentationModal';
import { SubscriptionLockScreen } from './components/subscription/SubscriptionLockScreen';
import { SubscriptionWarningBanner } from './components/subscription/SubscriptionWarningBanner';
import { SubscriptionModal } from './components/subscription/SubscriptionModal';

const AppContent: React.FC = () => {
  const { 
    isAuthenticated, 
    isSupabaseModalOpen, 
    setIsSupabaseModalOpen,
    isInstallerModalOpen,
    setIsInstallerModalOpen,
    isCommercialModalOpen,
    setIsCommercialModalOpen,
    isAndroidModalOpen,
    setIsAndroidModalOpen,
    subscription,
    isSubscriptionBlocked,
    isSubscriptionModalOpen,
    setIsSubscriptionModalOpen,
    applyLicenseKey,
    applyEmergencyCode,
    renewSubscription,
    simulateExpiration,
    resetSubscription,
    isMasterUser
  } = usePharmacy();
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // 1. Trava Rígida de Segurança: Se a assinatura estiver vencida ou violada, bloqueia o acesso total ao sistema
  if (isSubscriptionBlocked) {
    return (
      <SubscriptionLockScreen 
        subscription={subscription}
        onApplyLicenseKey={applyLicenseKey}
        onApplyEmergencyCode={applyEmergencyCode}
        onRenewDays={renewSubscription}
        onResetSubscription={resetSubscription}
      />
    );
  }

  // 2. Se não estiver autenticado, exibe a tela de login
  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  const renderModuleContent = () => {
    switch (activeModule) {
      case 'dashboard':
        return <ModDashboard onNavigate={(mod) => { setActiveModule(mod); setIsMobileMenuOpen(false); }} />;
      case 'mod0_seguranca':
        return <Mod0Security />;
      case 'mod1_cadastros':
        return <Mod1Cadastros />;
      case 'mod2_pdv':
        return <Mod2PDV />;
      case 'mod3_estoque':
        return <Mod3Estoque />;
      case 'mod4_compras':
        return <Mod4Compras />;
      case 'mod5_fiscal':
        return <Mod5Fiscal />;
      case 'mod6_financeiro':
        return <Mod6Financeiro />;
      case 'mod7_crm':
        return <Mod7CRM />;
      case 'mod8_servicos':
        return <Mod8Servicos />;
      case 'mod9_multiloja':
        return <Mod9Multiloja />;
      case 'mod10_utilitarios':
        return <Mod10Utilitarios />;
      default:
        return <ModDashboard onNavigate={(mod) => { setActiveModule(mod); setIsMobileMenuOpen(false); }} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800 antialiased selection:bg-[#0057b8] selection:text-white">
      <SubscriptionWarningBanner 
        subscription={subscription} 
        onOpenDetails={() => setIsSubscriptionModalOpen(true)} 
      />
      
      <Header 
        onGoToDashboard={() => {
          setActiveModule('dashboard');
          setIsMobileMenuOpen(false);
        }} 
        onToggleMobileMenu={() => setIsMobileMenuOpen(prev => !prev)}
        isMobileMenuOpen={isMobileMenuOpen}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
      />
      
      <div className="flex-1 flex overflow-hidden relative">
        <Sidebar 
          activeModule={activeModule} 
          onSelectModule={(mod) => {
            setActiveModule(mod);
            setIsMobileMenuOpen(false); // Ocultação automática do menu
          }}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
        />
        
        <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-7 max-w-7xl w-full mx-auto min-w-0 transition-all duration-300">
          {renderModuleContent()}
        </main>
      </div>

      <SupervisorOverrideModal />
      <SupabaseModal 
        isOpen={isSupabaseModalOpen} 
        onClose={() => setIsSupabaseModalOpen(false)} 
      />
      <UbuntuInstallerModal
        isOpen={isInstallerModalOpen}
        onClose={() => setIsInstallerModalOpen(false)}
      />
      <CommercialPresentationModal
        isOpen={isCommercialModalOpen}
        onClose={() => setIsCommercialModalOpen(false)}
      />
      <AndroidAccessModal
        isOpen={isAndroidModalOpen}
        onClose={() => setIsAndroidModalOpen(false)}
      />
      <SubscriptionModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => setIsSubscriptionModalOpen(false)}
        subscription={subscription}
        onApplyLicenseKey={applyLicenseKey}
        onApplyEmergencyCode={applyEmergencyCode}
        onRenewDays={renewSubscription}
        onSimulateExpiration={simulateExpiration}
        onResetSubscription={resetSubscription}
        isMasterUser={isMasterUser}
      />
    </div>
  );
};

export default function App() {
  return (
    <PharmacyProvider>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </PharmacyProvider>
  );
}
