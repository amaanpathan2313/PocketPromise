import { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import {
  FiSearch,
  FiBell,
  FiPlus,
  FiMenu,
  FiSun,
  FiMoon,
  FiMail,
  FiCheckCircle,
  FiX,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

const PAGE_TITLES = {
  '/history': { titleKey: 'nav.history', subtitleKey: 'header.subtitle.history' },
  '/settings': { titleKey: 'nav.settings', subtitleKey: 'header.subtitle.settings' },
};

const TAB_TITLES = {
  dashboard: { titleKey: 'nav.overview', subtitleKey: 'header.subtitle.dashboard' },
  debtors: { titleKey: 'nav.debtors', subtitleKey: 'header.subtitle.debtors' },
  reminders: { titleKey: 'nav.reminders', subtitleKey: 'header.subtitle.reminders' },
  analytics: { titleKey: 'nav.analytics', subtitleKey: 'header.subtitle.analytics' },
};

export default function HeaderBar({ sidebarOpen = true, onToggleSidebar }) {
  const { user } = useUser();
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const location = useLocation();
  const {
    allLoans,
    searchQuery,
    setSearchQuery,
    setIsAddModalOpen,
    activeRemindersCount,
    activeTab,
    startEmail,
    markAsRepaid,
  } = usePocketPromise();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifContainerRef = useRef(null);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (e) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  const userName = user?.firstName || 'there';
  const routeHeader = PAGE_TITLES[location.pathname];
  const headerMeta = routeHeader || TAB_TITLES[activeTab] || TAB_TITLES.dashboard;

  const pendingLoans = (allLoans || []).filter(
    (l) => l.status !== 'Repaid' && l.statusType !== 'repaid'
  );

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 30,
        backgroundColor: 'var(--bg-canvas)',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '14px clamp(16px, 2.5vw, 32px)',
      }}
    >
      <div
        style={{
          width: 'min(100%, 1440px)',
          marginInline: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        {/* Left: Sidebar Toggle + Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-controls="primary-sidebar"
            aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            className="saas-btn saas-btn-secondary"
            style={{ minHeight: '38px', padding: '8px' }}
          >
            <FiMenu size={18} />
          </button>

          <div style={{ minWidth: 0 }}>
            <h1
              style={{
                fontSize: 'clamp(1.15rem, 1.8vw, 1.35rem)',
                fontWeight: 600,
                fontFamily: 'var(--font-display)',
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
                margin: 0,
                lineHeight: 1.2,
              }}
            >
              {location.pathname === '/' || location.pathname === '/dashboard'
                ? activeTab === 'dashboard'
                  ? t('header.welcome', { name: userName })
                  : t(headerMeta.titleKey)
                : t(headerMeta.titleKey)}
            </h1>
            <p
              style={{
                color: 'var(--text-muted)',
                fontSize: '0.8125rem',
                marginTop: '2px',
              }}
            >
              {t(headerMeta.subtitleKey)}
            </p>
          </div>
        </div>

        {/* Right: Search, Theme, Notifications, Primary CTA */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <search>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <FiSearch
                size={15}
                style={{
                  position: 'absolute',
                  left: '12px',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="search"
                aria-label={t('header.searchPlaceholder')}
                placeholder={t('header.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="saas-input"
                style={{
                  minHeight: '38px',
                  paddingLeft: '36px',
                  paddingRight: searchQuery ? '32px' : '12px',
                  width: 'clamp(180px, 20vw, 240px)',
                  fontSize: '0.875rem',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  style={{
                    position: 'absolute',
                    right: '8px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <FiX size={14} />
                </button>
              )}
            </div>
          </search>

          {/* Theme Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="saas-btn saas-btn-secondary"
            style={{ minHeight: '38px', width: '38px', padding: 0 }}
          >
            {theme === 'dark' ? <FiSun size={16} /> : <FiMoon size={16} />}
          </button>

          {/* Notification Bell Popover */}
          <div ref={notifContainerRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-expanded={notifOpen}
              aria-controls="header-reminders-popover"
              aria-label={`Active reminders (${activeRemindersCount})`}
              title="Active reminders"
              className="saas-btn saas-btn-secondary"
              style={{ minHeight: '38px', width: '38px', padding: 0, position: 'relative' }}
            >
              <FiBell size={16} />
              {activeRemindersCount > 0 && (
                <span
                  className="tabular-nums"
                  style={{
                    position: 'absolute',
                    top: '-5px',
                    right: '-5px',
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 5px',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--primary)',
                    color: 'var(--text-inverse)',
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid var(--bg-canvas)',
                  }}
                >
                  {activeRemindersCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                id="header-reminders-popover"
                role="region"
                aria-label="Pending reminders"
                className="saas-card"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 8px)',
                  width: 'min(92vw, 340px)',
                  backgroundColor: 'var(--bg-elevated)',
                  boxShadow: 'var(--shadow-strong)',
                  zIndex: 60,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                    {t('header.pendingFollowups', { count: pendingLoans.length })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="saas-btn saas-btn-ghost"
                    style={{ minHeight: '28px', padding: '4px' }}
                  >
                    <FiX size={14} />
                  </button>
                </div>

                <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                  {pendingLoans.length === 0 ? (
                    <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                      {t('header.noPending')}
                    </div>
                  ) : (
                    pendingLoans.slice(0, 6).map((loan) => {
                      const isOverdue = loan.dueDate && new Date(loan.dueDate) < new Date();
                      return (
                        <div
                          key={loan.id}
                          style={{
                            padding: '12px 16px',
                            borderBottom: '1px solid var(--border-subtle)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                color: 'var(--text-primary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {loan.debtor}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: isOverdue ? 'var(--warning)' : 'var(--text-muted)' }}>
                              ₹{Number(loan.amount || 0).toLocaleString('en-IN')} · {t('header.due')} {loan.dueDateDisplay || loan.dueDate}
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                            <button
                              type="button"
                              title="Send Email Reminder"
                              aria-label={`Email ${loan.debtor}`}
                              onClick={() => {
                                setNotifOpen(false);
                                startEmail(loan);
                              }}
                              className="saas-btn saas-btn-secondary"
                              style={{ minHeight: '30px', padding: '5px 8px' }}
                            >
                              <FiMail size={13} />
                            </button>
                            <button
                              type="button"
                              title="Mark as Repaid"
                              aria-label={`Mark ${loan.debtor} repaid`}
                              onClick={() => {
                                markAsRepaid(loan.id);
                                toast.success(`Marked ${loan.debtor} as repaid`);
                              }}
                              className="saas-btn saas-btn-secondary"
                              style={{ minHeight: '30px', padding: '5px 8px', color: 'var(--success)' }}
                            >
                              <FiCheckCircle size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="saas-btn saas-btn-primary"
            style={{ minHeight: '38px' }}
          >
            <FiPlus size={16} />
            <span>{t('header.addLoan')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
