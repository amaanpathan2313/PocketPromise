import { useUser } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { FiLogOut, FiSun, FiMoon, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { useLoans } from '../hooks/useLoans';
import { useStats } from '../hooks/useStats';
import { useSignOutHandler } from '../hooks/useSignOutHandler';
import { usePocketPromise } from '../context/PocketPromiseContext';
import { useTheme } from '../context/ThemeContext';
import { isEmailConfigured } from '../lib/reminderEngine';
import { isFirebaseConfigured } from '../lib/firebaseStorage';

export default function SettingsPage() {
  const { user } = useUser();
  const { handleSignOut, isSigningOut } = useSignOutHandler();
  const { activeLoans, paidLoans } = useLoans();
  const stats = useStats(activeLoans, paidLoans);
  const { aiPrefs, updateAiPrefs } = usePocketPromise();
  const { theme, setTheme } = useTheme();

  const emailReady = isEmailConfigured();
  const storageReady = isFirebaseConfigured();

  const handlePrefChange = (key, value) => {
    updateAiPrefs({ [key]: value });
    toast.success('Preference saved');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '880px' }}>
      {/* Profile & Portfolio */}
      <section className="saas-card" style={{ padding: '22px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt={user?.fullName || 'User'}
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid var(--border-strong)',
                }}
              />
            ) : (
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-tint)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.2rem',
                  fontWeight: 700,
                }}
              >
                {(user?.firstName || 'U').charAt(0).toUpperCase()}
              </div>
            )}

            <div>
              <h2
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-display)',
                  color: 'var(--text-primary)',
                  margin: 0,
                }}
              >
                {user?.fullName || user?.firstName || 'Workspace User'}
              </h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {user?.primaryEmailAddress?.emailAddress || 'Signed in with Clerk'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <div className="saas-inset" style={{ padding: '10px 14px', minWidth: '120px' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Active Loans</div>
              <div className="tabular-nums" style={{ fontSize: '1rem', fontWeight: 600 }}>
                {stats.activeCount} ({stats.overdueCount} overdue)
              </div>
            </div>
            <div className="saas-inset" style={{ padding: '10px 14px', minWidth: '120px' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Total Borrowers</div>
              <div className="tabular-nums" style={{ fontSize: '1rem', fontWeight: 600 }}>
                {stats.totalBorrowers}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="saas-card" style={{ padding: '22px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2
              style={{
                fontSize: '0.98rem',
                fontWeight: 600,
                fontFamily: 'var(--font-display)',
                color: 'var(--text-primary)',
                margin: 0,
              }}
            >
              Appearance
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '3px' }}>
              Switch between dark-first and light workspace surfaces.
            </p>
          </div>

          <div role="group" aria-label="Color theme" style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
              className={theme === 'dark' ? 'saas-btn saas-btn-primary' : 'saas-btn saas-btn-secondary'}
              style={{ minHeight: '36px' }}
            >
              <FiMoon size={15} />
              Dark
            </button>
            <button
              type="button"
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
              className={theme === 'light' ? 'saas-btn saas-btn-primary' : 'saas-btn saas-btn-secondary'}
              style={{ minHeight: '36px' }}
            >
              <FiSun size={15} />
              Light
            </button>
          </div>
        </div>
      </section>

      {/* AI & Reminder Preferences */}
      <section className="saas-card" style={{ padding: '22px' }}>
        <h2
          style={{
            fontSize: '0.98rem',
            fontWeight: 600,
            fontFamily: 'var(--font-display)',
            color: 'var(--text-primary)',
            marginBottom: '4px',
          }}
        >
          Reminder &amp; Voice Preferences
        </h2>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
          Saved locally for your call preview scripts and follow-up cadence.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <div>
            <label
              htmlFor="pref-voice-dialect"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}
            >
              AI Voice Synthesis Dialect
            </label>
            <select
              id="pref-voice-dialect"
              value={aiPrefs.voiceDialect}
              onChange={(e) => handlePrefChange('voiceDialect', e.target.value)}
              className="saas-input"
            >
              <option value="English (Indian Accent - Polite & Professional)">
                English (Indian Accent - Polite)
              </option>
              <option value="Hindi (Formal Courtesy Call)">Hindi (Formal Courtesy Call)</option>
              <option value="English (Neutral International)">English (Neutral International)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-call-frequency"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}
            >
              Follow-up Schedule Frequency
            </label>
            <select
              id="pref-call-frequency"
              value={aiPrefs.callFrequency}
              onChange={(e) => handlePrefChange('callFrequency', e.target.value)}
              className="saas-input"
            >
              <option value="Every 24 Hours after Due Date">Every 24 Hours after Due Date</option>
              <option value="Every 3 Hours on Due Date">Every 3 Hours on Due Date</option>
              <option value="Gentle 3-Day Interval">Gentle 3-Day Interval</option>
            </select>
          </div>
        </div>
      </section>

      {/* Integration Health */}
      <section className="saas-card" style={{ padding: '22px' }}>
        <h2
          style={{
            fontSize: '0.98rem',
            fontWeight: 600,
            fontFamily: 'var(--font-display)',
            color: 'var(--text-primary)',
            marginBottom: '12px',
          }}
        >
          Delivery &amp; Storage Status
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div
            className="saas-inset"
            style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}
          >
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>Firebase Realtime Database &amp; Storage</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Cloud ledger sync and compressed receipt storage
              </div>
            </div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: storageReady ? 'var(--success)' : 'var(--warning)',
              }}
            >
              {storageReady ? <FiCheckCircle size={15} /> : <FiAlertCircle size={15} />}
              {storageReady ? 'Configured' : 'Local Fallback'}
            </span>
          </div>

          <div
            className="saas-inset"
            style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}
          >
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>EmailJS Direct Delivery</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {emailReady ? 'Direct browser email dispatch enabled' : 'Set VITE_EMAILJS_* keys in .env to send directly; currently uses mailto:'}
              </div>
            </div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: emailReady ? 'var(--success)' : 'var(--warning)',
              }}
            >
              {emailReady ? <FiCheckCircle size={15} /> : <FiAlertCircle size={15} />}
              {emailReady ? 'Active' : 'Mailto Fallback'}
            </span>
          </div>
        </div>
      </section>

      {/* Account Session */}
      <section
        className="saas-card"
        style={{
          padding: '20px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            PocketPromise v1.0
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Sign out of your Clerk session on this device.
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="saas-btn saas-btn-danger"
        >
          <FiLogOut size={16} />
          {isSigningOut ? 'Signing Out...' : 'Sign Out'}
        </button>
      </section>
    </div>
  );
}
