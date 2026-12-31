import { FiCreditCard, FiCheckCircle, FiAlertCircle, FiBell } from 'react-icons/fi';
import { usePocketPromise } from '../../context/PocketPromiseContext';

export default function MetricCards() {
  const {
    totalLent,
    totalRecovered,
    outstandingDebt,
    activeRemindersCount,
    allLoans,
    statusFilter,
    setStatusFilter,
  } = usePocketPromise();

  const formatINR = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const recoveryRate = totalLent > 0 ? Math.round((totalRecovered / totalLent) * 100) : 0;
  const pendingCount = allLoans.filter((l) => l.status !== 'Repaid' && l.statusType !== 'repaid').length;

  const CARDS = [
    {
      id: 'total-lent',
      filter: 'all',
      title: 'Total Lent',
      value: formatINR(totalLent),
      meta: allLoans.length > 0 ? `${allLoans.length} recorded loan${allLoans.length === 1 ? '' : 's'}` : 'No loans recorded',
      metaColor: 'var(--text-muted)',
      icon: FiCreditCard,
      iconBg: 'var(--primary-tint)',
      iconColor: 'var(--primary)',
    },
    {
      id: 'total-recovered',
      filter: 'repaid',
      title: 'Total Recovered',
      value: formatINR(totalRecovered),
      meta: totalRecovered > 0 ? `${recoveryRate}% recovery rate` : '₹0.00 recovered',
      metaColor: totalRecovered > 0 ? 'var(--success)' : 'var(--text-muted)',
      icon: FiCheckCircle,
      iconBg: 'var(--success-tint)',
      iconColor: 'var(--success)',
    },
    {
      id: 'outstanding-debt',
      filter: 'active',
      title: 'Outstanding Debt',
      value: formatINR(outstandingDebt),
      meta: outstandingDebt > 0 ? `${pendingCount} pending payback` : 'All debts settled',
      metaColor: outstandingDebt > 0 ? 'var(--warning)' : 'var(--success)',
      icon: FiAlertCircle,
      iconBg: 'var(--warning-tint)',
      iconColor: 'var(--warning)',
    },
    {
      id: 'active-reminders',
      filter: 'active',
      title: 'Active Reminders',
      value: `${activeRemindersCount}`,
      meta: activeRemindersCount > 0 ? 'Open follow-up alerts' : 'No pending reminders',
      metaColor: activeRemindersCount > 0 ? 'var(--primary)' : 'var(--text-muted)',
      icon: FiBell,
      iconBg: 'var(--secondary-tint)',
      iconColor: 'var(--secondary)',
    },
  ];

  return (
    <section
      aria-label="Key portfolio metrics"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '16px',
      }}
    >
      {CARDS.map((card) => {
        const Icon = card.icon;
        const isSelected = statusFilter === card.filter && card.id !== 'total-lent';
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => setStatusFilter(statusFilter === card.filter && card.filter !== 'all' ? 'all' : card.filter)}
            className="saas-card-interactive"
            style={{
              padding: '20px',
              textAlign: 'left',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
              borderColor: isSelected ? 'var(--primary-border)' : undefined,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <span style={{ fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                {card.title}
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  backgroundColor: card.iconBg,
                  color: card.iconColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={16} />
              </div>
            </div>

            <div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  fontFamily: 'var(--font-display)',
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.15,
                  marginBottom: '6px',
                }}
              >
                {card.value}
              </div>
              <div style={{ fontSize: '0.78rem', fontWeight: 500, color: card.metaColor }}>
                {card.meta}
              </div>
            </div>
          </button>
        );
      })}
    </section>
  );
}
