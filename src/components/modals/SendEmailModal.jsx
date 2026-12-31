import { useState, useEffect } from 'react';
import { FiX, FiSend, FiExternalLink } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useUser } from '@clerk/clerk-react';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import { sendReminderEmail, isEmailConfigured } from '../../lib/reminderEngine';
import { validateEmail } from '../../lib/loanValidation';
import templates from '../../lib/messages';
import NativeDialog from '../ui/NativeDialog';

export default function SendEmailModal() {
  const { emailingLoan, closeEmail, updateLoan, setLoans } = usePocketPromise();
  const { emailTemplateIndex, t } = useLanguage();
  const { user } = useUser();

  const [selectedLang, setSelectedLang] = useState(emailTemplateIndex);

  useEffect(() => {
    setSelectedLang(emailTemplateIndex);
  }, [emailTemplateIndex]);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [emailError, setEmailError] = useState(null);
  const [isSending, setIsSending] = useState(false);

  const lenderName = user?.fullName || user?.firstName || 'Lender';
  const debtorName = emailingLoan?.debtor || emailingLoan?.borrowerName || 'Friend';
  const amountNumber = Number(emailingLoan?.amount || 0);
  const formattedAmount = amountNumber.toLocaleString('en-IN');
  const emailJsReady = isEmailConfigured();

  useEffect(() => {
    if (!emailingLoan) return;
    setRecipientEmail(emailingLoan.email || emailingLoan.borrowerEmail || '');
    setEmailError(null);
    const t = templates[selectedLang];
    setSubject(t.subject(debtorName, formattedAmount, lenderName));
    setBody(t.body(debtorName, formattedAmount, lenderName));
  }, [emailingLoan, selectedLang, debtorName, formattedAmount, lenderName]);

  const handleClose = () => {
    if (!isSending) closeEmail();
  };

  const checkRecipientEmail = (val) => {
    const err = validateEmail(val, { required: true });
    setEmailError(err);
    return !err;
  };

  const persistReminderUpdate = (trimmedEmail) => {
    const updates = {
      email: trimmedEmail,
      remindersCount: (emailingLoan.remindersCount || 0) + 1,
      lastReminderSent: new Date().toISOString(),
    };
    if (updateLoan) {
      updateLoan(emailingLoan.id, updates);
    } else if (setLoans) {
      setLoans((prev) => prev.map((l) => (l.id === emailingLoan.id ? { ...l, ...updates } : l)));
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmedEmail = recipientEmail.trim();
    if (!checkRecipientEmail(trimmedEmail)) {
      const err = validateEmail(trimmedEmail, { required: true });
      toast.error(t(err.key, err.params));
      return;
    }

    setIsSending(true);
    const toastId = toast.loading('Preparing reminder email...');

    try {
      const result = await sendReminderEmail(
        { ...emailingLoan, email: trimmedEmail, debtor: debtorName, amount: amountNumber },
        lenderName,
        body,
        subject
      );

      if (result.method === 'emailjs') {
        toast.success(`Reminder email delivered to ${debtorName}`, { id: toastId });
      } else if (result.method === 'mailto') {
        window.open(result.mailtoUrl, '_blank');
        toast.success('Opened email draft in your mail app', { id: toastId });
      }

      persistReminderUpdate(trimmedEmail);
      closeEmail();
    } catch (err) {
      console.error('Email send error:', err);
      toast.error(err?.text || err?.message || 'Failed to send email', { id: toastId });
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenMailClient = () => {
    const trimmedEmail = recipientEmail.trim();
    if (!checkRecipientEmail(trimmedEmail)) {
      const err = validateEmail(trimmedEmail, { required: true });
      toast.error(t(err.key, err.params));
      return;
    }
    persistReminderUpdate(trimmedEmail);
    const mailtoUrl = `mailto:${encodeURIComponent(trimmedEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoUrl, '_blank');
    closeEmail();
  };

  return (
    <NativeDialog
      isOpen={Boolean(emailingLoan)}
      onClose={handleClose}
      labelledBy="send-email-title"
      preventBackdropClose={isSending}
      maxWidth="540px"
    >
      <div
        style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <h1
            id="send-email-title"
            style={{
              fontSize: '1.1rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            {t('modal.sendEmailTitle')}
          </h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {debtorName} · ₹{formattedAmount} ({emailJsReady ? 'EmailJS ready' : 'Mail client fallback'})
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          disabled={isSending}
          aria-label="Close email reminder dialog"
          className="saas-btn saas-btn-ghost"
          style={{ minHeight: '34px', padding: '6px' }}
        >
          <FiX size={18} />
        </button>
      </div>

      <form noValidate onSubmit={handleSend} style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <label
            htmlFor="reminder-recipient-email"
            style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
          >
            {t('modal.recipientEmail')} <span style={{ color: 'var(--danger)' }}>*</span>
          </label>
          <input
            id="reminder-recipient-email"
            type="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'reminder-recipient-email-error' : undefined}
            value={recipientEmail}
            onChange={(e) => {
              setRecipientEmail(e.target.value);
              if (emailError) setEmailError(validateEmail(e.target.value, { required: true }));
            }}
            onBlur={(e) => setEmailError(validateEmail(e.target.value, { required: true }))}
            placeholder="borrower@example.com"
            className="saas-input"
          />
          {emailError && (
            <p id="reminder-recipient-email-error" role="alert" className="field-error">
              {t(emailError.key, emailError.params)}
            </p>
          )}
        </div>

        <div>
          <span style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}>
            {t('modal.messageLanguage')}
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {templates.map((t, idx) => {
              const active = selectedLang === idx;
              return (
                <button
                  key={t.lang}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedLang(idx)}
                  className="saas-btn"
                  style={{
                    minHeight: '34px',
                    padding: '4px 12px',
                    fontSize: '0.8rem',
                    backgroundColor: active ? 'var(--primary-tint)' : 'var(--bg-inset)',
                    borderColor: active ? 'var(--primary-border)' : 'var(--border-subtle)',
                    color: active ? 'var(--primary)' : 'var(--text-secondary)',
                  }}
                >
                  {t.lang}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="reminder-subject"
            style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
          >
            {t('modal.subject')}
          </label>
          <input
            id="reminder-subject"
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="saas-input"
          />
        </div>

        <div>
          <label
            htmlFor="reminder-body"
            style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
          >
            {t('modal.message')}
          </label>
          <textarea
            id="reminder-body"
            rows={5}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="saas-input"
            style={{ minHeight: '120px', resize: 'vertical' }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={handleOpenMailClient}
            disabled={isSending}
            className="saas-btn saas-btn-secondary"
          >
            <FiExternalLink size={15} />
            {t('modal.openMailApp')}
          </button>

          <button type="submit" disabled={isSending} className="saas-btn saas-btn-primary">
            <FiSend size={15} />
            {isSending ? t('modal.saving') : emailJsReady ? 'Send via EmailJS' : t('modal.sendReminder')}
          </button>
        </div>
      </form>
    </NativeDialog>
  );
}
