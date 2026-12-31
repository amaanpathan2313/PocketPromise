import { useNavigate } from 'react-router-dom';
import { FiCreditCard, FiCheckCircle, FiAlertCircle, FiBell } from 'react-icons/fi';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';

export default function MetricCards() {
  const navigate = useNavigate();
  const {
    totalLent,
    totalRecovered,
    outstandingDebt,
    activeRemindersCount,
    allLoans,
    statusFilter,
    setStatusFilter,
    setOverdueBucketFilter,
    setActiveTab,
  } = usePocketPromise();
  const { t } = useLanguage();

  const formatINR = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const now = new Date();
  const recoveryRate = totalLent > 0 ? Math.round((totalRecovered / totalLent) * 100) : 0;
  const pendingCount = allLoans.filter((l) => l.status !== 'Repaid' && l.statusType !== 'repaid').length;
  const overdueCount = allLoans.filter(
    (l) => l.status !== 'Repaid' && l.statusType !== 'repaid' && l.dueDate && new Date(l.dueDate) < now
  ).length;

  const scrollToLedger = () => {
    const el = document.getElementById('debts-ledger');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCardAction = (card) => {
    setOverdueBucketFilter(null);
    if (card.id === 'total-lent') {
      setStatusFilter('all');
      setActiveTab('dashboard');
      scrollToLedger();
      return;
    }
    if (card.id === 'active-reminders') {
      const targetFilter = overdueCount > 0 ? 'overdue' : 'active';
      setStatusFilter(statusFilter === targetFilter ? 'all' : targetFilter);
      scrollToLedger();
      return;
    }
    setStatusFilter(statusFilter === card.filter ? 'all' : card.filter);
    scrollToLedger();
  };

  const CARDS = [
    {
      id: 'total-lent',
      filter: 'all',
      title: t('metrics.totalLent'),
      value: formatINR(totalLent),
      meta: allLoans.length > 0 ? t('metrics.recordedLoans', { count: allLoans.length }) : t('metrics.noLoans'),
      metaColor: 'var(--text-muted)',
      icon: FiCreditCard,
      iconBg: 'var(--primary-tint)',
      iconColor: 'var(--primary)',
    },
    {
      id: 'total-recovered',
      filter: 'repaid',
      title: t('metrics.totalRecovered'),
      value: formatINR(totalRecovered),
      meta: totalRecovered > 0 ? t('metrics.recoveryRate', { rate: recoveryRate }) : t('metrics.zeroRecovered'),
      metaColor: totalRecovered > 0 ? 'var(--success)' : 'var(--text-muted)',
      icon: FiCheckCircle,
      iconBg: 'var(--success-tint)',
      iconColor: 'var(--success)',
      archiveAction: true,
    },
    {
      id: 'outstanding-debt',
      filter: 'active',
      title: t('metrics.outstandingDebt'),
      value: formatINR(outstandingDebt),
      meta: outstandingDebt > 0 ? t('metrics.pendingPayback', { count: pendingCount }) : t('metrics.allSettled'),
      metaColor: outstandingDebt > 0 ? 'var(--warning)' : 'var(--success)',
      icon: FiAlertCircle,
      iconBg: 'var(--warning-tint)',
      iconColor: 'var(--warning)',
    },
    {
      id: 'active-reminders',
      filter: overdueCount > 0 ? 'overdue' : 'active',
      title: t('metrics.activeReminders'),
      value: `${activeRemindersCount}`,
      meta: activeRemindersCount > 0 ? t('metrics.openAlerts') : t('metrics.noPendingAlerts'),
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
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
        gap: '16px',
      }}
    >
      {CARDS.map((card) => {
        const Icon = card.icon;
        const isSelected = statusFilter === card.filter && card.id !== 'total-lent';
        return (
          <div
            key={card.id}
            className="saas-card-interactive"
            style={{
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '14px',
              borderColor: isSelected ? 'var(--primary-border)' : undefined,
              position: 'relative',
            }}
          >
            <button
              type="button"
              onClick={() => handleCardAction(card)}
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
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
                  }}
                >
                  {card.value}
                </div>
              </div>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 500, color: card.metaColor }}>
                {card.meta}
              </span>
              {card.archiveAction && (
                <button
                  type="button"
                  onClick={() => navigate('/history')}
                  className="saas-btn saas-btn-ghost"
                  style={{ minHeight: '24px', padding: '2px 6px', fontSize: '0.74rem', color: 'var(--primary)' }}
                >
                  {t('action.viewArchive')}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
