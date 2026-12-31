import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/clerk-react';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import App from './App.jsx';
import './index.css';

const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

function MissingConfigScreen() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="saas-card" style={{ maxWidth: '480px', padding: '24px' }}>
        <h1
          style={{
            fontSize: '1.15rem',
            fontWeight: 600,
            fontFamily: 'var(--font-display)',
            marginBottom: '8px',
          }}
        >
          Configuration Required
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          <code>VITE_CLERK_PUBLISHABLE_KEY</code> is missing from this build. Add your{' '}
          <code>VITE_*</code> environment variables in <code>.env</code> (local) or Netlify Site
          Environment Variables, then rebuild and redeploy.
        </p>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        {!CLERK_KEY ? (
          <MissingConfigScreen />
        ) : (
          <ClerkProvider
            publishableKey={CLERK_KEY}
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            signInFallbackRedirectUrl="/dashboard"
            signUpFallbackRedirectUrl="/dashboard"
            afterSignOutUrl="/sign-in"
          >
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </ClerkProvider>
        )}
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>
);
