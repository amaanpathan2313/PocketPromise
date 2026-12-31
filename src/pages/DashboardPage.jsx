import { useMemo } from 'react';
import { FiMail, FiMessageCircle, FiPhoneCall, FiCheckCircle, FiUser } from 'react-icons/fi';
import toast from 'react-hot-toast';
import MetricCards from '../components/dashboard/MetricCards';
import CashFlowChart from '../components/dashboard/CashFlowChart';
import RepaymentStatusChart from '../components/dashboard/RepaymentStatusChart';
import ReliabilityBarChart from '../components/dashboard/ReliabilityBarChart';
import DebtsTable from '../components/dashboard/DebtsTable';
import { usePocketPromise } from '../context/PocketPromiseContext';
import { useLanguage } from '../context/LanguageContext';

export default function DashboardPage() {
  const {
    activeTab,
    setActiveTab,
    allLoans,
    searchQuery,
    setSearchQuery,
    setStatusFilter,
    startEmail,
    startWhatsApp,
    startAICall,
    markAsRepaid,
  } = usePocketPromise();
  const { t } = useLanguage();

  const showCharts = activeTab === 'dashboard' || activeTab === 'analytics';
  const showTable = activeTab !== 'analytics';

  const borrowerSummaries = useMemo(() => {
    const map = new Map();
    (allLoans || []).forEach((loan) => {
      const name = (loan.debtor || loan.borrowerName || 'Borrower').trim();
      const key = name.toLowerCase();
      const existing = map.get(key) || { name, total: 0, outstanding: 0, count: 0 };
      const amt = Number(loan.amount || 0);
      const isRepaid = loan.status === 'Repaid' || loan.statusType === 'repaid';
      existing.total += amt;
      if (!isRepaid) existing.outstanding += amt;
      existing.count += 1;
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.outstanding - a.outstanding || b.total - a.total);
  }, [allLoans]);

  const priorityQueue = useMemo(() => {
    return (allLoans || [])
      .filter((l) => l.status !== 'Repaid' && l.statusType !== 'repaid')
      .sort((a, b) => new Date(a.dueDate || '9999-12-31') - new Date(b.dueDate || '9999-12-31'))
      .slice(0, 4);
  }, [allLoans]);

  const selectBorrower = (name) => {
    setSearchQuery(searchQuery.toLowerCase() === name.toLowerCase() ? '' : name);
    setStatusFilter('all');
    const el = document.getElementById('debts-ledger');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {activeTab !== 'dashboard' && (
        <div
          className="saas-card"
          style={{
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            {t('dash.filteredView')}{' '}
            <strong style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>
              {activeTab.replace('-', ' ')}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="saas-btn saas-btn-ghost"
            style={{ minHeight: '30px', padding: '4px 10px', fontSize: '0.8rem', color: 'var(--primary)' }}
          >
            {t('dash.backToOverview')}
          </button>
        </div>
      )}

      {/* 1. Portfolio Summary Metrics */}
      <MetricCards />

      {/* 2A. Debtors Directory Panel (when Debtors & Loans tab is active) */}
      {activeTab === 'debtors' && borrowerSummaries.length > 0 && (
        <section className="saas-card" style={{ padding: 'clamp(14px, 3vw, 22px)' }}>
          <div style={{ marginBottom: '14px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 600, fontFamily: 'var(--font-display)', margin: 0 }}>
              {t('debtors.directoryTitle')}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {t('debtors.directoryDesc')}
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))', gap: '12px' }}>
            {borrowerSummaries.map((b) => {
              const selected = searchQuery.toLowerCase() === b.name.toLowerCase();
              return (
                <button
                  key={b.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectBorrower(b.name)}
                  className="saas-inset"
                  style={{
                    padding: '14px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: selected ? 'var(--primary-border)' : 'var(--border-subtle)',
                    backgroundColor: selected ? 'var(--primary-tint)' : 'var(--bg-inset)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>{b.name}</span>
                    <FiUser size={14} style={{ color: 'var(--text-muted)' }} />
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '1.05rem', fontWeight: 700, color: b.outstanding > 0 ? 'var(--warning)' : 'var(--success)' }}>
                    ₹{b.outstanding.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                    {t('debtors.outstanding')} · {t('debtors.loansCount', { count: b.count })}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 2B. Follow-up Priority Queue (when Active Reminders tab is active) */}
      {activeTab === 'reminders' && priorityQueue.length > 0 && (
        <section className="saas-card" style={{ padding: 'clamp(14px, 3vw, 22px)' }}>
          <div style={{ marginBottom: '14px' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 600, fontFamily: 'var(--font-display)', margin: 0 }}>
              {t('reminders.queueTitle')}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              {t('reminders.queueDesc')}
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: '12px' }}>
            {priorityQueue.map((loan) => {
              const isOverdue = loan.dueDate && new Date(loan.dueDate) < new Date();
              return (
                <div
                  key={loan.id}
                  className="saas-inset"
                  style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{loan.debtor}</span>
                    <span className="tabular-nums" style={{ fontWeight: 700, color: isOverdue ? 'var(--danger)' : 'var(--warning)' }}>
                      ₹{Number(loan.amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: isOverdue ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {t('header.due')}: {loan.dueDateDisplay || loan.dueDate}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => startEmail(loan)}
                      className="saas-btn saas-btn-secondary"
                      style={{ minHeight: '30px', padding: '4px 10px', fontSize: '0.76rem' }}
                    >
                      <FiMail size={12} />
                      {t('table.btn.email')}
                    </button>
                    <button
                      type="button"
                      onClick={() => startWhatsApp(loan)}
                      className="saas-btn saas-btn-secondary"
                      style={{ minHeight: '30px', padding: '4px 10px', fontSize: '0.76rem' }}
                    >
                      <FiMessageCircle size={12} />
                      {t('table.btn.whatsapp')}
                    </button>
                    <button
                      type="button"
                      onClick={() => startAICall(loan)}
                      className="saas-btn saas-btn-secondary"
                      style={{ minHeight: '30px', padding: '4px 10px', fontSize: '0.76rem' }}
                    >
                      <FiPhoneCall size={12} />
                      {t('table.btn.callSim')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        markAsRepaid(loan.id);
                        toast.success(`Marked ${loan.debtor} as repaid`);
                      }}
                      className="saas-btn saas-btn-secondary"
                      style={{ minHeight: '30px', padding: '4px 10px', fontSize: '0.76rem', color: 'var(--success)' }}
                    >
                      <FiCheckCircle size={12} />
                      {t('table.btn.repaid')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Analytics Row */}
      {showCharts && (
        <div style={{ display: 'grid', gap: '20px' }} className="grid-cols-1 lg:grid-cols-[1.6fr_1fr]">
          <div style={{ minWidth: 0 }}>
            <CashFlowChart />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
            <RepaymentStatusChart />
            <ReliabilityBarChart />
          </div>
        </div>
      )}

      {/* 4. Main Loans & Reminders Table */}
      {showTable && <DebtsTable />}
    </div>
  );
}
