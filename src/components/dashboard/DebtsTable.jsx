import { 
  FiPhoneCall, 
  FiMail, 
  FiCheckCircle, 
  FiTrash2,
  FiUsers,
  FiImage 
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { usePocketPromise } from '../../context/PocketPromiseContext';

export default function DebtsTable() {
  const { loans, startAICall, startEmail, markAsRepaid, deleteLoan, setIsAddModalOpen, openLightbox } = usePocketPromise();

  const formatINR = (val) => {
    return `₹${Number(val).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const getStatusBadge = (status, statusType) => {
    if (status === 'Repaid' || statusType === 'repaid') {
      return (
        <span
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            color: '#10b981',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '9999px',
            padding: '4px 12px',
            fontSize: '0.76rem',
            fontWeight: 600,
            display: 'inline-block',
          }}
        >
          Repaid
        </span>
      );
    }
    if (status === 'Email Sent' || statusType === 'email_sent') {
      return (
        <span
          style={{
            backgroundColor: 'rgba(249, 115, 22, 0.12)',
            color: '#f97316',
            border: '1px solid rgba(249, 115, 22, 0.3)',
            borderRadius: '9999px',
            padding: '4px 12px',
            fontSize: '0.76rem',
            fontWeight: 600,
            display: 'inline-block',
          }}
        >
          Email Sent
        </span>
      );
    }
    if (status === 'SMS Queued' || statusType === 'sms') {
      return (
        <span
          style={{
            backgroundColor: 'rgba(0, 210, 255, 0.12)',
            color: '#00D2FF',
            border: '1px solid rgba(0, 210, 255, 0.3)',
            borderRadius: '9999px',
            padding: '4px 12px',
            fontSize: '0.76rem',
            fontWeight: 600,
            display: 'inline-block',
          }}
        >
          SMS Queued
        </span>
      );
    }
    // Default or Multi-channel (AI Call, AI Call + SMS + Email, etc.)
    return (
      <span
        style={{
          backgroundColor: 'rgba(245, 158, 11, 0.12)',
          color: '#f59e0b',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          borderRadius: '9999px',
          padding: '4px 12px',
          fontSize: '0.76rem',
          fontWeight: 600,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
        }}
      >
        <span
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: '#f59e0b',
            boxShadow: '0 0 6px #f59e0b',
          }}
        />
        {status || 'AI Call Scheduled'}
      </span>
    );
  };

  const handleActionClick = (loan, action) => {
    if (action === 'call') {
      startAICall(loan);
    } else if (action === 'email') {
      startEmail(loan);
    } else if (action === 'repaid') {
      markAsRepaid(loan.id);
      toast.success(`Marked debt for ${loan.debtor} as Repaid!`, {
        icon: '✅',
      });
    } else if (action === 'delete') {
      deleteLoan(loan.id);
      toast('Debt record removed', { icon: '🗑️' });
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#0e1424',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '16px',
        padding: '20px 22px',
        marginTop: '20px',
      }}
    >
      {/* Table Header Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '18px',
        }}
      >
        <h3
          style={{
            fontSize: '1.05rem',
            fontWeight: 700,
            color: '#f8fafc',
            margin: 0,
            letterSpacing: '-0.01em',
          }}
        >
          AI Reminders Status
        </h3>

        <span
          style={{
            fontSize: '0.84rem',
            fontWeight: 600,
            color: '#64748b',
          }}
        >
          Recent Debts
        </span>
      </div>

      {/* Table Element */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}>
              <th style={{ padding: '10px 14px', fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                Debtor
              </th>
              <th style={{ padding: '10px 14px', fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                Amount
              </th>
              <th style={{ padding: '10px 14px', fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                Due Date
              </th>
              <th style={{ padding: '10px 14px', fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                Status
              </th>
              <th style={{ padding: '10px 14px', fontSize: '0.78rem', color: '#64748b', fontWeight: 600, textAlign: 'right' }}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {loans.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: '44px 20px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(0, 210, 255, 0.08)',
                        color: '#00D2FF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '10px',
                      }}
                    >
                      <FiUsers size={20} />
                    </div>
                    <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f1f5f9', marginBottom: '4px' }}>
                      No active or past loans found
                    </span>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', maxWidth: '340px', marginBottom: '14px', lineHeight: 1.5 }}>
                      Record a borrower promise to activate automated voice calls, SMS, and email follow-ups.
                    </p>
                    <button
                      onClick={() => setIsAddModalOpen(true)}
                      style={{
                        backgroundColor: 'rgba(0, 210, 255, 0.12)',
                        border: '1px solid rgba(0, 210, 255, 0.3)',
                        color: '#00D2FF',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        fontSize: '0.84rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      + Add Your First Loan
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              loans.map((loan) => (
                <tr
                  key={loan.id}
                  style={{
                    borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.02)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  {/* Debtor */}
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img
                        src={loan.avatar}
                        alt={loan.debtor}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          backgroundColor: '#1e293b',
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#f1f5f9' }}>
                          {loan.debtor}
                        </div>
                        {loan.imageUrls && loan.imageUrls.length > 0 && (
                          <button
                            onClick={() => openLightbox(loan.imageUrls, `${loan.debtor}'s Proof Documents`)}
                            style={{
                              background: 'rgba(0, 210, 255, 0.1)',
                              border: '1px solid rgba(0, 210, 255, 0.25)',
                              color: '#00D2FF',
                              padding: '2px 7px',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              marginTop: '3px',
                            }}
                            title="Click to view full receipts & proof"
                          >
                            <FiImage size={11} />
                            {loan.imageUrls.length} {loan.imageUrls.length === 1 ? 'receipt' : 'receipts'}
                          </button>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Amount */}
                  <td style={{ padding: '12px 14px', fontSize: '0.88rem', fontWeight: 700, color: '#f8fafc' }}>
                    {formatINR(loan.amount)}
                  </td>

                  {/* Due Date */}
                  <td style={{ padding: '12px 14px', fontSize: '0.84rem', color: '#94a3b8' }}>
                    {loan.dueDateDisplay || loan.dueDate}
                  </td>

                  {/* Status */}
                  <td style={{ padding: '12px 14px' }}>
                    {getStatusBadge(loan.status, loan.statusType)}
                  </td>

                  {/* Action — All buttons visible in 1 view (no scrollable dropdown) */}
                  <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                      {/* View Receipts (if attached) */}
                      {loan.imageUrls && loan.imageUrls.length > 0 && (
                        <button
                          onClick={() => openLightbox(loan.imageUrls, `${loan.debtor}'s Proof Documents`)}
                          title={`View ${loan.imageUrls.length} Proof Image(s)`}
                          style={{
                            backgroundColor: 'rgba(56, 189, 248, 0.1)',
                            border: '1px solid rgba(56, 189, 248, 0.25)',
                            color: '#38bdf8',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = 'rgba(56, 189, 248, 0.22)';
                            e.currentTarget.style.transform = 'translateY(-1px)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'rgba(56, 189, 248, 0.1)';
                            e.currentTarget.style.transform = 'translateY(0)';
                          }}
                        >
                          <FiImage size={13} />
                          <span>Proof ({loan.imageUrls.length})</span>
                        </button>
                      )}

                      {/* Trigger AI Voice Call */}
                      <button
                        onClick={() => handleActionClick(loan, 'call')}
                        title="Trigger AI Voice Call"
                        style={{
                          backgroundColor: 'rgba(0, 210, 255, 0.1)',
                          border: '1px solid rgba(0, 210, 255, 0.25)',
                          color: '#00D2FF',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(0, 210, 255, 0.22)';
                          e.currentTarget.style.transform = 'translateY(-1px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(0, 210, 255, 0.1)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <FiPhoneCall size={13} />
                        <span>AI Call</span>
                      </button>

                      {/* Send Email Notice */}
                      <button
                        onClick={() => handleActionClick(loan, 'email')}
                        title="Send Email Reminder"
                        style={{
                          backgroundColor: 'rgba(249, 115, 22, 0.1)',
                          border: '1px solid rgba(249, 115, 22, 0.25)',
                          color: '#f97316',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(249, 115, 22, 0.22)';
                          e.currentTarget.style.transform = 'translateY(-1px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(249, 115, 22, 0.1)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <FiMail size={13} />
                        <span>Email</span>
                      </button>

                      {/* Mark as Repaid (if active) */}
                      {loan.status !== 'Repaid' && loan.statusType !== 'repaid' && (
                        <button
                          onClick={() => handleActionClick(loan, 'repaid')}
                          title="Mark Debt as Repaid"
                          style={{
                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                            border: '1px solid rgba(16, 185, 129, 0.25)',
                            color: '#10b981',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = 'rgba(16, 185, 129, 0.22)';
                            e.currentTarget.style.transform = 'translateY(-1px)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'rgba(16, 185, 129, 0.1)';
                            e.currentTarget.style.transform = 'translateY(0)';
                          }}
                        >
                          <FiCheckCircle size={13} />
                          <span>Repaid</span>
                        </button>
                      )}

                      {/* Delete Record */}
                      <button
                        onClick={() => handleActionClick(loan, 'delete')}
                        title="Delete Loan"
                        style={{
                          backgroundColor: 'rgba(244, 63, 94, 0.08)',
                          border: '1px solid rgba(244, 63, 94, 0.2)',
                          color: '#f43f5e',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(244, 63, 94, 0.2)';
                          e.currentTarget.style.transform = 'translateY(-1px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'rgba(244, 63, 94, 0.08)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <FiTrash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

