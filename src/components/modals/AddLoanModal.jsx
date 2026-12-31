import { useState, useRef } from 'react';
import { FiX, FiUploadCloud, FiTrash2, FiLoader } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import { compressImage, formatFileSize } from '../../lib/imageCompressor';
import { uploadLoanImages } from '../../lib/firebaseStorage';
import NativeDialog from '../ui/NativeDialog';

const CHANNEL_OPTIONS = [
  { id: 'ai_call', label: 'AI Voice Call', desc: 'Simulated preview & tracking' },
  { id: 'email_sent', label: 'Email Notice', desc: 'Multilingual reminder' },
  { id: 'sms', label: 'SMS Text', desc: 'Status queue marker' },
];

export default function AddLoanModal() {
  const { isAddModalOpen, setIsAddModalOpen, addLoan } = usePocketPromise();
  const { t } = useLanguage();
  const fileInputRef = useRef(null);

  const [debtor, setDebtor] = useState('');
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [channels, setChannels] = useState(['ai_call', 'email_sent', 'sms']);
  const [notes, setNotes] = useState('');
  const [images, setImages] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (!isSubmitting) setIsAddModalOpen(false);
  };

  const handleFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    if (images.length + selectedFiles.length > 3) {
      toast.error('You can upload up to 3 proof images.');
      return;
    }

    setIsCompressing(true);
    const toastId = toast.loading('Compressing proof images...');

    try {
      const compressedResults = await Promise.all(
        selectedFiles.map(async (file) => {
          const res = await compressImage(file, {
            maxWidth: 1200,
            maxHeight: 1200,
            quality: 0.72,
          });
          return {
            ...res,
            id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
          };
        })
      );

      setImages((prev) => [...prev, ...compressedResults].slice(0, 3));
      toast.success(`Compressed ${compressedResults.length} image(s)`, { id: toastId });
    } catch (err) {
      console.error('Compression error:', err);
      toast.error('Failed to compress selected images.', { id: toastId });
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (id) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const toggleChannel = (id) => {
    setChannels((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) {
          toast.error('Keep at least one reminder channel selected.');
          return prev;
        }
        return prev.filter((c) => c !== id);
      }
      return [...prev, id];
    });
  };

  const toggleSelectAll = () => {
    setChannels((prev) => (prev.length === 3 ? ['ai_call'] : ['ai_call', 'email_sent', 'sms']));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!debtor.trim() || !amount || !dueDate) {
      toast.error('Please fill in Debtor Name, Amount, and Promise Date.');
      return;
    }

    setIsSubmitting(true);
    const submitToast = toast.loading(
      images.length > 0 ? 'Uploading proof & saving loan...' : 'Saving loan record...'
    );

    try {
      const tempLoanId = `loan_${Date.now()}`;
      const uploadedUrls = images.length > 0 ? await uploadLoanImages(images, tempLoanId) : [];

      await addLoan({
        debtor: debtor.trim(),
        amount: parseFloat(amount),
        phone: phone.trim(),
        email: email.trim(),
        dueDate,
        channels,
        notes: notes.trim(),
        imageUrls: uploadedUrls,
      });

      toast.success(`Loan recorded for ${debtor.trim()}`, { id: submitToast });

      setIsAddModalOpen(false);
      setDebtor('');
      setAmount('');
      setPhone('');
      setEmail('');
      setDueDate('');
      setNotes('');
      setImages([]);
      setChannels(['ai_call', 'email_sent', 'sms']);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save loan. Please try again.', { id: submitToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <NativeDialog
      isOpen={isAddModalOpen}
      onClose={handleClose}
      labelledBy="add-loan-title"
      preventBackdropClose={isSubmitting}
      maxWidth="560px"
    >
      {/* Header */}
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
            id="add-loan-title"
            style={{
              fontSize: '1.1rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            {t('modal.addLoanTitle')}
          </h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {t('modal.addLoanDesc')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          disabled={isSubmitting}
          aria-label="Close add loan dialog"
          className="saas-btn saas-btn-ghost"
          style={{ minHeight: '34px', padding: '6px' }}
        >
          <FiX size={18} />
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label
            htmlFor="loan-debtor"
            style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
          >
            {t('modal.debtorName')} <span style={{ color: 'var(--danger)' }}>*</span>
          </label>
          <input
            id="loan-debtor"
            name="debtor"
            type="text"
            autoFocus
            required
            autoComplete="name"
            placeholder="e.g. Rahul Sharma"
            value={debtor}
            onChange={(e) => setDebtor(e.target.value)}
            className="saas-input"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div>
            <label
              htmlFor="loan-amount"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
            >
              {t('modal.amountInr')} <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <input
              id="loan-amount"
              name="amount"
              type="number"
              inputMode="decimal"
              min="1"
              step="any"
              required
              placeholder="5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="saas-input tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="loan-due-date"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
            >
              {t('modal.dueDate')} <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <input
              id="loan-due-date"
              name="dueDate"
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="saas-input"
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div>
            <label
              htmlFor="loan-phone"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
            >
              {t('modal.phone')}
            </label>
            <input
              id="loan-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="saas-input"
            />
          </div>

          <div>
            <label
              htmlFor="loan-email"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
            >
              {t('modal.email')}
            </label>
            <input
              id="loan-email"
              name="email"
              type="email"
              autoComplete="email"
              autocorrect="off"
              autocapitalize="none"
              spellCheck={false}
              placeholder="name@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="saas-input"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="loan-notes"
            style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, marginBottom: '6px', color: 'var(--text-secondary)' }}
          >
            {t('modal.notes')}
          </label>
          <textarea
            id="loan-notes"
            name="notes"
            rows={2}
            placeholder="Reason, UPI reference, or agreed terms..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="saas-input"
            style={{ minHeight: '72px', resize: 'vertical' }}
          />
        </div>

        {/* Proof Upload */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
              {t('modal.proofDocs')}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Auto-compressed</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            className="visually-hidden"
            id="loan-proof-files"
          />

          {images.length < 3 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isCompressing}
              className="saas-inset"
              style={{
                width: '100%',
                padding: '16px',
                borderStyle: 'dashed',
                borderColor: 'var(--border-strong)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                color: 'var(--text-secondary)',
              }}
            >
              {isCompressing ? <FiLoader size={20} className="animate-spin" /> : <FiUploadCloud size={20} style={{ color: 'var(--primary)' }} />}
              <span style={{ fontSize: '0.84rem', fontWeight: 500 }}>
                {isCompressing ? 'Compressing images...' : 'Click to attach receipt or ID proof'}
              </span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                PNG, JPG, or WebP · {images.length}/3 attached
              </span>
            </button>
          )}

          {images.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
              {images.map((item) => (
                <div
                  key={item.id}
                  className="saas-inset"
                  style={{
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    {item.dataUrl && (
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--success)' }}>
                        {formatFileSize(item.compressedSize)} ({item.savedPercent}% smaller)
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeImage(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="saas-btn saas-btn-danger"
                    style={{ minHeight: '30px', padding: '5px 8px' }}
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Channels */}
        <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <legend style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
              Reminder Channels ({channels.length} selected)
            </legend>
            <button
              type="button"
              onClick={toggleSelectAll}
              className="saas-btn saas-btn-ghost"
              style={{ minHeight: '26px', padding: '2px 8px', fontSize: '0.75rem', color: 'var(--primary)' }}
            >
              {channels.length === 3 ? 'Reset to 1' : 'Select All (3)'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
            {CHANNEL_OPTIONS.map((opt) => {
              const selected = channels.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleChannel(opt.id)}
                  className="saas-btn"
                  style={{
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    padding: '10px 12px',
                    minHeight: '56px',
                    textAlign: 'left',
                    backgroundColor: selected ? 'var(--primary-tint)' : 'var(--bg-inset)',
                    borderColor: selected ? 'var(--primary-border)' : 'var(--border-subtle)',
                    color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{opt.label}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="saas-btn saas-btn-secondary"
          >
            {t('modal.cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isCompressing}
            className="saas-btn saas-btn-primary"
          >
            {isSubmitting ? t('modal.saving') : t('modal.saveLoan')}
          </button>
        </div>
      </form>
    </NativeDialog>
  );
}
