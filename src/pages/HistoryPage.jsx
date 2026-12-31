import dayjs from 'dayjs';
import { FiCheckCircle, FiCalendar, FiClock, FiInbox, FiImage } from 'react-icons/fi';
import { useLoans } from '../hooks/useLoans';
import { usePocketPromise } from '../context/PocketPromiseContext';

export default function HistoryPage() {
  const { paidLoans } = useLoans();
  const { searchQuery, openLightbox, setIsAddModalOpen } = usePocketPromise();

  const filteredPaid = paidLoans.filter((loan) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const name = (loan.borrowerName || loan.debtor || '').toLowerCase();
    return name.includes(q) || String(loan.amount || '').includes(q);
  });

  const totalRecovered = filteredPaid.reduce((sum, l) => sum + Number(l.amount || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Summary Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
        }}
      >
        <div className="saas-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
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
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Recovered</div>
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
        </div>

        <div className="saas-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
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
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Settled Transactions</div>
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
        </div>
      </div>

      {/* Settled Records */}
      <section className="saas-card" style={{ padding: '20px 22px' }}>
        <div style={{ marginBottom: '16px' }}>
          <h2
            style={{
              fontSize: '1rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            Completed Repayments
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            Archive of loans marked as repaid
          </p>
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
              No settled repayments yet
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Loans marked as Repaid from the dashboard appear here automatically.
            </p>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="saas-btn saas-btn-secondary"
            >
              Record a New Loan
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
                  <div style={{ minWidth: 0 }}>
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
                        Repaid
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
                        Promised: {promisedDate ? dayjs(promisedDate).format('DD MMM YYYY') : 'Not set'}
                      </span>
                      {settledDate && (
                        <span>
                          Settled: {dayjs(settledDate).format('DD MMM YYYY')}
                        </span>
                      )}
                      {remindersSent > 0 && (
                        <span>
                          {remindersSent} reminder{remindersSent === 1 ? '' : 's'} logged
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {loan.imageUrls && loan.imageUrls.length > 0 && (
                      <button
                        type="button"
                        onClick={() => openLightbox(loan.imageUrls, `${name}'s Proof Documents`)}
                        className="saas-btn saas-btn-secondary"
                        style={{ minHeight: '32px', padding: '5px 10px', fontSize: '0.78rem' }}
                      >
                        <FiImage size={13} />
                        Proof ({loan.imageUrls.length})
                      </button>
                    )}

                    <span
                      className="tabular-nums"
                      style={{
                        fontSize: '1.05rem',
                        fontWeight: 700,
                        fontFamily: 'var(--font-display)',
                        color: 'var(--success)',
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
    </div>
  );
}
