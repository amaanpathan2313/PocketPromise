import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { SignIn, SignUp, useAuth } from '@clerk/clerk-react';
import { Toaster } from 'react-hot-toast';
import AppShell from './components/layout/AppShell';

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
              <div
                style={{
                  minHeight: '100dvh',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '24px',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <SignIn
                  routing="path"
                  path="/sign-in"
                  signUpUrl="/sign-up"
                  fallbackRedirectUrl="/dashboard"
                />
              </div>
            </PublicAuthRoute>
          }
        />

        <Route
          path="/sign-up/*"
          element={
            <PublicAuthRoute>
              <div
                style={{
                  minHeight: '100dvh',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '24px',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <SignUp
                  routing="path"
                  path="/sign-up"
                  signInUrl="/sign-in"
                  fallbackRedirectUrl="/dashboard"
                />
              </div>
            </PublicAuthRoute>
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}
