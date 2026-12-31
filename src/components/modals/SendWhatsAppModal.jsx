import { useState } from 'react';
import { FiX, FiMessageCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useUser } from '@clerk/clerk-react';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  MOBILE_DIGIT_LENGTH,
  buildWhatsAppUrl,
  sanitizeMobileInput,
  validatePhone,
} from '../../lib/loanValidation';
import templates from '../../lib/messages';
import NativeDialog from '../ui/NativeDialog';

const MAX_WHATSAPP_MSG_LENGTH = 2000;

function WhatsAppFormContent({ whatsappingLoan, onClose }) {
  const { updateLoan, setLoans } = usePocketPromise();
  const { emailTemplateIndex, t } = useLanguage();
  const { user } = useUser();

  const lenderName = user?.fullName || user?.firstName || 'Lender';
  const debtorName = whatsappingLoan.debtor || whatsappingLoan.borrowerName || 'Friend';
  const formattedAmount = Number(whatsappingLoan.amount || 0).toLocaleString('en-IN');

  const [selectedLang, setSelectedLang] = useState(emailTemplateIndex);
  const [recipientPhone, setRecipientPhone] = useState(() =>
    sanitizeMobileInput(whatsappingLoan.phone || whatsappingLoan.borrowerPhone || '')
  );
  const [message, setMessage] = useState(() =>
    templates[emailTemplateIndex].body(debtorName, formattedAmount, lenderName)
  );
  const [phoneError, setPhoneError] = useState(null);
  const [messageError, setMessageError] = useState(null);

  const handleLanguageSelect = (idx) => {
    setSelectedLang(idx);
    setMessage(templates[idx].body(debtorName, formattedAmount, lenderName));
    setMessageError(null);
  };

  const handleOpenWhatsApp = (e) => {
    e.preventDefault();
    const cleanedPhone = sanitizeMobileInput(recipientPhone);
    const pErr = validatePhone(cleanedPhone, { required: true });
    if (pErr) {
      setPhoneError(pErr);
      toast.error(t(pErr.key, pErr.params));
      document.getElementById('whatsapp-recipient-phone')?.focus();
      return;
    }

    const trimmedMsg = message.trim();
    if (!trimmedMsg) {
      const mErr = { key: 'whatsapp.messageRequired' };
      setMessageError(mErr);
      toast.error(t(mErr.key));
      document.getElementById('whatsapp-message-body')?.focus();
      return;
    }

    const updates = {
      phone: cleanedPhone,
      remindersCount: (whatsappingLoan.remindersCount || 0) + 1,
      lastReminderSent: new Date().toISOString(),
    };
    if (updateLoan) {
      updateLoan(whatsappingLoan.id, updates);
    } else if (setLoans) {
      setLoans((prev) => prev.map((l) => (l.id === whatsappingLoan.id ? { ...l, ...updates } : l)));
    }

    const waUrl = buildWhatsAppUrl(cleanedPhone, trimmedMsg, '91');
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    toast.success(t('whatsapp.openedToast', { name: debtorName }));
    onClose();
  };

  return (
    <>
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
            id="send-whatsapp-title"
            style={{
              fontSize: '1.1rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            {t('whatsapp.modalTitle')}
          </h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {debtorName} · ₹{formattedAmount}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close WhatsApp reminder dialog"
          className="saas-btn saas-btn-ghost"
          style={{ minHeight: '34px', padding: '6px' }}
        >
          <FiX size={18} />
        </button>
      </div>

      <form
        noValidate
        onSubmit={handleOpenWhatsApp}
        style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: '14px' }}
      >
        <div>
          <label
            htmlFor="whatsapp-recipient-phone"
            style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
          >
            {t('whatsapp.phoneLabel')} <span style={{ color: 'var(--danger)' }}>*</span>
          </label>
          <input
            id="whatsapp-recipient-phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={MOBILE_DIGIT_LENGTH}
            pattern="[0-9]{10}"
            aria-invalid={Boolean(phoneError)}
            aria-describedby={phoneError ? 'whatsapp-phone-error' : undefined}
            value={recipientPhone}
            onChange={(e) => {
              const cleaned = sanitizeMobileInput(e.target.value);
              setRecipientPhone(cleaned);
              if (phoneError) setPhoneError(validatePhone(cleaned, { required: true }));
            }}
            onBlur={(e) => setPhoneError(validatePhone(e.target.value, { required: true }))}
            placeholder="9876543210"
            className="saas-input tabular-nums"
          />
          {phoneError && (
            <p id="whatsapp-phone-error" role="alert" className="field-error">
              {t(phoneError.key, phoneError.params)}
            </p>
          )}
        </div>

        <div>
          <span style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}>
            {t('modal.messageLanguage')}
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {templates.map((tmpl, idx) => {
              const active = selectedLang === idx;
              return (
                <button
                  key={tmpl.lang}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleLanguageSelect(idx)}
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
                  {tmpl.lang}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="whatsapp-message-body"
            style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
          >
            {t('modal.message')} <span style={{ color: 'var(--danger)' }}>*</span>
          </label>
          <textarea
            id="whatsapp-message-body"
            rows={6}
            maxLength={MAX_WHATSAPP_MSG_LENGTH}
            aria-invalid={Boolean(messageError)}
            aria-describedby={messageError ? 'whatsapp-msg-error' : undefined}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (messageError && e.target.value.trim()) setMessageError(null);
            }}
            className="saas-input"
            style={{ minHeight: '132px', resize: 'vertical' }}
          />
          {messageError && (
            <p id="whatsapp-msg-error" role="alert" className="field-error">
              {t(messageError.key, messageError.params)}
            </p>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            flexWrap: 'wrap',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <button type="button" onClick={onClose} className="saas-btn saas-btn-secondary">
            {t('modal.cancel')}
          </button>

          <button
            type="submit"
            className="saas-btn saas-btn-primary"
            style={{ backgroundColor: '#16a34a', color: '#ffffff' }}
          >
            <FiMessageCircle size={15} />
            {t('whatsapp.openBtn')}
          </button>
        </div>
      </form>
    </>
  );
}

export default function SendWhatsAppModal() {
  const { whatsappingLoan, closeWhatsApp } = usePocketPromise();

  return (
    <NativeDialog
      isOpen={Boolean(whatsappingLoan)}
      onClose={closeWhatsApp}
      labelledBy="send-whatsapp-title"
      maxWidth="540px"
    >
      {whatsappingLoan && (
        <WhatsAppFormContent key={whatsappingLoan.id} whatsappingLoan={whatsappingLoan} onClose={closeWhatsApp} />
      )}
    </NativeDialog>
  );
}

