import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { SignIn, SignUp, useAuth } from '@clerk/clerk-react';
import { Toaster } from 'react-hot-toast';
import { FiCheckCircle } from 'react-icons/fi';
import AppShell from './components/layout/AppShell';
import BrandLogo from './components/ui/BrandLogo';
import authBg from './assets/auth-bg.jpg';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function AuthLoadingScreen() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-muted)',
        fontSize: '0.9rem',
      }}
    >
      Loading workspace...
    </div>
  );
}

/**
 * Redirects unauthenticated visitors to /sign-in once Clerk finishes loading.
 */
function ProtectedRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) return <AuthLoadingScreen />;
  if (!isSignedIn) return <Navigate to="/sign-in" replace />;

  return children;
}

/**
 * Redirects already-authenticated users away from /sign-in and /sign-up to /dashboard.
 */
function PublicAuthRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) return <AuthLoadingScreen />;
  if (isSignedIn) return <Navigate to="/dashboard" replace />;

  return children;
}

const AUTH_HIGHLIGHTS = [
  'Track active loans, promise dates, and overdue aging in real time.',
  'Attach compressed UPI receipts and ID proofs to every record.',
  'Send courteous reminders in English, Hinglish, or Marathi.',
];

function AuthPageShell({ children }) {
  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 'max(clamp(20px, 4vw, 48px), env(safe-area-inset-top, 0px))',
        paddingRight: 'max(clamp(14px, 4vw, 48px), env(safe-area-inset-right, 0px))',
        paddingBottom: 'max(clamp(24px, 4vw, 48px), env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(clamp(14px, 4vw, 48px), env(safe-area-inset-left, 0px))',
        backgroundColor: '#0b0f19',
        overflow: 'hidden',
      }}
    >
      <img
        src={authBg}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      />

      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at center, rgba(11, 15, 25, 0.42) 0%, rgba(11, 15, 25, 0.82) 100%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: 'min(100%, 980px)',
          display: 'grid',
          alignItems: 'center',
          gap: 'clamp(28px, 4vw, 56px)',
        }}
        className="grid-cols-1 lg:grid-cols-[1.05fr_auto]"
      >
        {/* Left: Product Context & Value Copy */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            maxWidth: '460px',
            marginInline: 'auto',
          }}
          className="text-center lg:text-left lg:mx-0"
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
            }}
            className="justify-center lg:justify-start"
          >
            <BrandLogo size="lg" forceLight subtitle="Personal Repayment Ledger" />
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.75rem, 3.2vw, 2.45rem)',
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: '-0.025em',
              color: '#f8fafc',
              margin: 0,
            }}
          >
            Track every rupee lent. Never lose a promise.
          </h1>

          <p
            style={{
              fontSize: '0.96rem',
              lineHeight: 1.6,
              color: '#cbd5e1',
              margin: 0,
            }}
          >
            Keep clear borrower records, attach verified payment proofs, and follow up on
            promised payback dates from one calm workspace.
          </p>

          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: '4px 0 0',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              textAlign: 'left',
            }}
          >
            {AUTH_HIGHLIGHTS.map((item) => (
              <li
                key={item}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  fontSize: '0.875rem',
                  color: '#cbd5e1',
                  lineHeight: 1.45,
                }}
              >
                <FiCheckCircle
                  size={16}
                  style={{ color: '#34d399', flexShrink: 0, marginTop: '3px' }}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Clerk Sign-In / Sign-Up Card */}
        <div style={{ display: 'flex', justifyContent: 'center', minWidth: 0, maxWidth: '100%' }}>{children}</div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3500,
          style: {
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '12px',
            fontSize: '0.875rem',
            boxShadow: 'var(--shadow-medium)',
          },
        }}
      />

      <Routes>
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route
            path="/"
            element={
              <Suspense fallback={<AuthLoadingScreen />}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route
            path="/dashboard"
            element={
              <Suspense fallback={<AuthLoadingScreen />}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route
            path="/history"
            element={
              <Suspense fallback={<AuthLoadingScreen />}>
                <HistoryPage />
              </Suspense>
            }
          />
          <Route
            path="/settings"
            element={
              <Suspense fallback={<AuthLoadingScreen />}>
                <SettingsPage />
              </Suspense>
            }
          />
        </Route>

        <Route
          path="/sign-in/*"
          element={
            <PublicAuthRoute>
              <AuthPageShell>
                <SignIn
                  routing="path"
                  path="/sign-in"
                  signUpUrl="/sign-up"
                  fallbackRedirectUrl="/dashboard"
                />
              </AuthPageShell>
            </PublicAuthRoute>
          }
        />

        <Route
          path="/sign-up/*"
          element={
            <PublicAuthRoute>
              <AuthPageShell>
                <SignUp
                  routing="path"
                  path="/sign-up"
                  signInUrl="/sign-in"
                  fallbackRedirectUrl="/dashboard"
                />
              </AuthPageShell>
            </PublicAuthRoute>
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}
