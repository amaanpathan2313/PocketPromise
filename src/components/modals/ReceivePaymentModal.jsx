import { useState, useEffect } from 'react';
import { FiX, FiArrowDownLeft, FiRotateCcw } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  MAX_PAYMENT_NOTE_LENGTH,
  validateAmount,
  validateNotes,
  validatePaymentForm,
} from '../../lib/loanValidation';
import NativeDialog from '../ui/NativeDialog';

export default function ReceivePaymentModal() {
  const {
    allLoans,
    isReceiveModalOpen,
    receivingLoan,
    closeReceiveModal,
    recordPayment,
    reopenLoan,
  } = usePocketPromise();
  const { t } = useLanguage();

  const activeLoans = (allLoans || []).filter(
    (l) => l.status !== 'Repaid' && l.statusType !== 'repaid'
  );

  const [selectedId, setSelectedId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const isTargetAlreadyRepaid =
    receivingLoan && (receivingLoan.status === 'Repaid' || receivingLoan.statusType === 'repaid');

  useEffect(() => {
    if (!isReceiveModalOpen) return;
    const target = receivingLoan || activeLoans[0] || null;
    if (target) {
      setSelectedId(target.id);
      const remaining = Math.max(0, Number(target.amount || 0) - Number(target.paidAmount || 0));
      setAmount(remaining > 0 ? String(remaining) : '');
    } else {
      setSelectedId('');
      setAmount('');
    }
    setNote('');
    setErrors({});
  }, [isReceiveModalOpen, receivingLoan]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentLoan = activeLoans.find((l) => l.id === selectedId) || null;
  const remainingBalance = currentLoan
    ? Math.max(0, Number(currentLoan.amount || 0) - Number(currentLoan.paidAmount || 0))
    : 0;

  const handleSelectChange = (newId) => {
    setSelectedId(newId);
    const next = activeLoans.find((l) => l.id === newId);
    if (next) {
      const rem = Math.max(0, Number(next.amount || 0) - Number(next.paidAmount || 0));
      setAmount(rem > 0 ? String(rem) : '');
      setErrors({});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentLoan) return;

    const validation = validatePaymentForm({ amount, note });
    if (!validation.isValid) {
      setErrors(validation.errors);
      toast.error(t('validation.fixErrors'));
      return;
    }

    const num = Number(amount);

    setIsSaving(true);
    try {
      const res = await recordPayment(currentLoan.id, num, note);
      if (res.settled) {
        toast.success(t('receive.successFull', { name: currentLoan.debtor }));
      } else {
        toast.success(
          t('receive.successPartial', {
            amount: num.toLocaleString('en-IN'),
            name: currentLoan.debtor,
          })
        );
      }
      closeReceiveModal();
    } catch (err) {
      console.error(err);
      toast.error('Failed to record payment.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <NativeDialog
      isOpen={isReceiveModalOpen}
      onClose={() => !isSaving && closeReceiveModal()}
      labelledBy="receive-money-title"
      preventBackdropClose={isSaving}
      maxWidth="460px"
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
            id="receive-money-title"
            style={{
              fontSize: '1.08rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            {t('receive.title')}
          </h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {t('receive.desc')}
          </p>
        </div>

        <button
          type="button"
          onClick={closeReceiveModal}
          disabled={isSaving}
          aria-label="Close received money dialog"
          className="saas-btn saas-btn-ghost"
          style={{ minHeight: '34px', padding: '6px' }}
        >
          <FiX size={18} />
        </button>
      </div>

      {isTargetAlreadyRepaid ? (
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="saas-inset" style={{ padding: '14px 16px' }}>
            <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '4px' }}>
              {receivingLoan.debtor} · ₹{Number(receivingLoan.amount || 0).toLocaleString('en-IN')}
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
              {t('receive.alreadyRepaid')}
            </p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" onClick={closeReceiveModal} className="saas-btn saas-btn-secondary">
              {t('modal.cancel')}
            </button>
            <button
              type="button"
              onClick={async () => {
                await reopenLoan(receivingLoan.id);
                setSelectedId(receivingLoan.id);
                setAmount(String(Number(receivingLoan.amount || 0)));
                toast.success(t('action.reopened'));
              }}
              className="saas-btn saas-btn-primary"
            >
              <FiRotateCcw size={14} />
              {t('action.reopen')}
            </button>
          </div>
        </div>
      ) : activeLoans.length === 0 ? (
        <div style={{ padding: '28px 24px', textAlign: 'center' }}>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            {t('receive.noActiveLoans')}
          </p>
          <button type="button" onClick={closeReceiveModal} className="saas-btn saas-btn-secondary">
            {t('modal.cancel')}
          </button>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              htmlFor="receive-loan-select"
              style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}
            >
              {t('receive.selectLoan')}
            </label>
            <select
              id="receive-loan-select"
              value={selectedId}
              onChange={(e) => handleSelectChange(e.target.value)}
              className="saas-input"
            >
              {activeLoans.map((l) => {
                const rem = Math.max(0, Number(l.amount || 0) - Number(l.paidAmount || 0));
                return (
                  <option key={l.id} value={l.id}>
                    {l.debtor} — ₹{rem.toLocaleString('en-IN')} due
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <label
                htmlFor="receive-amount-input"
                style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
              >
                {t('receive.amount')} <span style={{ color: 'var(--danger)' }}>*</span>
              </label>

              {currentLoan && (
                <button
                  type="button"
                  onClick={() => {
                    setAmount(String(remainingBalance));
                    setErrors((prev) => ({ ...prev, amount: undefined }));
                  }}
                  className="saas-btn saas-btn-ghost"
                  style={{ minHeight: '24px', padding: '2px 8px', fontSize: '0.75rem', color: 'var(--primary)' }}
                >
                  {t('receive.fullBtn')} (₹{remainingBalance.toLocaleString('en-IN')})
                </button>
              )}
            </div>

            <input
              id="receive-amount-input"
              type="number"
              inputMode="decimal"
              min="1"
              max={remainingBalance > 0 ? remainingBalance : undefined}
              step="any"
              autoFocus
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'receive-amount-error' : undefined}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (errors.amount) {
                  setErrors((prev) => ({ ...prev, amount: validateAmount(e.target.value) }));
                }
              }}
              className="saas-input tabular-nums"
            />
            {errors.amount && (
              <p id="receive-amount-error" role="alert" className="field-error">
                {t(errors.amount.key, errors.amount.params)}
              </p>
            )}
            {currentLoan && (
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                {t('receive.remaining', { amount: `₹${remainingBalance.toLocaleString('en-IN')}` })}
              </div>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label
                htmlFor="receive-note-input"
                style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
              >
                {t('receive.note')}
              </label>
              <span className="tabular-nums" style={{ fontSize: '0.72rem', color: note.length > MAX_PAYMENT_NOTE_LENGTH ? 'var(--danger)' : 'var(--text-muted)' }}>
                {note.length}/{MAX_PAYMENT_NOTE_LENGTH}
              </span>
            </div>
            <input
              id="receive-note-input"
              type="text"
              maxLength={MAX_PAYMENT_NOTE_LENGTH + 10}
              aria-invalid={Boolean(errors.note)}
              aria-describedby={errors.note ? 'receive-note-error' : undefined}
              placeholder={t('receive.notePlaceholder')}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (errors.note) {
                  setErrors((prev) => ({ ...prev, note: validateNotes(e.target.value, MAX_PAYMENT_NOTE_LENGTH) }));
                }
              }}
              className="saas-input"
            />
            {errors.note && (
              <p id="receive-note-error" role="alert" className="field-error">
                {t(errors.note.key, errors.note.params)}
              </p>
            )}
          </div>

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
              onClick={closeReceiveModal}
              disabled={isSaving}
              className="saas-btn saas-btn-secondary"
            >
              {t('modal.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="saas-btn saas-btn-primary"
              style={{ backgroundColor: 'var(--success)', color: '#ffffff' }}
            >
              <FiArrowDownLeft size={16} />
              {isSaving ? t('modal.saving') : t('receive.submit')}
            </button>
          </div>
        </form>
      )}
    </NativeDialog>
  );
}
