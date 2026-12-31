import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import PocketPromiseSidebar from './PocketPromiseSidebar';
import HeaderBar from '../dashboard/HeaderBar';
import AddLoanModal from '../modals/AddLoanModal';
import ReceivePaymentModal from '../modals/ReceivePaymentModal';
import LoanDetailModal from '../modals/LoanDetailModal';
import AICallSimulatorModal from '../modals/AICallSimulatorModal';
import SendEmailModal from '../modals/SendEmailModal';
import SendWhatsAppModal from '../modals/SendWhatsAppModal';
import ImageLightboxModal from '../modals/ImageLightboxModal';
import { PocketPromiseProvider, usePocketPromise } from '../../context/PocketPromiseContext';

const SIDEBAR_STORAGE_KEY = 'pocket_promise_sidebar_open';

function AppShellContent() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  const { lightboxData, closeLightbox } = usePocketPromise();

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(desktopSidebarOpen));
    } catch {
      // Ignore storage errors
    }
  }, [desktopSidebarOpen]);

  const handleToggleSidebar = () => {
    if (isDesktop) {
      setDesktopSidebarOpen((prev) => !prev);
    } else {
      setMobileSidebarOpen((prev) => !prev);
    }
  };

  const handleCloseSidebar = () => {
    if (isDesktop) {
      setDesktopSidebarOpen(false);
    } else {
      setMobileSidebarOpen(false);
    }
  };

  const sidebarOpen = isDesktop ? desktopSidebarOpen : mobileSidebarOpen;

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100dvh',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Navigation Sidebar */}
      <PocketPromiseSidebar
        desktopOpen={desktopSidebarOpen}
        mobileOpen={mobileSidebarOpen}
        isDesktop={isDesktop}
        onCloseSidebar={handleCloseSidebar}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Workspace */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
        }}
      >
        <HeaderBar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={handleToggleSidebar}
        />

        <main
          style={{
            flex: 1,
            width: 'min(100%, 1440px)',
            marginInline: 'auto',
            paddingTop: 'clamp(16px, 2.5vw, 24px)',
            paddingLeft: 'max(clamp(12px, 2.5vw, 32px), env(safe-area-inset-left, 0px))',
            paddingRight: 'max(clamp(12px, 2.5vw, 32px), env(safe-area-inset-right, 0px))',
            paddingBottom: 'calc(40px + env(safe-area-inset-bottom, 0px))',
            minWidth: 0,
          }}
        >
          <Outlet />
        </main>
      </div>

      {/* Global Modals (available across /dashboard, /history, and /settings) */}
      <AddLoanModal />
      <ReceivePaymentModal />
      <LoanDetailModal />
      <AICallSimulatorModal />
      <SendEmailModal />
      <SendWhatsAppModal />
      <ImageLightboxModal
        isOpen={lightboxData.isOpen}
        images={lightboxData.images}
        title={lightboxData.title}
        onClose={closeLightbox}
      />
    </div>
  );
}

export default function AppShell() {
  return (
    <PocketPromiseProvider>
      <AppShellContent />
    </PocketPromiseProvider>
  );
}
