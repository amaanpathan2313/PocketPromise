import { useState, useRef } from 'react';
import { FiX, FiUploadCloud, FiTrash2, FiLoader, FiEye, FiInfo } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import { compressImage, formatFileSize } from '../../lib/imageCompressor';
import { uploadLoanImages } from '../../lib/firebaseStorage';
import {
  MAX_NOTES_LENGTH,
  MOBILE_DIGIT_LENGTH,
  isPastDueDate,
  sanitizeMobileInput,
  validateAmount,
  validateChannels,
  validateDebtor,
  validateDueDate,
  validateEmail,
  validateLoanForm,
  validateNotes,
  validatePhone,
  validateProofFiles,
} from '../../lib/loanValidation';
import NativeDialog from '../ui/NativeDialog';

const CHANNEL_OPTIONS = [
  { id: 'ai_call', labelKey: 'modal.channelAiCall', descKey: 'modal.channelAiCallDesc' },
  { id: 'email_sent', labelKey: 'modal.channelEmail', descKey: 'modal.channelEmailDesc' },
  { id: 'sms', labelKey: 'modal.channelSms', descKey: 'modal.channelSmsDesc' },
];

const FIELD_INPUT_IDS = {
  debtor: 'loan-debtor',
  amount: 'loan-amount',
  dueDate: 'loan-due-date',
  phone: 'loan-phone',
  email: 'loan-email',
  notes: 'loan-notes',
};

export default function AddLoanModal() {
  const { isAddModalOpen, setIsAddModalOpen, addLoan, openLightbox } = usePocketPromise();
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
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [proofError, setProofError] = useState(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetFormState = () => {
    setDebtor('');
    setAmount('');
    setPhone('');
    setEmail('');
    setDueDate('');
    setNotes('');
    setImages([]);
    setChannels(['ai_call', 'email_sent', 'sms']);
    setErrors({});
    setTouched({});
    setProofError(null);
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setErrors({});
      setTouched({});
      setProofError(null);
      setIsAddModalOpen(false);
    }
  };

  const runFieldValidation = (field, value) => {
    let err = null;
    if (field === 'debtor') err = validateDebtor(value);
    else if (field === 'amount') err = validateAmount(value);
    else if (field === 'dueDate') err = validateDueDate(value);
    else if (field === 'phone') err = validatePhone(value);
    else if (field === 'email') err = validateEmail(value);
    else if (field === 'notes') err = validateNotes(value);
    else if (field === 'channels') err = validateChannels(value);

    setErrors((prev) => {
      if (!err && !prev[field]) return prev;
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const handleFieldBlur = (field, value) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    runFieldValidation(field, value);
  };

  const handleFieldChange = (field, value, setter) => {
    setter(value);
    if (touched[field] || errors[field]) {
      runFieldValidation(field, value);
    }
  };

  const handleFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const { validFiles, error } = validateProofFiles(selectedFiles, images.length);
    if (error) {
      setProofError(error);
      toast.error(t(error.key, error.params));
      if (validFiles.length === 0) {
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    } else {
      setProofError(null);
    }

    setIsCompressing(true);
    const toastId = toast.loading(t('modal.proofDropCompressing'));

    try {
      const compressedResults = await Promise.all(
        validFiles.map(async (file) => {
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
    setProofError(null);
  };

  const previewImage = (item) => {
    if (!item?.dataUrl) return;
    const orderedUrls = [
      item.dataUrl,
      ...images.filter((img) => img.id !== item.id && img.dataUrl).map((img) => img.dataUrl),
    ];
    openLightbox(orderedUrls, item.name || t('modal.proofDocs'));
  };

  const toggleChannel = (id) => {
    setChannels((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) {
          const err = { key: 'validation.channelsRequired' };
          setErrors((ePrev) => ({ ...ePrev, channels: err }));
          toast.error(t(err.key));
          return prev;
        }
        const next = prev.filter((c) => c !== id);
        runFieldValidation('channels', next);
        return next;
      }
      const next = [...prev, id];
      runFieldValidation('channels', next);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const next = channels.length === 3 ? ['ai_call'] : ['ai_call', 'email_sent', 'sms'];
    setChannels(next);
    runFieldValidation('channels', next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateLoanForm(
      { debtor, amount, dueDate, phone, email, notes, channels },
      { checkChannels: true }
    );

    if (!validation.isValid) {
      setErrors(validation.errors);
      setTouched({
        debtor: true,
        amount: true,
        dueDate: true,
        phone: true,
        email: true,
        notes: true,
        channels: true,
      });
      toast.error(t('validation.fixErrors'));
      const focusId = FIELD_INPUT_IDS[validation.firstErrorField];
      if (focusId) document.getElementById(focusId)?.focus();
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
      resetFormState();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save loan. Please try again.', { id: submitToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const showPastDateHint = !errors.dueDate && dueDate && isPastDueDate(dueDate);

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
      <form noValidate onSubmit={handleSubmit} style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
            autoComplete="name"
            maxLength={80}
            aria-invalid={Boolean(errors.debtor)}
            aria-describedby={errors.debtor ? 'loan-debtor-error' : undefined}
            placeholder={t('modal.debtorPlaceholder')}
            value={debtor}
            onChange={(e) => handleFieldChange('debtor', e.target.value, setDebtor)}
            onBlur={(e) => handleFieldBlur('debtor', e.target.value)}
            className="saas-input"
          />
          {errors.debtor && (
            <p id="loan-debtor-error" role="alert" className="field-error">
              {t(errors.debtor.key, errors.debtor.params)}
            </p>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '12px' }}>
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
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'loan-amount-error' : undefined}
              placeholder="5000"
              value={amount}
              onChange={(e) => handleFieldChange('amount', e.target.value, setAmount)}
              onBlur={(e) => handleFieldBlur('amount', e.target.value)}
              className="saas-input tabular-nums"
            />
            {errors.amount && (
              <p id="loan-amount-error" role="alert" className="field-error">
                {t(errors.amount.key, errors.amount.params)}
              </p>
            )}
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
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={errors.dueDate ? 'loan-due-date-error' : undefined}
              value={dueDate}
              onChange={(e) => handleFieldChange('dueDate', e.target.value, setDueDate)}
              onBlur={(e) => handleFieldBlur('dueDate', e.target.value)}
              className="saas-input"
            />
            {errors.dueDate && (
              <p id="loan-due-date-error" role="alert" className="field-error">
                {t(errors.dueDate.key, errors.dueDate.params)}
              </p>
            )}
            {showPastDateHint && (
              <p className="field-hint">{t('validation.dueDatePastHint')}</p>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '12px' }}>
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
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={MOBILE_DIGIT_LENGTH}
              pattern="[0-9]{10}"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'loan-phone-error' : undefined}
              placeholder="9876543210"
              value={phone}
              onChange={(e) => handleFieldChange('phone', sanitizeMobileInput(e.target.value), setPhone)}
              onBlur={(e) => handleFieldBlur('phone', e.target.value)}
              className="saas-input tabular-nums"
            />
            {errors.phone && (
              <p id="loan-phone-error" role="alert" className="field-error">
                {t(errors.phone.key, errors.phone.params)}
              </p>
            )}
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
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'loan-email-error' : undefined}
              placeholder="name@email.com"
              value={email}
              onChange={(e) => handleFieldChange('email', e.target.value, setEmail)}
              onBlur={(e) => handleFieldBlur('email', e.target.value)}
              className="saas-input"
            />
            {errors.email && (
              <p id="loan-email-error" role="alert" className="field-error">
                {t(errors.email.key, errors.email.params)}
              </p>
            )}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', gap: '8px' }}>
            <label
              htmlFor="loan-notes"
              style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
            >
              {t('modal.notes')}
            </label>
            <span
              className="tabular-nums"
              style={{
                fontSize: '0.72rem',
                color: notes.length > MAX_NOTES_LENGTH ? 'var(--danger)' : 'var(--text-muted)',
              }}
            >
              {notes.length}/{MAX_NOTES_LENGTH}
            </span>
          </div>
          <textarea
            id="loan-notes"
            name="notes"
            rows={2}
            maxLength={MAX_NOTES_LENGTH + 20}
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={errors.notes ? 'loan-notes-error' : undefined}
            placeholder={t('modal.notesPlaceholder')}
            value={notes}
            onChange={(e) => handleFieldChange('notes', e.target.value, setNotes)}
            onBlur={(e) => handleFieldBlur('notes', e.target.value)}
            className="saas-input"
            style={{ minHeight: '72px', resize: 'vertical' }}
          />
          {errors.notes && (
            <p id="loan-notes-error" role="alert" className="field-error">
              {t(errors.notes.key, errors.notes.params)}
            </p>
          )}
        </div>

        {/* Proof Upload */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
              {t('modal.proofDocs')}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('modal.autoCompressed')}</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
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
                borderColor: proofError ? 'var(--danger)' : 'var(--border-strong)',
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
                {isCompressing ? t('modal.proofDropCompressing') : t('modal.proofDropTitle')}
              </span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                {t('modal.proofDropFormats', { count: images.length })}
              </span>
            </button>
          )}

          {proofError && (
            <p role="alert" className="field-error">
              {t(proofError.key, proofError.params)}
            </p>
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
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => previewImage(item)}
                    title={t('modal.proofPreviewBtn')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      minWidth: 0,
                      flex: '1 1 160px',
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {item.dataUrl && (
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '8px',
                          objectFit: 'cover',
                          flexShrink: 0,
                          border: '1px solid var(--border-subtle)',
                        }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--success)' }}>
                        {formatFileSize(item.compressedSize)} ({item.savedPercent}% smaller)
                      </div>
                    </div>
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {item.dataUrl && (
                      <button
                        type="button"
                        onClick={() => previewImage(item)}
                        className="saas-btn saas-btn-secondary"
                        style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.76rem' }}
                      >
                        <FiEye size={13} />
                        <span>{t('modal.proofPreviewBtn')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="saas-btn saas-btn-danger"
                      style={{ minHeight: '32px', padding: '5px 8px' }}
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '6px',
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  lineHeight: 1.4,
                }}
              >
                <FiInfo size={14} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
                <span>{t('modal.proofWhereHint')}</span>
              </div>
            </div>
          )}
        </div>

        {/* Channels */}
        <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', gap: '8px', flexWrap: 'wrap' }}>
            <legend style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
              {t('modal.channelsHeading', { count: channels.length })}
            </legend>
            <button
              type="button"
              onClick={toggleSelectAll}
              className="saas-btn saas-btn-ghost"
              style={{ minHeight: '26px', padding: '2px 8px', fontSize: '0.75rem', color: 'var(--primary)' }}
            >
              {channels.length === 3 ? t('modal.channelsReset') : t('modal.channelsSelectAll')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{t(opt.labelKey)}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                    {t(opt.descKey)}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.channels && (
            <p role="alert" className="field-error">
              {t(errors.channels.key, errors.channels.params)}
            </p>
          )}
        </fieldset>

        {/* Actions */}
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
