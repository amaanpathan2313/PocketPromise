import { useState, useMemo } from 'react';
import {
  FiPhoneCall,
  FiMail,
  FiMessageCircle,
  FiCheckCircle,
  FiTrash2,
  FiUsers,
  FiImage,
  FiPlus,
  FiDownload,
  FiArrowUp,
  FiArrowDown,
  FiArrowDownLeft,
  FiFileText,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';
import { exportLoansToCsv, exportLoansToPdf } from '../../lib/exportCsv';
import ConfirmDialog from '../ui/ConfirmDialog';

const FILTER_OPTIONS = [
  { id: 'all', labelKey: 'table.filter.all' },
  { id: 'active', labelKey: 'table.filter.active' },
  { id: 'overdue', labelKey: 'table.filter.overdue' },
  { id: 'repaid', labelKey: 'table.filter.repaid' },
];

export default function DebtsTable() {
  const {
    loans,
    allLoans,
    isLoading,
    statusFilter,
    setStatusFilter,
    overdueBucketFilter,
    setOverdueBucketFilter,
    searchQuery,
    setSearchQuery,
    openLoanDetail,
    openReceiveModal,
    startAICall,
    startEmail,
    startWhatsApp,
    markAsRepaid,
    deleteLoan,
    setIsAddModalOpen,
    openLightbox,
  } = usePocketPromise();
  const { t } = useLanguage();

  const [loanToDelete, setLoanToDelete] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: 'createdAt', dir: 'desc' });

  const formatINR = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const sortedLoans = useMemo(() => {
    const list = [...loans];
    const { key, dir } = sortConfig;
    const mult = dir === 'asc' ? 1 : -1;

    list.sort((a, b) => {
      if (key === 'amount') return (Number(a.amount || 0) - Number(b.amount || 0)) * mult;
      if (key === 'debtor') {
        const na = (a.debtor || a.borrowerName || '').toLowerCase();
        const nb = (b.debtor || b.borrowerName || '').toLowerCase();
        return na.localeCompare(nb) * mult;
      }
      if (key === 'dueDate') {
        return (new Date(a.dueDate || 0) - new Date(b.dueDate || 0)) * mult;
      }
      if (key === 'status') {
        return (a.status || '').localeCompare(b.status || '') * mult;
      }
      return (new Date(a.createdAt || 0) - new Date(b.createdAt || 0)) * mult;
    });
    return list;
  }, [loans, sortConfig]);

  const toggleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'amount' ? 'desc' : 'asc' }
    );
  };

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) return null;
    return sortConfig.dir === 'asc' ? <FiArrowUp size={12} /> : <FiArrowDown size={12} />;
  };

  const getStatusBadge = (loan) => {
    const { status, statusType, dueDate } = loan;
    const isRepaid = status === 'Repaid' || statusType === 'repaid';
    const isOverdue = !isRepaid && dueDate && new Date(dueDate) < new Date();

    if (isRepaid) {
      return (
        <span
          style={{
            backgroundColor: 'var(--success-tint)',
            color: 'var(--success)',
            border: '1px solid var(--success-border)',
            borderRadius: '9999px',
            padding: '3px 10px',
            fontSize: '0.75rem',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          {t('charts.repaid')}
        </span>
      );
    }

    if (isOverdue) {
      return (
        <span
          style={{
            backgroundColor: 'var(--danger-tint)',
            color: 'var(--danger)',
            border: '1px solid var(--danger-border)',
            borderRadius: '9999px',
            padding: '3px 10px',
            fontSize: '0.75rem',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          {t('charts.overdue')} · {status || 'Pending'}
        </span>
      );
    }

    return (
      <span
        style={{
          backgroundColor: 'var(--warning-tint)',
          color: 'var(--warning)',
          border: '1px solid var(--warning-border)',
          borderRadius: '9999px',
          padding: '3px 10px',
          fontSize: '0.75rem',
          fontWeight: 600,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
        }}
      >
        {status || 'AI Call Scheduled'}
      </span>
    );
  };

  const handleMarkRepaid = (loan) => {
    markAsRepaid(loan.id);
    toast.success(`Marked ${loan.debtor}'s loan as repaid`);
  };

  const confirmDelete = () => {
    if (!loanToDelete) return;
    deleteLoan(loanToDelete.id);
    toast('Loan record deleted');
    setLoanToDelete(null);
  };

  const handleExport = () => {
    if (exportLoansToCsv(sortedLoans, 'pocketpromise-loans.csv')) {
      toast.success(t('action.exported', { count: sortedLoans.length }));
    }
  };

  const handleExportPdf = () => {
    if (exportLoansToPdf(sortedLoans, t('table.title'))) {
      toast.success(t('action.pdfReady', { count: sortedLoans.length }));
    }
  };

  const hasFilters = statusFilter !== 'all' || Boolean(overdueBucketFilter) || Boolean(searchQuery.trim());

  return (
    <section id="debts-ledger" className="saas-card" style={{ padding: 'clamp(14px, 3vw, 22px)' }}>
      {/* Table Header & Filter Pills */}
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
            id="debts-table-title"
            style={{
              fontSize: '1rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            {t('table.title')}
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {t('table.shownCount', { shown: sortedLoans.length, total: allLoans.length })}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {overdueBucketFilter && (
            <button
              type="button"
              onClick={() => setOverdueBucketFilter(null)}
              className="saas-btn"
              style={{
                minHeight: '32px',
                padding: '4px 10px',
                fontSize: '0.78rem',
                backgroundColor: 'var(--warning-tint)',
                color: 'var(--warning)',
                borderColor: 'var(--warning-border)',
              }}
            >
              {overdueBucketFilter} · ×
            </button>
          )}

          <div role="group" aria-label="Filter loans by status" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.id)}
                  className="saas-btn"
                  style={{
                    minHeight: '32px',
                    padding: '4px 12px',
                    fontSize: '0.8rem',
                    backgroundColor: active ? 'var(--primary-tint)' : 'var(--bg-inset)',
                    color: active ? 'var(--primary)' : 'var(--text-secondary)',
                    borderColor: active ? 'var(--primary-border)' : 'var(--border-subtle)',
                  }}
                >
                  {t(opt.labelKey)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openReceiveModal(null)}
            className="saas-btn saas-btn-secondary"
            style={{
              minHeight: '32px',
              padding: '4px 10px',
              fontSize: '0.78rem',
              color: 'var(--success)',
              borderColor: 'var(--success-border)',
            }}
          >
            <FiArrowDownLeft size={13} />
            <span>{t('receive.btn')}</span>
          </button>

          {sortedLoans.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExport}
                className="saas-btn saas-btn-secondary"
                style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.78rem' }}
              >
                <FiDownload size={13} />
                <span>{t('action.exportCsv')}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                className="saas-btn saas-btn-secondary"
                style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.78rem' }}
              >
                <FiFileText size={13} />
                <span>{t('action.exportPdf')}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && allLoans.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px 0' }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="saas-inset" style={{ height: '54px', opacity: 0.6 }} />
          ))}
        </div>
      ) : sortedLoans.length === 0 ? (
        <div style={{ padding: '44px 20px', textAlign: 'center' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: 'var(--primary-tint)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '12px',
            }}
          >
            <FiUsers size={20} />
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
            {hasFilters ? t('table.emptyFilteredTitle') : t('table.emptyTitle')}
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', maxWidth: '340px', marginInline: 'auto', marginBottom: '16px' }}>
            {hasFilters ? t('table.emptyFilteredDesc') : t('table.emptyDesc')}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setOverdueBucketFilter(null);
                setSearchQuery('');
              }}
              className="saas-btn saas-btn-secondary"
            >
              {t('table.clearFilters')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="saas-btn saas-btn-primary"
            >
              <FiPlus size={16} />
              {t('table.addFirstLoan')}
            </button>
          )}
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-labelledby="debts-table-title" className="table-scroll-region">
          <table className="debts-table">
            <thead>
              <tr>
                <th aria-sort={sortConfig.key === 'debtor' ? (sortConfig.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button
                    type="button"
                    onClick={() => toggleSort('debtor')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      color: sortConfig.key === 'debtor' ? 'var(--text-primary)' : 'inherit',
                    }}
                  >
                    {t('table.col.debtor')}
                    {renderSortIcon('debtor')}
                  </button>
                </th>
                <th
                  style={{ textAlign: 'right' }}
                  aria-sort={sortConfig.key === 'amount' ? (sortConfig.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort('amount')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      color: sortConfig.key === 'amount' ? 'var(--text-primary)' : 'inherit',
                    }}
                  >
                    {t('table.col.amount')}
                    {renderSortIcon('amount')}
                  </button>
                </th>
                <th aria-sort={sortConfig.key === 'dueDate' ? (sortConfig.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button
                    type="button"
                    onClick={() => toggleSort('dueDate')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      color: sortConfig.key === 'dueDate' ? 'var(--text-primary)' : 'inherit',
                    }}
                  >
                    {t('table.col.dueDate')}
                    {renderSortIcon('dueDate')}
                  </button>
                </th>
                <th aria-sort={sortConfig.key === 'status' ? (sortConfig.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      color: sortConfig.key === 'status' ? 'var(--text-primary)' : 'inherit',
                    }}
                  >
                    {t('table.col.status')}
                    {renderSortIcon('status')}
                  </button>
                </th>
                <th style={{ textAlign: 'right' }}>{t('table.col.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {sortedLoans.map((loan) => {
                const isRepaid = loan.status === 'Repaid' || loan.statusType === 'repaid';
                return (
                  <tr key={loan.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => openLoanDetail(loan)}
                          title={t('detail.clickToInspect')}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            background: 'transparent',
                            border: 'none',
                            padding: 0,
                            cursor: 'pointer',
                            textAlign: 'left',
                            minWidth: 0,
                          }}
                        >
                          <img
                            src={loan.avatar}
                            alt={loan.debtor}
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              backgroundColor: 'var(--bg-elevated)',
                              border: '1px solid var(--border-subtle)',
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {loan.debtor}
                            </div>
                            {(loan.phone || loan.email) && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                {loan.phone || loan.email}
                              </div>
                            )}
                          </div>
                        </button>

                        {loan.imageUrls && loan.imageUrls.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openLightbox(loan.imageUrls, `${loan.debtor}'s Proof Documents`)}
                            title={t('table.btn.proof', { count: loan.imageUrls.length })}
                            aria-label={`${loan.debtor} — ${t('table.btn.proof', { count: loan.imageUrls.length })}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 8px',
                              borderRadius: '9999px',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              backgroundColor: 'var(--primary-tint)',
                              color: 'var(--primary)',
                              border: '1px solid var(--primary-border)',
                              cursor: 'pointer',
                            }}
                          >
                            <FiImage size={12} />
                            <span>{loan.imageUrls.length}</span>
                          </button>
                        )}
                      </div>
                    </td>

                    <td
                      data-label={t('table.col.amount')}
                      className="tabular-nums"
                      style={{ textAlign: 'right', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}
                    >
                      <div>{formatINR(loan.amount)}</div>
                      {!isRepaid && Number(loan.paidAmount || 0) > 0 && (
                        <div style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--success)' }}>
                          {t('receive.partialBadge', { paid: Number(loan.paidAmount).toLocaleString('en-IN') })}
                        </div>
                      )}
                    </td>

                    <td data-label={t('table.col.dueDate')} style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {loan.dueDateDisplay || loan.dueDate}
                    </td>

                    <td data-label={t('table.col.status')}>{getStatusBadge(loan)}</td>

                    <td data-label={t('table.col.actions')} style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px', flexWrap: 'wrap' }}>
                        {loan.imageUrls && loan.imageUrls.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openLightbox(loan.imageUrls, `${loan.debtor}'s Proof Documents`)}
                            title={`View ${loan.imageUrls.length} Proof Image(s)`}
                            className="saas-btn saas-btn-secondary"
                            style={{ minHeight: '32px', padding: '5px 10px', fontSize: '0.78rem' }}
                          >
                            <FiImage size={13} />
                            <span>{t('table.btn.proof', { count: loan.imageUrls.length })}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => startAICall(loan)}
                          title="Simulate AI Voice Call"
                          className="saas-btn saas-btn-secondary"
                          style={{ minHeight: '32px', padding: '5px 10px', fontSize: '0.78rem' }}
                        >
                          <FiPhoneCall size={13} />
                          <span>{t('table.btn.callSim')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startEmail(loan)}
                          title="Send Email Reminder"
                          className="saas-btn saas-btn-secondary"
                          style={{ minHeight: '32px', padding: '5px 10px', fontSize: '0.78rem' }}
                        >
                          <FiMail size={13} />
                          <span>{t('table.btn.email')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startWhatsApp(loan)}
                          title={t('whatsapp.modalTitle')}
                          className="saas-btn saas-btn-secondary"
                          style={{ minHeight: '32px', padding: '5px 10px', fontSize: '0.78rem' }}
                        >
                          <FiMessageCircle size={13} />
                          <span>{t('table.btn.whatsapp')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openReceiveModal(loan)}
                          title={t('receive.title')}
                          className="saas-btn saas-btn-secondary"
                          style={{
                            minHeight: '32px',
                            padding: '5px 10px',
                            fontSize: '0.78rem',
                            color: 'var(--success)',
                            borderColor: 'var(--success-border)',
                          }}
                        >
                          <FiArrowDownLeft size={13} />
                          <span>{t('receive.rowBtn')}</span>
                        </button>

                        {!isRepaid && (
                          <button
                            type="button"
                            onClick={() => handleMarkRepaid(loan)}
                            title="Mark Debt as Repaid"
                            className="saas-btn saas-btn-secondary"
                            style={{
                              minHeight: '32px',
                              padding: '5px 10px',
                              fontSize: '0.78rem',
                              color: 'var(--success)',
                              borderColor: 'var(--success-border)',
                            }}
                          >
                            <FiCheckCircle size={13} />
                            <span>{t('table.btn.repaid')}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setLoanToDelete(loan)}
                          title="Delete Loan"
                          aria-label={`Delete loan for ${loan.debtor}`}
                          className="saas-btn saas-btn-danger"
                          style={{ minHeight: '32px', padding: '5px 8px' }}
                        >
                          <FiTrash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(loanToDelete)}
        title={t('table.deleteTitle')}
        message={
          loanToDelete
            ? `This will permanently remove ${loanToDelete.debtor}'s record (${formatINR(loanToDelete.amount)}) from your ledger.`
            : ''
        }
        confirmLabel={t('table.deleteConfirm')}
        cancelLabel={t('table.deleteKeep')}
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setLoanToDelete(null)}
      />
    </section>
  );
}
