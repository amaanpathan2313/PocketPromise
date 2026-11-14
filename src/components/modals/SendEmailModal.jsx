import { useState, useEffect } from 'react';
import { FiX, FiMail, FiSend, FiExternalLink, FiLoader, FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useUser } from '@clerk/clerk-react';
import { sendReminderEmail } from '../../lib/reminderEngine';
import templates from '../../lib/messages';

export default function SendEmailModal() {
  const { emailingLoan, closeEmail, updateLoan, setLoans } = usePocketPromise();
  const { user } = useUser();

  const [selectedLang, setSelectedLang] = useState(0); // 0 = Hindi/Hinglish
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isSending, setIsSending] = useState(false);

  const lenderName = user?.fullName || user?.firstName || 'Lender';
  const debtorName = emailingLoan?.debtor || emailingLoan?.borrowerName || 'Friend';
  const amountNumber = Number(emailingLoan?.amount || 0);
  const formattedAmount = amountNumber.toLocaleString('en-IN');

  // Sync state when emailingLoan changes
  useEffect(() => {
    if (!emailingLoan) return;

    // Pre-fill recipient email automatically from the loan record
    setRecipientEmail(emailingLoan.email || emailingLoan.borrowerEmail || '');

    const t = templates[selectedLang];
    setSubject(t.subject(debtorName, formattedAmount, lenderName));
    setBody(t.body(debtorName, formattedAmount, lenderName));
  }, [emailingLoan, selectedLang, debtorName, formattedAmount, lenderName]);

  if (!emailingLoan) return null;

  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  };

  const handleSendEmailJS = async () => {
    const trimmedEmail = recipientEmail.trim();
    if (!trimmedEmail) {
      toast.error('Please enter the recipient email address.');
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      toast.error('Please enter a valid email address (e.g., name@domain.com).');
      return;
    }

    setIsSending(true);
    const toastId = toast.loading('Sending automated reminder email...', {
      style: { background: '#0c101d', color: '#f1f5f9' },
    });

    try {
      // 1. Prepare loan object with updated recipient email
      const loanWithEmail = {
        ...emailingLoan,
        email: trimmedEmail,
        debtor: debtorName,
        amount: amountNumber,
      };

      // 2. Send via EmailJS
      const result = await sendReminderEmail(loanWithEmail, lenderName, body, subject);

      if (result.method === 'emailjs') {
        toast.success(`Reminder email delivered to ${debtorName}!`, {
          id: toastId,
          icon: '✉️',
        });
      } else if (result.method === 'mailto') {
        window.open(result.mailtoUrl, '_blank');
        toast.success(`Opened in your email client!`, {
          id: toastId,
          icon: '📨',
        });
      }

      // 3. Save the email and increment reminders count in Firebase Realtime Database & local state
      const updates = {
        email: trimmedEmail,
        remindersCount: (emailingLoan.remindersCount || 0) + 1,
        lastReminderSent: new Date().toISOString(),
      };

      if (updateLoan) {
        updateLoan(emailingLoan.id, updates);
      } else if (setLoans) {
        setLoans((prev) =>
          prev.map((l) => (l.id === emailingLoan.id ? { ...l, ...updates } : l))
        );
      }

      closeEmail();
    } catch (err) {
      console.error('EmailJS error:', err);
      const detail = err?.text || err?.message || 'Check EmailJS connection';
      toast.error(`EmailJS: ${detail}`, {
        id: toastId,
        duration: 6000,
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenGmail = () => {
    const trimmedEmail = recipientEmail.trim();
    if (!trimmedEmail) {
      toast.error('Please enter an email address first.');
      return;
    }

    // Automatically save entered email into the loan record for future use
    if (trimmedEmail !== emailingLoan.email && updateLoan) {
      updateLoan(emailingLoan.id, { email: trimmedEmail });
    }

    const mailtoUrl = `mailto:${encodeURIComponent(trimmedEmail)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
    window.open(mailtoUrl, '_blank');
    closeEmail();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 8, 16, 0.85)',
        backdropFilter: 'blur(8px)',
        zIndex: 120,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={() => !isSending && closeEmail()}
    >
      <div
        style={{
          backgroundColor: '#0c101d',
          border: '1px solid rgba(249, 115, 22, 0.3)',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '560px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '26px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.8), 0 0 30px rgba(249, 115, 22, 0.1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(249, 115, 22, 0.15)',
                color: '#f97316',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FiMail size={18} />
            </div>
            <div>
              <h3 style={{ color: '#ffffff', fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>
                Send Reminder Email
              </h3>
              <p style={{ color: '#94a3b8', fontSize: '0.82rem', margin: '2px 0 0 0' }}>
                Follow up with <strong style={{ color: '#f1f5f9' }}>{debtorName}</strong> on{' '}
                <strong style={{ color: '#00D2FF' }}>₹{formattedAmount}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={closeEmail}
            disabled={isSending}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: 'none',
              color: '#94a3b8',
              borderRadius: '8px',
              padding: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Recipient Email Input Field (Auto-filled & Fully Editable) */}
        <div
          style={{
            backgroundColor: '#141b2d',
            border: recipientEmail.trim()
              ? '1px solid rgba(0, 210, 255, 0.3)'
              : '1px solid rgba(249, 115, 22, 0.4)',
            borderRadius: '12px',
            padding: '12px 14px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FiMail size={14} color="#00D2FF" />
              Recipient Email Address (Borrower)
            </label>
            {recipientEmail.trim() && isValidEmail(recipientEmail) && (
              <span style={{ fontSize: '0.72rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}>
                <FiCheck size={12} /> Ready
              </span>
            )}
          </div>

          <input
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="Enter borrower's email (e.g. friend@gmail.com)"
            style={{
              width: '100%',
              backgroundColor: '#0c101d',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '8px',
              padding: '9px 12px',
              color: '#ffffff',
              fontSize: '0.86rem',
              outline: 'none',
            }}
          />
          {!recipientEmail.trim() ? (
            <p style={{ color: '#f59e0b', fontSize: '0.74rem', margin: '6px 0 0 0' }}>
              ⚠️ Type an email above. It will automatically save to this borrower&apos;s record.
            </p>
          ) : (
            <p style={{ color: '#64748b', fontSize: '0.74rem', margin: '6px 0 0 0' }}>
              Auto-saved to {debtorName}&apos;s profile on send.
            </p>
          )}
        </div>

        {/* Language Tabs */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
            Choose Reminder Language
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {templates.map((tpl, idx) => (
              <button
                key={tpl.lang}
                type="button"
                onClick={() => setSelectedLang(idx)}
                style={{
                  backgroundColor: selectedLang === idx ? 'rgba(249, 115, 22, 0.15)' : '#141b2d',
                  border: selectedLang === idx ? '1.5px solid #f97316' : '1px solid rgba(255, 255, 255, 0.08)',
                  color: selectedLang === idx ? '#f97316' : '#94a3b8',
                  padding: '8px 6px',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  fontWeight: selectedLang === idx ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.15s ease',
                }}
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Subject Line */}
        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
            Email Subject
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            style={{
              width: '100%',
              backgroundColor: '#141b2d',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '8px',
              padding: '9px 12px',
              color: '#ffffff',
              fontSize: '0.86rem',
              outline: 'none',
            }}
          />
        </div>

        {/* Message Body */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
            Message Content (Editable)
          </label>
          <textarea
            rows={7}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            style={{
              width: '100%',
              backgroundColor: '#141b2d',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '10px',
              padding: '10px 12px',
              color: '#ffffff',
              fontSize: '0.84rem',
              lineHeight: 1.5,
              outline: 'none',
              resize: 'vertical',
            }}
          />
        </div>

        {/* Send Action Buttons */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleOpenGmail}
            disabled={!recipientEmail.trim() || isSending}
            style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#cbd5e1',
              padding: '12px',
              borderRadius: '10px',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: recipientEmail.trim() ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              opacity: !recipientEmail.trim() ? 0.5 : 1,
            }}
          >
            <FiExternalLink size={15} />
            <span>Open in Gmail</span>
          </button>

          <button
            type="button"
            onClick={handleSendEmailJS}
            disabled={!recipientEmail.trim() || isSending}
            style={{
              flex: 1.5,
              backgroundColor: '#f97316',
              backgroundImage: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
              border: 'none',
              color: '#ffffff',
              padding: '12px',
              borderRadius: '10px',
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: recipientEmail.trim() && !isSending ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: '0 4px 16px rgba(249, 115, 22, 0.4)',
              opacity: !recipientEmail.trim() || isSending ? 0.5 : 1,
            }}
          >
            {isSending ? (
              <>
                <FiLoader className="animate-spin" size={16} />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <FiSend size={15} />
                <span>Send via EmailJS</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
