import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { FiLogOut, FiSun, FiMoon, FiCheckCircle, FiAlertCircle, FiGlobe, FiRefreshCw } from 'react-icons/fi';
import { useLoans } from '../hooks/useLoans';
import { useStats } from '../hooks/useStats';
import { useSignOutHandler } from '../hooks/useSignOutHandler';
import { usePocketPromise } from '../context/PocketPromiseContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { isEmailConfigured } from '../lib/reminderEngine';
import { isFirebaseConfigured } from '../lib/firebaseStorage';
import { rtdb, ref, get } from '../lib/firebase';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { handleSignOut, isSigningOut } = useSignOutHandler();
  const { activeLoans, paidLoans } = useLoans();
  const stats = useStats(activeLoans, paidLoans);
  const { aiPrefs, updateAiPrefs, setActiveTab, setStatusFilter, setOverdueBucketFilter } = usePocketPromise();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, languages, t } = useLanguage();

  const [checkingSync, setCheckingSync] = useState(false);
  const [showEmailGuide, setShowEmailGuide] = useState(false);

  const emailReady = isEmailConfigured();
  const storageReady = isFirebaseConfigured();

  const handlePrefChange = (key, value) => {
    updateAiPrefs({ [key]: value });
    toast.success('Preference saved');
  };

  const handleLanguageChange = (langObj) => {
    setLanguage(langObj.code);
    toast.success(t('settings.languageSaved', { lang: langObj.nativeLabel }));
  };

  const handleCheckFirebaseSync = async () => {
    if (checkingSync) return;
    setCheckingSync(true);
    try {
      await get(ref(rtdb, 'loans'));
      toast.success(t('action.connected'));
    } catch (err) {
      console.warn('RTDB check failed:', err);
      toast.error(t('action.connectionError'));
    } finally {
      setCheckingSync(false);
    }
  };

  const goToDashboardFiltered = (tab, filter) => {
    setOverdueBucketFilter(null);
    setActiveTab(tab);
    setStatusFilter(filter);
    navigate('/dashboard');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '880px' }}>
      {/* Profile & Interactive Portfolio Shortcuts */}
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

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', width: 'min(100%, 340px)' }}>
            <button
              type="button"
              onClick={() => goToDashboardFiltered('dashboard', 'active')}
              className="saas-inset"
              style={{
                padding: '10px 14px',
                flex: '1 1 130px',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('settings.activeLoans')}</div>
              <div className="tabular-nums" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {stats.activeCount} ({stats.overdueCount})
              </div>
            </button>

            <button
              type="button"
              onClick={() => goToDashboardFiltered('debtors', 'all')}
              className="saas-inset"
              style={{
                padding: '10px 14px',
                flex: '1 1 130px',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t('settings.totalBorrowers')}</div>
              <div className="tabular-nums" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {stats.totalBorrowers}
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* System Language */}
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
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'var(--primary-tint)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FiGlobe size={18} />
            </div>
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
                {t('settings.languageTitle')}
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                {t('settings.languageDesc')}
              </p>
            </div>
          </div>

          <div role="group" aria-label={t('settings.languageTitle')} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {languages.map((langObj) => {
              const active = language === langObj.code;
              return (
                <button
                  key={langObj.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleLanguageChange(langObj)}
                  className={active ? 'saas-btn saas-btn-primary' : 'saas-btn saas-btn-secondary'}
                  style={{ minHeight: '36px' }}
                >
                  <span>{langObj.nativeLabel}</span>
                  {langObj.code !== 'en' && (
                    <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>({langObj.label})</span>
                  )}
                </button>
              );
            })}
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
              {t('settings.appearanceTitle')}
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '3px' }}>
              {t('settings.appearanceDesc')}
            </p>
          </div>

          <div role="group" aria-label={t('settings.appearanceTitle')} style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
              className={theme === 'dark' ? 'saas-btn saas-btn-primary' : 'saas-btn saas-btn-secondary'}
              style={{ minHeight: '36px' }}
            >
              <FiMoon size={15} />
              {t('settings.dark')}
            </button>
            <button
              type="button"
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
              className={theme === 'light' ? 'saas-btn saas-btn-primary' : 'saas-btn saas-btn-secondary'}
              style={{ minHeight: '36px' }}
            >
              <FiSun size={15} />
              {t('settings.light')}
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
          {t('settings.voicePrefsTitle')}
        </h2>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
          {t('settings.voicePrefsDesc')}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '16px' }}>
          <div>
            <label
              htmlFor="pref-voice-dialect"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}
            >
              {t('settings.voiceDialect')}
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
              <option value="Marathi (Polite Reminder)">Marathi (Polite Reminder)</option>
              <option value="English (Neutral International)">English (Neutral International)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-call-frequency"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}
            >
              {t('settings.callFrequency')}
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

      {/* Interactive Integration Health */}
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
          {t('settings.deliveryTitle')}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div
            className="saas-inset"
            style={{
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{t('settings.firebaseLabel')}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {t('settings.firebaseDesc')}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                {storageReady ? t('settings.configured') : t('settings.localFallback')}
              </span>
              <button
                type="button"
                onClick={handleCheckFirebaseSync}
                disabled={checkingSync}
                className="saas-btn saas-btn-secondary"
                style={{ minHeight: '30px', padding: '4px 10px', fontSize: '0.76rem' }}
              >
                <FiRefreshCw size={12} className={checkingSync ? 'animate-spin' : ''} />
                {checkingSync ? t('action.checking') : t('action.checkConnection')}
              </button>
            </div>
          </div>

          <div className="saas-inset" style={{ padding: '12px 14px' }}>
            <button
              type="button"
              aria-expanded={showEmailGuide}
              onClick={() => setShowEmailGuide((p) => !p)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('settings.emailjsLabel')}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {emailReady ? t('settings.emailjsReadyDesc') : t('settings.emailjsFallbackDesc')}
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
                  flexShrink: 0,
                }}
              >
                {emailReady ? <FiCheckCircle size={15} /> : <FiAlertCircle size={15} />}
                {emailReady ? t('settings.active') : t('settings.mailtoFallback')}
              </span>
            </button>

            {showEmailGuide && (
              <div
                style={{
                  marginTop: '10px',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.5,
                }}
              >
                {t('settings.emailjsSetupHint')}
              </div>
            )}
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
            {t('settings.signOutDesc')}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="saas-btn saas-btn-danger"
        >
          <FiLogOut size={16} />
          {isSigningOut ? t('nav.signingOut') : t('settings.signOut')}
        </button>
      </section>
    </div>
  );
}
