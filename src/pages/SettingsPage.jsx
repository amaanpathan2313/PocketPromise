import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import { FiLogOut, FiSun, FiMoon, FiCheckCircle, FiAlertCircle, FiGlobe, FiRefreshCw, FiMail, FiSend } from 'react-icons/fi';
import { useLoans } from '../hooks/useLoans';
import { useStats } from '../hooks/useStats';
import { useSignOutHandler } from '../hooks/useSignOutHandler';
import { usePocketPromise } from '../context/PocketPromiseContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { sendReminderEmail } from '../lib/reminderEngine';
import { validateEmail } from '../lib/loanValidation';
import { rtdb, ref, get } from '../lib/firebase';
import { RELATIONSHIP_OPTIONS } from '../lib/messages';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { handleSignOut, isSigningOut } = useSignOutHandler();
  const { activeLoans, paidLoans } = useLoans();
  const stats = useStats(activeLoans, paidLoans);
  const { aiPrefs, updateAiPrefs, setActiveTab, setStatusFilter, setOverdueBucketFilter } = usePocketPromise();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, languages, languageLabel, t } = useLanguage();

  const [checkingSync, setCheckingSync] = useState(false);
  const [dbStatus, setDbStatus] = useState('idle');
  const [showEmailTest, setShowEmailTest] = useState(false);
  const [testEmail, setTestEmail] = useState(null);
  const [testEmailError, setTestEmailError] = useState(null);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [emailTestStatus, setEmailTestStatus] = useState('idle');

  const userPrimaryEmail = user?.primaryEmailAddress?.emailAddress || '';
  const effectiveTestEmail = testEmail ?? userPrimaryEmail;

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
      setDbStatus('connected');
      toast.success(t('action.connected'));
    } catch (err) {
      console.warn('Database connection check failed:', err);
      setDbStatus('error');
      toast.error(t('action.connectionError'));
    } finally {
      setCheckingSync(false);
    }
  };

  const handleSendTestMail = async (e) => {
    e.preventDefault();
    if (sendingTestEmail) return;

    const trimmed = effectiveTestEmail.trim();
    const err = validateEmail(trimmed, { required: true });
    if (err) {
      setTestEmailError(err);
      toast.error(t(err.key, err.params));
      return;
    }

    setTestEmailError(null);
    setSendingTestEmail(true);
    try {
      const senderName = user?.fullName || user?.firstName || 'PocketPromise';
      const result = await sendReminderEmail(
        {
          email: trimmed,
          debtor: user?.firstName || 'Test Recipient',
          amount: 500,
          dueDateDisplay: 'Test Check',
        },
        senderName,
        `Hello! This is a test email sent from PocketPromise Settings to confirm email delivery to ${trimmed}.`,
        'PocketPromise — Test Mail Check'
      );

      if (result.method === 'emailjs') {
        setEmailTestStatus('sent');
        toast.success(t('settings.testMailSent', { email: trimmed }));
      } else {
        setEmailTestStatus('mailto');
        window.open(result.mailtoUrl, '_blank');
        toast(t('settings.testMailMailto', { email: trimmed }), { icon: '✉️' });
      }
    } catch (error) {
      console.warn('Test mail check failed:', error);
      setEmailTestStatus('error');
      toast.error(error?.text || error?.message || t('settings.testMailFailed'));
    } finally {
      setSendingTestEmail(false);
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
            <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              {t('settings.voiceDialect')}
            </div>
            <div
              className="saas-inset"
              style={{
                minHeight: '44px',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                fontSize: '0.86rem',
                color: 'var(--text-primary)',
                fontWeight: 500,
              }}
            >
              <span>{languageLabel}</span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                {t('settings.callLanguageSync', { lang: languageLabel })}
              </span>
            </div>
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

          <div>
            <label
              htmlFor="pref-relationship"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}
            >
              {t('settings.relationshipLabel')}
            </label>
            <select
              id="pref-relationship"
              value={aiPrefs.relationship || 'friend'}
              onChange={(e) => handlePrefChange('relationship', e.target.value)}
              className="saas-input"
            >
              {RELATIONSHIP_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {t(opt.labelKey)}
                </option>
              ))}
            </select>
            <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '5px' }}>
              {t('settings.relationshipHint')}
            </p>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {dbStatus !== 'idle' && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: dbStatus === 'connected' ? 'var(--success)' : 'var(--danger)',
                  }}
                >
                  {dbStatus === 'connected' ? <FiCheckCircle size={15} /> : <FiAlertCircle size={15} />}
                  {dbStatus === 'connected' ? t('settings.dbConnected') : t('settings.dbFailed')}
                </span>
              )}
              <button
                type="button"
                onClick={handleCheckFirebaseSync}
                disabled={checkingSync}
                className="saas-btn saas-btn-secondary"
                style={{ minHeight: '34px', padding: '5px 12px', fontSize: '0.78rem' }}
              >
                <FiRefreshCw size={13} className={checkingSync ? 'animate-spin' : ''} />
                {checkingSync ? t('action.checking') : t('action.checkConnection')}
              </button>
            </div>
          </div>

          <div className="saas-inset" style={{ padding: '12px 14px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {t('settings.emailjsLabel')}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {t('settings.emailCheckDesc')}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {emailTestStatus !== 'idle' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color:
                        emailTestStatus === 'sent'
                          ? 'var(--success)'
                          : emailTestStatus === 'error'
                            ? 'var(--danger)'
                            : 'var(--warning)',
                    }}
                  >
                    {emailTestStatus === 'sent' ? <FiCheckCircle size={15} /> : <FiAlertCircle size={15} />}
                    {emailTestStatus === 'sent'
                      ? t('settings.testMailBadgeOk')
                      : emailTestStatus === 'error'
                        ? t('settings.testMailBadgeFail')
                        : t('settings.testMailBadgeMailto')}
                  </span>
                )}

                <button
                  type="button"
                  aria-expanded={showEmailTest}
                  onClick={() => setShowEmailTest((p) => !p)}
                  className="saas-btn saas-btn-secondary"
                  style={{ minHeight: '34px', padding: '5px 12px', fontSize: '0.78rem' }}
                >
                  <FiMail size={13} />
                  {t('settings.checkMailTest')}
                </button>
              </div>
            </div>

            {showEmailTest && (
              <div
                style={{
                  marginTop: '12px',
                  paddingTop: '12px',
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <form
                  noValidate
                  onSubmit={handleSendTestMail}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                    <input
                      type="email"
                      aria-label={t('settings.testEmailPlaceholder')}
                      placeholder={t('settings.testEmailPlaceholder')}
                      value={effectiveTestEmail}
                      aria-invalid={Boolean(testEmailError)}
                      aria-describedby={testEmailError ? 'settings-test-email-error' : undefined}
                      onChange={(e) => {
                        setTestEmail(e.target.value);
                        if (testEmailError) {
                          setTestEmailError(validateEmail(e.target.value, { required: true }));
                        }
                      }}
                      className="saas-input"
                      style={{ minHeight: '38px' }}
                    />
                    {testEmailError && (
                      <p id="settings-test-email-error" role="alert" className="field-error">
                        {t(testEmailError.key, testEmailError.params)}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={sendingTestEmail}
                    className="saas-btn saas-btn-primary"
                    style={{ minHeight: '38px' }}
                  >
                    <FiSend size={14} />
                    {sendingTestEmail ? t('settings.sendingTestMail') : t('settings.sendTestMail')}
                  </button>
                </form>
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
