import { useState, useMemo } from 'react';
import dayjs from 'dayjs';
import { FiCheckCircle, FiCalendar, FiClock, FiInbox, FiImage, FiRotateCcw, FiTrash2, FiDownload, FiFileText } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useLoans } from '../hooks/useLoans';
import { usePocketPromise } from '../context/PocketPromiseContext';
import { useLanguage } from '../context/LanguageContext';
import { exportLoansToCsv, exportLoansToPdf } from '../lib/exportCsv';
import ConfirmDialog from '../components/ui/ConfirmDialog';

export default function HistoryPage() {
  const { paidLoans } = useLoans();
  const {
    searchQuery,
    openLightbox,
    setIsAddModalOpen,
    openLoanDetail,
    reopenLoan,
    deleteLoan,
  } = usePocketPromise();
  const { t } = useLanguage();

  const [sortMode, setSortMode] = useState('newest'); // newest | amount
  const [loanToDelete, setLoanToDelete] = useState(null);

  const filteredPaid = useMemo(() => {
    const list = paidLoans.filter((loan) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const name = (loan.borrowerName || loan.debtor || '').toLowerCase();
      return name.includes(q) || String(loan.amount || '').includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'amount') return Number(b.amount || 0) - Number(a.amount || 0);
      return new Date(b.repaidAt || b.paidAt || b.createdAt || 0) - new Date(a.repaidAt || a.paidAt || a.createdAt || 0);
    });
  }, [paidLoans, searchQuery, sortMode]);

  const totalRecovered = filteredPaid.reduce((sum, l) => sum + Number(l.amount || 0), 0);

  const handleExport = () => {
    if (exportLoansToCsv(filteredPaid, 'pocketpromise-history.csv')) {
      toast.success(t('action.exported', { count: filteredPaid.length }));
    }
  };

  const handleExportPdf = () => {
    if (exportLoansToPdf(filteredPaid, t('history.completedTitle'))) {
      toast.success(t('action.pdfReady', { count: filteredPaid.length }));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Interactive Summary Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
          gap: '16px',
        }}
      >
        <button
          type="button"
          onClick={() => setSortMode((prev) => (prev === 'amount' ? 'newest' : 'amount'))}
          className="saas-card-interactive"
          style={{
            padding: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            textAlign: 'left',
            cursor: 'pointer',
            borderColor: sortMode === 'amount' ? 'var(--primary-border)' : undefined,
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              backgroundColor: 'var(--success-tint)',
              color: 'var(--success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FiCheckCircle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('history.totalRecovered')}</div>
            <div
              className="tabular-nums"
              style={{
                fontSize: '1.45rem',
                fontWeight: 700,
                fontFamily: 'var(--font-display)',
                color: 'var(--text-primary)',
              }}
            >
              ₹{totalRecovered.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSortMode('newest')}
          className="saas-card-interactive"
          style={{
            padding: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            textAlign: 'left',
            cursor: 'pointer',
            borderColor: sortMode === 'newest' ? 'var(--primary-border)' : undefined,
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              backgroundColor: 'var(--primary-tint)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FiClock size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t('history.settledCount')}</div>
            <div
              className="tabular-nums"
              style={{
                fontSize: '1.45rem',
                fontWeight: 700,
                fontFamily: 'var(--font-display)',
                color: 'var(--text-primary)',
              }}
            >
              {filteredPaid.length}
            </div>
          </div>
        </button>
      </div>

      {/* Settled Records */}
      <section className="saas-card" style={{ padding: 'clamp(14px, 3vw, 22px)' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '16px',
          }}
        >
          <div>
            <h2
              style={{
                fontSize: '1rem',
                fontWeight: 600,
                fontFamily: 'var(--font-display)',
                color: 'var(--text-primary)',
                margin: 0,
              }}
            >
              {t('history.completedTitle')}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {t('history.completedDesc')}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setSortMode((p) => (p === 'newest' ? 'amount' : 'newest'))}
              className="saas-btn saas-btn-secondary"
              style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.78rem' }}
            >
              {sortMode === 'amount' ? t('history.sortAmount') : t('history.sortNewest')}
            </button>

            {filteredPaid.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExport}
                  className="saas-btn saas-btn-secondary"
                  style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.78rem' }}
                >
                  <FiDownload size={13} />
                  {t('action.exportCsv')}
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="saas-btn saas-btn-secondary"
                  style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.78rem' }}
                >
                  <FiFileText size={13} />
                  {t('action.exportPdf')}
                </button>
              </>
            )}
          </div>
        </div>

        {filteredPaid.length === 0 ? (
          <div style={{ padding: '44px 20px', textAlign: 'center' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-inset)',
                color: 'var(--text-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '12px',
              }}
            >
              <FiInbox size={20} />
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
              {t('history.emptyTitle')}
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              {t('history.emptyDesc')}
            </p>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="saas-btn saas-btn-secondary"
            >
              {t('history.recordNew')}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filteredPaid.map((loan) => {
              const name = loan.debtor || loan.borrowerName || 'Borrower';
              const settledDate = loan.repaidAt || loan.paidAt;
              const promisedDate = loan.dueDate || loan.promiseDate;
              const remindersSent = loan.remindersCount ?? loan.reminderCount ?? 0;

              return (
                <div
                  key={loan.id}
                  className="saas-inset"
                  style={{
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => openLoanDetail(loan)}
                    title={t('detail.clickToInspect')}
                    style={{
                      minWidth: 0,
                      flex: 1,
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {name}
                      </span>
                      <span
                        style={{
                          backgroundColor: 'var(--success-tint)',
                          color: 'var(--success)',
                          border: '1px solid var(--success-border)',
                          borderRadius: '9999px',
                          padding: '2px 9px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                        }}
                      >
                        {t('charts.repaid')}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        flexWrap: 'wrap',
                        marginTop: '6px',
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <FiCalendar size={12} />
                        {t('history.promised')}: {promisedDate ? dayjs(promisedDate).format('DD MMM YYYY') : 'Not set'}
                      </span>
                      {settledDate && (
                        <span>
                          {t('history.settled')}: {dayjs(settledDate).format('DD MMM YYYY')}
                        </span>
                      )}
                      {remindersSent > 0 && (
                        <span>
                          {remindersSent} reminder{remindersSent === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {loan.imageUrls && loan.imageUrls.length > 0 && (
                      <button
                        type="button"
                        onClick={() => openLightbox(loan.imageUrls, `${name}'s Proof Documents`)}
                        className="saas-btn saas-btn-secondary"
                        style={{ minHeight: '32px', padding: '5px 10px', fontSize: '0.78rem' }}
                      >
                        <FiImage size={13} />
                        {t('table.btn.proof', { count: loan.imageUrls.length })}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        reopenLoan(loan.id);
                        toast.success(t('action.reopened'));
                      }}
                      className="saas-btn saas-btn-secondary"
                      style={{ minHeight: '32px', padding: '5px 10px', fontSize: '0.78rem' }}
                    >
                      <FiRotateCcw size={13} />
                      {t('action.reopen')}
                    </button>

                    <button
                      type="button"
                      onClick={() => setLoanToDelete(loan)}
                      aria-label={`Delete ${name}`}
                      className="saas-btn saas-btn-danger"
                      style={{ minHeight: '32px', padding: '5px 8px' }}
                    >
                      <FiTrash2 size={13} />
                    </button>

                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: '1.05rem',
                        fontWeight: 700,
                        fontFamily: 'var(--font-display)',
                        color: 'var(--success)',
                        marginLeft: '4px',
                      }}
                    >
                      ₹{Number(loan.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(loanToDelete)}
        title={t('table.deleteTitle')}
        message={
          loanToDelete
            ? `This will permanently remove ${loanToDelete.debtor || loanToDelete.borrowerName}'s settled record.`
            : ''
        }
        confirmLabel={t('table.deleteConfirm')}
        cancelLabel={t('table.deleteKeep')}
        variant="danger"
        onConfirm={() => {
          deleteLoan(loanToDelete.id);
          setLoanToDelete(null);
          toast('Loan record deleted');
        }}
        onCancel={() => setLoanToDelete(null)}
      />
    </div>
  );
}
