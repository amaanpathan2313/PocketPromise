import { useState, useEffect } from 'react';
import {
  FiX,
  FiEdit2,
  FiMail,
  FiPhoneCall,
  FiCheckCircle,
  FiRotateCcw,
  FiTrash2,
  FiImage,
  FiCalendar,
  FiSave,
  FiArrowDownLeft,
} from 'react-icons/fi';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import NativeDialog from '../ui/NativeDialog';
import ConfirmDialog from '../ui/ConfirmDialog';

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
    startAICall,
    openLightbox,
  } = usePocketPromise();
  const { t } = useLanguage();

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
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
      return;
    }
    setIsEditing(false);
    setForm({
      debtor: selectedLoan.debtor || selectedLoan.borrowerName || '',
      amount: String(selectedLoan.amount ?? ''),
      dueDate: selectedLoan.dueDate || selectedLoan.promiseDate || '',
      phone: selectedLoan.phone || selectedLoan.borrowerPhone || '',
      email: selectedLoan.email || selectedLoan.borrowerEmail || '',
      notes: selectedLoan.notes || '',
    });
  }, [selectedLoan]);

  if (!selectedLoan) return null;

  const isRepaid = selectedLoan.status === 'Repaid' || selectedLoan.statusType === 'repaid';
  const settledAt = selectedLoan.repaidAt || selectedLoan.paidAt;
  const remindersSent = selectedLoan.remindersCount ?? selectedLoan.reminderCount ?? 0;

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!form.debtor.trim() || !form.amount || !form.dueDate) {
      toast.error('Debtor, Amount, and Due Date are required.');
      return;
    }
    await updateLoan(selectedLoan.id, {
      debtor: form.debtor.trim(),
      amount: Number(form.amount),
      dueDate: form.dueDate,
      phone: form.phone.trim(),
      email: form.email.trim(),
      notes: form.notes.trim(),
    });
    toast.success(t('action.updated'));
    setIsEditing(false);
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
          <form onSubmit={handleSaveEdit} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label htmlFor="edit-debtor" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                {t('modal.debtorName')}
              </label>
              <input
                id="edit-debtor"
                type="text"
                required
                value={form.debtor}
                onChange={(e) => setForm((p) => ({ ...p, debtor: e.target.value }))}
                className="saas-input"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div>
                <label htmlFor="edit-amount" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {t('modal.amountInr')}
                </label>
                <input
                  id="edit-amount"
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={form.amount}
                  onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  className="saas-input tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="edit-due" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {t('modal.dueDate')}
                </label>
                <input
                  id="edit-due"
                  type="date"
                  required
                  value={form.dueDate}
                  onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                  className="saas-input"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div>
                <label htmlFor="edit-phone" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {t('modal.phone')}
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="saas-input"
                />
              </div>

              <div>
                <label htmlFor="edit-email" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {t('modal.email')}
                </label>
                <input
                  id="edit-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="saas-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="edit-notes" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                {t('modal.notes')}
              </label>
              <textarea
                id="edit-notes"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                className="saas-input"
                style={{ minHeight: '84px', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-subtle)' }}>
              <button type="button" onClick={() => setIsEditing(false)} className="saas-btn saas-btn-secondary">
                {t('modal.cancel')}
              </button>
              <button type="submit" className="saas-btn saas-btn-primary">
                <FiSave size={15} />
                {t('action.saveChanges')}
              </button>
            </div>
          </form>
        ) : (
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Key Numbers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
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

