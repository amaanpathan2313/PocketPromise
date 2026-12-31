import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import {
  FiGrid,
  FiUsers,
  FiBell,
  FiClock,
  FiBarChart2,
  FiSettings,
  FiLogOut,
  FiX,
} from 'react-icons/fi';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useSignOutHandler } from '../../hooks/useSignOutHandler';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: FiGrid, path: '/dashboard' },
  { id: 'debtors', label: 'Debtors & Loans', icon: FiUsers, path: '/dashboard' },
  { id: 'reminders', label: 'Active Reminders', icon: FiBell, path: '/dashboard' },
  { id: 'analytics', label: 'Analytics', icon: FiBarChart2, path: '/dashboard' },
  { id: 'history', label: 'Transaction History', icon: FiClock, path: '/history' },
  { id: 'settings', label: 'Settings', icon: FiSettings, path: '/settings' },
];

export default function PocketPromiseSidebar({
  desktopOpen = true,
  mobileOpen = false,
  isDesktop = true,
  onCloseSidebar,
  onCloseMobile,
}) {
  const { user } = useUser();
  const { handleSignOut, isSigningOut } = useSignOutHandler();
  const { activeTab, setActiveTab, activeRemindersCount } = usePocketPromise();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen, onCloseMobile]);

  const isDashboardRoute = location.pathname === '/' || location.pathname === '/dashboard';

  const isItemActive = (item) => {
    if (item.path === '/history') return location.pathname === '/history';
    if (item.path === '/settings') return location.pathname === '/settings';
    return isDashboardRoute && activeTab === item.id;
  };

  const handleNavClick = (item) => {
    if (item.path === '/dashboard') {
      setActiveTab(item.id);
      if (!isDashboardRoute) navigate('/dashboard');
    } else {
      navigate(item.path);
    }
    if (!isDesktop) {
      onCloseMobile?.();
    }
  };

  const displayName = user?.fullName || user?.firstName || 'User';
  const displayEmail = user?.primaryEmailAddress?.emailAddress || 'Personal Workspace';
  const avatarUrl = user?.imageUrl || null;
  const isSidebarInteractive = isDesktop ? desktopOpen : mobileOpen;

  return (
    <>
      {mobileOpen && !isDesktop && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(6, 8, 14, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 40,
          }}
        />
      )}

      <aside
        id="primary-sidebar"
        aria-label="Primary navigation"
        inert={!isSidebarInteractive ? true : undefined}
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-subtle)',
        }}
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh shrink-0 flex-col overflow-hidden transition-all duration-200 ease-out lg:sticky lg:top-0 ${
          mobileOpen ? 'w-64 translate-x-0 border-r' : 'w-64 -translate-x-full border-r'
        } ${
          desktopOpen
            ? 'lg:w-64 lg:translate-x-0 lg:border-r'
            : 'lg:w-0 lg:translate-x-0 lg:border-r-0'
        }`}
      >
        <div className="flex h-full w-64 shrink-0 flex-col">
          {/* Brand Header */}
          <div
            style={{
              padding: '20px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => handleNavClick(NAV_ITEMS[0])}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--primary)',
                  color: 'var(--text-inverse)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  boxShadow: 'var(--shadow-soft)',
                }}
              >
                P
              </div>
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '1.05rem',
                    letterSpacing: '-0.02em',
                    color: 'var(--text-primary)',
                    lineHeight: 1.15,
                  }}
                >
                  PocketPromise
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                  Repayment Ledger
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onCloseSidebar}
              aria-label="Close navigation menu"
              title="Close sidebar"
              className="saas-btn saas-btn-ghost"
              style={{ minHeight: '32px', padding: '6px' }}
            >
              <FiX size={18} />
            </button>
          </div>

          {/* Navigation Links */}
          <nav
            style={{
              flex: 1,
              padding: '16px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                padding: '4px 10px 8px',
              }}
            >
              Workspace
            </div>

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleNavClick(item)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: active ? '1px solid var(--primary-border)' : '1px solid transparent',
                    backgroundColor: active ? 'var(--primary-tint)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontSize: '0.875rem',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                    transition: 'background-color 160ms ease, color 160ms ease, border-color 160ms ease',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <Icon
                      size={17}
                      style={{
                        color: active ? 'var(--primary)' : 'var(--text-muted)',
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.label}
                    </span>
                  </span>

                  {item.id === 'reminders' && activeRemindersCount > 0 && (
                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        padding: '1px 7px',
                        borderRadius: '9999px',
                        backgroundColor: active ? 'var(--primary)' : 'var(--bg-elevated)',
                        color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                        border: active ? 'none' : '1px solid var(--border-subtle)',
                      }}
                    >
                      {activeRemindersCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* User Footer + Logout */}
          <div
            style={{
              padding: '14px 12px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1px solid var(--border-strong)',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--primary-tint)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                >
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {displayName}
                </span>
                <span
                  style={{
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {displayEmail}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              title={isSigningOut ? 'Signing out...' : 'Log Out'}
              aria-label="Log Out"
              className="saas-btn saas-btn-ghost"
              style={{
                minHeight: '34px',
                padding: '7px',
                color: 'var(--text-muted)',
                flexShrink: 0,
              }}
            >
              <FiLogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
