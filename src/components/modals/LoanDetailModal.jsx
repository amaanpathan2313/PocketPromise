import { useState, useEffect, useRef } from 'react';
import {
  FiX,
  FiEdit2,
  FiMail,
  FiMessageCircle,
  FiPhoneCall,
  FiCheckCircle,
  FiRotateCcw,
  FiTrash2,
  FiImage,
  FiCalendar,
  FiSave,
  FiArrowDownLeft,
  FiUploadCloud,
  FiEye,
  FiLoader,
} from 'react-icons/fi';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import { compressImage } from '../../lib/imageCompressor';
import { uploadLoanImages } from '../../lib/firebaseStorage';
import {
  MAX_NOTES_LENGTH,
  MAX_PROOF_COUNT,
  MOBILE_DIGIT_LENGTH,
  isPastDueDate,
  sanitizeMobileInput,
  validateAmount,
  validateDebtor,
  validateDueDate,
  validateEmail,
  validateLoanForm,
  validateNotes,
  validatePhone,
  validateProofFiles,
} from '../../lib/loanValidation';
import NativeDialog from '../ui/NativeDialog';
import ConfirmDialog from '../ui/ConfirmDialog';

const EDIT_FIELD_IDS = {
  debtor: 'edit-debtor',
  amount: 'edit-amount',
  dueDate: 'edit-due',
  phone: 'edit-phone',
  email: 'edit-email',
  notes: 'edit-notes',
};

export default function LoanDetailModal() {
  const {
    selectedLoan,
    closeLoanDetail,
    updateLoan,
    markAsRepaid,
    reopenLoan,
    openReceiveModal,
    deleteLoan,
    startEmail,
    startWhatsApp,
    startAICall,
    openLightbox,
  } = usePocketPromise();
  const { t } = useLanguage();
  const editFileInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [editProofs, setEditProofs] = useState([]);
  const [editErrors, setEditErrors] = useState({});
  const [editTouched, setEditTouched] = useState({});
  const [editProofError, setEditProofError] = useState(null);
  const [form, setForm] = useState({
    debtor: '',
    amount: '',
    dueDate: '',
    phone: '',
    email: '',
    notes: '',
  });

  useEffect(() => {
    if (!selectedLoan) {
      setIsEditing(false);
      setConfirmDeleteOpen(false);
      setEditErrors({});
      setEditTouched({});
      setEditProofError(null);
      setEditProofs([]);
      return;
    }
    setIsEditing(false);
    setEditErrors({});
    setEditTouched({});
    setEditProofError(null);
    setEditProofs(
      Array.isArray(selectedLoan.imageUrls)
        ? selectedLoan.imageUrls.map((url, idx) => ({ id: `existing-${idx}`, url, isExisting: true }))
        : []
    );
    setForm({
      debtor: selectedLoan.debtor || selectedLoan.borrowerName || '',
      amount: String(selectedLoan.amount ?? ''),
      dueDate: selectedLoan.dueDate || selectedLoan.promiseDate || '',
      phone: sanitizeMobileInput(selectedLoan.phone || selectedLoan.borrowerPhone || ''),
      email: selectedLoan.email || selectedLoan.borrowerEmail || '',
      notes: selectedLoan.notes || '',
    });
  }, [selectedLoan]);

  if (!selectedLoan) return null;

  const isRepaid = selectedLoan.status === 'Repaid' || selectedLoan.statusType === 'repaid';
  const settledAt = selectedLoan.repaidAt || selectedLoan.paidAt;
  const remindersSent = selectedLoan.remindersCount ?? selectedLoan.reminderCount ?? 0;

  const validateSingleEditField = (field, value) => {
    let err = null;
    if (field === 'debtor') err = validateDebtor(value);
    else if (field === 'amount') err = validateAmount(value);
    else if (field === 'dueDate') err = validateDueDate(value);
    else if (field === 'phone') err = validatePhone(value);
    else if (field === 'email') err = validateEmail(value);
    else if (field === 'notes') err = validateNotes(value);

    setEditErrors((prev) => {
      if (!err && !prev[field]) return prev;
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const handleEditChange = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }));
    if (editTouched[field] || editErrors[field]) {
      validateSingleEditField(field, value);
    }
  };

  const handleEditBlur = (field, value) => {
    setEditTouched((prev) => ({ ...prev, [field]: true }));
    validateSingleEditField(field, value);
  };

  const handleEditFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const { validFiles, error } = validateProofFiles(selectedFiles, editProofs.length);
    if (error) {
      setEditProofError(error);
      toast.error(t(error.key, error.params));
      if (validFiles.length === 0) {
        if (editFileInputRef.current) editFileInputRef.current.value = '';
        return;
      }
    } else {
      setEditProofError(null);
    }

    setIsCompressing(true);
    try {
      const compressed = await Promise.all(
        validFiles.map(async (file) => {
          const res = await compressImage(file, { maxWidth: 1200, maxHeight: 1200, quality: 0.72 });
          return {
            ...res,
            id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            url: res.dataUrl,
            isExisting: false,
          };
        })
      );
      setEditProofs((prev) => [...prev, ...compressed].slice(0, MAX_PROOF_COUNT));
    } catch (err) {
      console.error('Compression error:', err);
      toast.error('Failed to compress selected images.');
    } finally {
      setIsCompressing(false);
      if (editFileInputRef.current) editFileInputRef.current.value = '';
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const validation = validateLoanForm(form, { checkChannels: false });
    if (!validation.isValid) {
      setEditErrors(validation.errors);
      setEditTouched({
        debtor: true,
        amount: true,
        dueDate: true,
        phone: true,
        email: true,
        notes: true,
      });
      toast.error(t('validation.fixErrors'));
      const focusId = EDIT_FIELD_IDS[validation.firstErrorField];
      if (focusId) document.getElementById(focusId)?.focus();
      return;
    }

    setIsSaving(true);
    try {
      const existingUrls = editProofs.filter((p) => p.isExisting && p.url).map((p) => p.url);
      const pendingNew = editProofs.filter((p) => !p.isExisting);
      const uploadedNew =
        pendingNew.length > 0 ? await uploadLoanImages(pendingNew, selectedLoan.id) : [];

      await updateLoan(selectedLoan.id, {
        debtor: form.debtor.trim(),
        amount: Number(form.amount),
        dueDate: form.dueDate,
        phone: form.phone.trim(),
        email: form.email.trim(),
        notes: form.notes.trim(),
        imageUrls: [...existingUrls, ...uploadedNew],
      });
      toast.success(t('action.updated'));
      setIsEditing(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update loan details.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <NativeDialog
        isOpen={Boolean(selectedLoan)}
        onClose={closeLoanDetail}
        labelledBy="loan-detail-title"
        maxWidth="560px"
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <img
              src={selectedLoan.avatar}
              alt={selectedLoan.debtor}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1px solid var(--border-strong)',
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <h1
                id="loan-detail-title"
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-display)',
                  color: 'var(--text-primary)',
                  margin: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {selectedLoan.debtor || selectedLoan.borrowerName}
              </h1>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {t('detail.title')} · {selectedLoan.status || 'Active'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="saas-btn saas-btn-secondary"
              style={{ minHeight: '34px', padding: '5px 10px', fontSize: '0.8rem' }}
            >
              <FiEdit2 size={14} />
              <span>{isEditing ? t('modal.cancel') : t('action.edit')}</span>
            </button>

            <button
              type="button"
              onClick={closeLoanDetail}
              aria-label="Close loan details"
              className="saas-btn saas-btn-ghost"
              style={{ minHeight: '34px', padding: '6px' }}
            >
              <FiX size={18} />
            </button>
          </div>
        </div>

        {isEditing ? (
          <form noValidate onSubmit={handleSaveEdit} style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label htmlFor="edit-debtor" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                {t('modal.debtorName')} <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <input
                id="edit-debtor"
                type="text"
                maxLength={80}
                aria-invalid={Boolean(editErrors.debtor)}
                aria-describedby={editErrors.debtor ? 'edit-debtor-error' : undefined}
                value={form.debtor}
                onChange={(e) => handleEditChange('debtor', e.target.value)}
                onBlur={(e) => handleEditBlur('debtor', e.target.value)}
                className="saas-input"
              />
              {editErrors.debtor && (
                <p id="edit-debtor-error" role="alert" className="field-error">
                  {t(editErrors.debtor.key, editErrors.debtor.params)}
                </p>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: '12px' }}>
              <div>
                <label htmlFor="edit-amount" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {t('modal.amountInr')} <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <input
                  id="edit-amount"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="1"
                  aria-invalid={Boolean(editErrors.amount)}
                  aria-describedby={editErrors.amount ? 'edit-amount-error' : undefined}
                  value={form.amount}
                  onChange={(e) => handleEditChange('amount', e.target.value)}
                  onBlur={(e) => handleEditBlur('amount', e.target.value)}
                  className="saas-input tabular-nums"
                />
                {editErrors.amount && (
                  <p id="edit-amount-error" role="alert" className="field-error">
                    {t(editErrors.amount.key, editErrors.amount.params)}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="edit-due" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {t('modal.dueDate')} <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <input
                  id="edit-due"
                  type="date"
                  aria-invalid={Boolean(editErrors.dueDate)}
                  aria-describedby={editErrors.dueDate ? 'edit-due-error' : undefined}
                  value={form.dueDate}
                  onChange={(e) => handleEditChange('dueDate', e.target.value)}
                  onBlur={(e) => handleEditBlur('dueDate', e.target.value)}
                  className="saas-input"
                />
                {editErrors.dueDate && (
                  <p id="edit-due-error" role="alert" className="field-error">
                    {t(editErrors.dueDate.key, editErrors.dueDate.params)}
                  </p>
                )}
                {!editErrors.dueDate && form.dueDate && isPastDueDate(form.dueDate) && (
                  <p className="field-hint">{t('validation.dueDatePastHint')}</p>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: '12px' }}>
              <div>
                <label htmlFor="edit-phone" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {t('modal.phone')}
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={MOBILE_DIGIT_LENGTH}
                  pattern="[0-9]{10}"
                  placeholder="9876543210"
                  aria-invalid={Boolean(editErrors.phone)}
                  aria-describedby={editErrors.phone ? 'edit-phone-error' : undefined}
                  value={form.phone}
                  onChange={(e) => handleEditChange('phone', sanitizeMobileInput(e.target.value))}
                  onBlur={(e) => handleEditBlur('phone', e.target.value)}
                  className="saas-input tabular-nums"
                />
                {editErrors.phone && (
                  <p id="edit-phone-error" role="alert" className="field-error">
                    {t(editErrors.phone.key, editErrors.phone.params)}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="edit-email" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {t('modal.email')}
                </label>
                <input
                  id="edit-email"
                  type="email"
                  aria-invalid={Boolean(editErrors.email)}
                  aria-describedby={editErrors.email ? 'edit-email-error' : undefined}
                  value={form.email}
                  onChange={(e) => handleEditChange('email', e.target.value)}
                  onBlur={(e) => handleEditBlur('email', e.target.value)}
                  className="saas-input"
                />
                {editErrors.email && (
                  <p id="edit-email-error" role="alert" className="field-error">
                    {t(editErrors.email.key, editErrors.email.params)}
                  </p>
                )}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
                <label htmlFor="edit-notes" style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  {t('modal.notes')}
                </label>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '0.72rem',
                    color: form.notes.length > MAX_NOTES_LENGTH ? 'var(--danger)' : 'var(--text-muted)',
                  }}
                >
                  {form.notes.length}/{MAX_NOTES_LENGTH}
                </span>
              </div>
              <textarea
                id="edit-notes"
                rows={3}
                maxLength={MAX_NOTES_LENGTH + 20}
                aria-invalid={Boolean(editErrors.notes)}
                aria-describedby={editErrors.notes ? 'edit-notes-error' : undefined}
                value={form.notes}
                onChange={(e) => handleEditChange('notes', e.target.value)}
                onBlur={(e) => handleEditBlur('notes', e.target.value)}
                className="saas-input"
                style={{ minHeight: '84px', resize: 'vertical' }}
              />
              {editErrors.notes && (
                <p id="edit-notes-error" role="alert" className="field-error">
                  {t(editErrors.notes.key, editErrors.notes.params)}
                </p>
              )}
            </div>

            {/* Proof Documents Manager in Edit Mode */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  {t('detail.proofs')} ({editProofs.length}/{MAX_PROOF_COUNT})
                </span>
              </div>
              <input
                ref={editFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={handleEditFileChange}
                className="visually-hidden"
                id="edit-loan-proof-files"
              />
              {editProofs.length > 0 && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  {editProofs.map((item, idx) => (
                    <div
                      key={item.id}
                      className="saas-inset"
                      style={{
                        padding: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <img
                        src={item.url}
                        alt=""
                        style={{ width: '48px', height: '38px', objectFit: 'cover', borderRadius: '6px' }}
                      />
                      <button
                        type="button"
                        onClick={() => openLightbox([item.url], `${form.debtor || 'Loan'} Proof ${idx + 1}`)}
                        aria-label={t('modal.proofPreviewBtn')}
                        className="saas-btn saas-btn-ghost"
                        style={{ minHeight: '30px', padding: '4px 6px' }}
                      >
                        <FiEye size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditProofs((prev) => prev.filter((p) => p.id !== item.id));
                          setEditProofError(null);
                        }}
                        aria-label="Remove proof image"
                        className="saas-btn saas-btn-danger"
                        style={{ minHeight: '30px', padding: '4px 6px' }}
                      >
                        <FiTrash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {editProofs.length < MAX_PROOF_COUNT && (
                <button
                  type="button"
                  onClick={() => editFileInputRef.current?.click()}
                  disabled={isCompressing}
                  className="saas-btn saas-btn-secondary"
                  style={{ minHeight: '36px', width: '100%', borderStyle: 'dashed' }}
                >
                  {isCompressing ? <FiLoader size={14} className="animate-spin" /> : <FiUploadCloud size={15} />}
                  <span>{isCompressing ? t('modal.proofDropCompressing') : t('detail.addMoreProofs')}</span>
                </button>
              )}
              {editProofError && (
                <p role="alert" className="field-error">
                  {t(editProofError.key, editProofError.params)}
                </p>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
              <button type="button" onClick={() => setIsEditing(false)} disabled={isSaving} className="saas-btn saas-btn-secondary">
                {t('modal.cancel')}
              </button>
              <button type="submit" disabled={isSaving || isCompressing} className="saas-btn saas-btn-primary">
                <FiSave size={15} />
                {isSaving ? t('modal.saving') : t('action.saveChanges')}
              </button>
            </div>
          </form>
        ) : (
          <div style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Key Numbers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: '10px' }}>
              <div className="saas-inset" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{t('table.col.amount')}</div>
                <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 700, fontFamily: 'var(--font-display)', color: isRepaid ? 'var(--success)' : 'var(--text-primary)' }}>
                  ₹{Number(selectedLoan.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>

              <div className="saas-inset" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{t('table.col.dueDate')}</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <FiCalendar size={14} style={{ color: 'var(--primary)' }} />
                  {selectedLoan.dueDate ? dayjs(selectedLoan.dueDate).format('DD MMM YYYY') : 'Not set'}
                </div>
              </div>

              <div className="saas-inset" style={{ padding: '12px 14px' }}>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{t('detail.remindersSent')}</div>
                <div className="tabular-nums" style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '2px' }}>
                  {remindersSent}
                </div>
              </div>
            </div>

            {/* Metadata */}
            <div className="saas-inset" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>{t('modal.phone')}</span>
                <span style={{ fontWeight: 500 }}>{selectedLoan.phone || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>{t('modal.email')}</span>
                <span style={{ fontWeight: 500 }}>{selectedLoan.email || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>{t('detail.created')}</span>
                <span>{selectedLoan.createdAt ? dayjs(selectedLoan.createdAt).format('DD MMM YYYY') : '—'}</span>
              </div>
              {settledAt && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{t('history.settled')}</span>
                  <span style={{ color: 'var(--success)', fontWeight: 600 }}>{dayjs(settledAt).format('DD MMM YYYY')}</span>
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="saas-inset" style={{ padding: '12px 14px' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>{t('modal.notes')}</div>
              <div style={{ fontSize: '0.85rem', color: selectedLoan.notes ? 'var(--text-primary)' : 'var(--text-muted)', lineHeight: 1.5 }}>
                {selectedLoan.notes || t('detail.noNotes')}
              </div>
            </div>

            {/* Recorded Payments */}
            {Array.isArray(selectedLoan.payments) && selectedLoan.payments.length > 0 && (
              <div className="saas-inset" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  {t('receive.paymentsHistory')} ({selectedLoan.payments.length})
                </div>
                {selectedLoan.payments.map((p) => (
                  <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', gap: '8px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {dayjs(p.date).format('DD MMM YYYY')}{p.note ? ` · ${p.note}` : ''}
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--success)', fontWeight: 600 }}>
                      +₹{Number(p.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Proof Thumbnails */}
            {selectedLoan.imageUrls && selectedLoan.imageUrls.length > 0 && (
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <FiImage size={14} />
                  {t('detail.proofs')} ({selectedLoan.imageUrls.length})
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selectedLoan.imageUrls.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => openLightbox(selectedLoan.imageUrls, `${selectedLoan.debtor}'s Proof Documents`)}
                      style={{
                        padding: 0,
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        background: 'transparent',
                      }}
                    >
                      <img src={url} alt="" style={{ width: '76px', height: '58px', objectFit: 'cover', display: 'block' }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                paddingTop: '12px',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    closeLoanDetail();
                    startAICall(selectedLoan);
                  }}
                  className="saas-btn saas-btn-secondary"
                  style={{ minHeight: '36px' }}
                >
                  <FiPhoneCall size={14} />
                  {t('table.btn.callSim')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeLoanDetail();
                    startEmail(selectedLoan);
                  }}
                  className="saas-btn saas-btn-secondary"
                  style={{ minHeight: '36px' }}
                >
                  <FiMail size={14} />
                  {t('table.btn.email')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeLoanDetail();
                    startWhatsApp(selectedLoan);
                  }}
                  className="saas-btn saas-btn-secondary"
                  style={{ minHeight: '36px' }}
                >
                  <FiMessageCircle size={14} />
                  {t('table.btn.whatsapp')}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {isRepaid ? (
                  <button
                    type="button"
                    onClick={() => {
                      reopenLoan(selectedLoan.id);
                      toast.success(t('action.reopened'));
                    }}
                    className="saas-btn saas-btn-secondary"
                    style={{ minHeight: '36px' }}
                  >
                    <FiRotateCcw size={14} />
                    {t('action.reopen')}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        closeLoanDetail();
                        openReceiveModal(selectedLoan);
                      }}
                      className="saas-btn saas-btn-secondary"
                      style={{ minHeight: '36px', color: 'var(--success)', borderColor: 'var(--success-border)' }}
                    >
                      <FiArrowDownLeft size={14} />
                      {t('receive.btn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        markAsRepaid(selectedLoan.id);
                        toast.success(`Marked ${selectedLoan.debtor} as repaid`);
                      }}
                      className="saas-btn saas-btn-primary"
                      style={{ minHeight: '36px' }}
                    >
                      <FiCheckCircle size={14} />
                      {t('table.btn.repaid')}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  aria-label={t('table.deleteConfirm')}
                  className="saas-btn saas-btn-danger"
                  style={{ minHeight: '36px', padding: '6px 10px' }}
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        )}
      </NativeDialog>

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        title={t('table.deleteTitle')}
        message={`This will permanently remove ${selectedLoan.debtor}'s record from your ledger.`}
        confirmLabel={t('table.deleteConfirm')}
        cancelLabel={t('table.deleteKeep')}
        variant="danger"
        onConfirm={() => {
          deleteLoan(selectedLoan.id);
          setConfirmDeleteOpen(false);
          toast('Loan record deleted');
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}

