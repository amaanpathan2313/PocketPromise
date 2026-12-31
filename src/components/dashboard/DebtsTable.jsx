import { useState } from 'react';
import {
  FiPhoneCall,
  FiMail,
  FiCheckCircle,
  FiTrash2,
  FiUsers,
  FiImage,
  FiPlus,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import ConfirmDialog from '../ui/ConfirmDialog';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'repaid', label: 'Repaid' },
];

export default function DebtsTable() {
  const {
    loans,
    allLoans,
    isLoading,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    startAICall,
    startEmail,
    markAsRepaid,
    deleteLoan,
    setIsAddModalOpen,
    openLightbox,
  } = usePocketPromise();

  const [loanToDelete, setLoanToDelete] = useState(null);

  const formatINR = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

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
          Repaid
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
          Overdue · {status || 'Pending'}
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

  const hasFilters = statusFilter !== 'all' || Boolean(searchQuery.trim());

  return (
    <section className="saas-card" style={{ padding: '20px 22px' }}>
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
            Loans &amp; Reminder Ledger
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {loans.length} of {allLoans.length} record{allLoans.length === 1 ? '' : 's'} shown
          </p>
        </div>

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
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && allLoans.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px 0' }}>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="saas-inset"
              style={{ height: '54px', opacity: 0.6 }}
            />
          ))}
        </div>
      ) : loans.length === 0 ? (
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
            {hasFilters ? 'No loans match your current filters' : 'No loans recorded yet'}
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', maxWidth: '340px', marginInline: 'auto', marginBottom: '16px' }}>
            {hasFilters
              ? 'Reset the search query or status filter to view all records.'
              : 'Record a borrower promise to track repayment and send automated follow-ups.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="saas-btn saas-btn-secondary"
            >
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="saas-btn saas-btn-primary"
            >
              <FiPlus size={16} />
              Add Your First Loan
            </button>
          )}
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="debts-table-title"
          className="table-scroll-region"
        >
          <table className="debts-table">
            <thead>
              <tr>
                <th>Debtor</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
                <th>Due Date</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => {
                const isRepaid = loan.status === 'Repaid' || loan.statusType === 'repaid';
                return (
                  <tr key={loan.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                      </div>
                    </td>

                    <td
                      data-label="Amount"
                      className="tabular-nums"
                      style={{ textAlign: 'right', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}
                    >
                      {formatINR(loan.amount)}
                    </td>

                    <td data-label="Due Date" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {loan.dueDateDisplay || loan.dueDate}
                    </td>

                    <td data-label="Status">{getStatusBadge(loan)}</td>

                    <td data-label="Actions" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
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
                            <span>Proof ({loan.imageUrls.length})</span>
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
                          <span>Call Sim</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startEmail(loan)}
                          title="Send Email Reminder"
                          className="saas-btn saas-btn-secondary"
                          style={{ minHeight: '32px', padding: '5px 10px', fontSize: '0.78rem' }}
                        >
                          <FiMail size={13} />
                          <span>Email</span>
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
                            <span>Repaid</span>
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
        title="Delete loan record?"
        message={
          loanToDelete
            ? `This will permanently remove ${loanToDelete.debtor}'s record (${formatINR(loanToDelete.amount)}) from your ledger.`
            : ''
        }
        confirmLabel="Delete record"
        cancelLabel="Keep record"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setLoanToDelete(null)}
      />
    </section>
  );
}
