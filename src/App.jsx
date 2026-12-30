import { Routes, Route, Navigate } from 'react-router-dom';
import { SignIn, SignUp, useAuth } from '@clerk/clerk-react';
import { Toaster } from 'react-hot-toast';
import AppShell from './components/layout/AppShell';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';

function AuthLoadingScreen() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#080c16',
        color: '#94a3b8',
        fontSize: '0.95rem',
      }}
    >
      Loading session...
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
            background: '#0c101d',
            color: '#f1f5f9',
            border: '1px solid rgba(0, 210, 255, 0.25)',
            borderRadius: '12px',
            fontSize: '0.88rem',
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6)',
          },
        }}
      />

      <Routes>
        {/* Main Dashboard Layout (AppShell) */}
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        {/* Clerk Auth Pages */}
        <Route
          path="/sign-in/*"
          element={
            <PublicAuthRoute>
              <div
                style={{
                  minHeight: '100dvh',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#080c16',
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
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#080c16',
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

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}
