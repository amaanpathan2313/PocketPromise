import { useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { FiPieChart } from 'react-icons/fi';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const data = payload[0];
  return (
    <div
      className="saas-card"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        padding: '8px 12px',
        boxShadow: 'var(--shadow-medium)',
      }}
    >
      <span className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.8rem' }}>
        {data.name}: {data.value} ({data.payload.percentage}%)
      </span>
    </div>
  );
}

export default function RepaymentStatusChart() {
  const {
    allLoans,
    statusFilter,
    setStatusFilter,
    setOverdueBucketFilter,
    setIsAddModalOpen,
  } = usePocketPromise();
  const { t } = useLanguage();

  const { statusData, hasData } = useMemo(() => {
    if (!allLoans?.length) return { statusData: [], hasData: false };

    const total = allLoans.length;
    const now = new Date();

    const paidCount = allLoans.filter((l) => l.status === 'Repaid' || l.statusType === 'repaid').length;
    const defaultedCount = allLoans.filter((l) => l.status === 'Defaulted').length;
    const overdueCount = allLoans.filter((l) => {
      if (l.status === 'Repaid' || l.statusType === 'repaid' || l.status === 'Defaulted') return false;
      return l.dueDate && new Date(l.dueDate) < now;
    }).length;
    const graceCount = allLoans.filter((l) => {
      if (l.status === 'Repaid' || l.statusType === 'repaid' || l.status === 'Defaulted') return false;
      return !l.dueDate || new Date(l.dueDate) >= now;
    }).length;

    const data = [
      { id: 'repaid', filter: 'repaid', name: t('charts.repaid'), value: paidCount, percentage: Math.round((paidCount / total) * 100), color: 'var(--success)' },
      { id: 'active', filter: 'active', name: t('charts.onTrack'), value: graceCount, percentage: Math.round((graceCount / total) * 100), color: 'var(--primary)' },
      { id: 'overdue', filter: 'overdue', name: t('charts.overdue'), value: overdueCount, percentage: Math.round((overdueCount / total) * 100), color: 'var(--warning)' },
      { id: 'defaulted', filter: 'overdue', name: t('charts.defaulted'), value: defaultedCount, percentage: Math.round((defaultedCount / total) * 100), color: 'var(--danger)' },
    ].filter((item) => item.value > 0);

    return { statusData: data, hasData: data.length > 0 };
  }, [allLoans, t]);

  const handleSegmentClick = (filter) => {
    if (!filter) return;
    setOverdueBucketFilter(null);
    setStatusFilter(statusFilter === filter ? 'all' : filter);
  };

  return (
    <section className="saas-card" style={{ padding: 'clamp(16px, 3vw, 20px)', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', gap: '8px' }}>
        <h2
          style={{
            fontSize: '0.95rem',
            fontWeight: 600,
            fontFamily: 'var(--font-display)',
            color: 'var(--text-primary)',
            margin: 0,
          }}
        >
          {t('charts.repaymentStatus')}
        </h2>

        {statusFilter !== 'all' && (
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="saas-btn saas-btn-ghost"
            style={{ minHeight: '24px', padding: '2px 8px', fontSize: '0.72rem', color: 'var(--primary)' }}
          >
            {t('action.clearFilter')}
          </button>
        )}
      </div>

      {!hasData ? (
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          style={{
            width: '100%',
            height: '132px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '4px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <FiPieChart size={22} style={{ color: 'var(--text-muted)', marginBottom: '4px' }} />
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            {t('charts.noStatus')}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {t('charts.noStatusDesc')}
          </span>
        </button>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ width: '128px', height: '128px', flexShrink: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<DonutTooltip />} />
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={38}
                  outerRadius={56}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                  style={{ cursor: 'pointer' }}
                  onClick={(entry) => handleSegmentClick(entry?.filter)}
                >
                  {statusData.map((entry, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={entry.color}
                      opacity={statusFilter === 'all' || statusFilter === entry.filter ? 1 : 0.35}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: '1 1 160px', minWidth: 0 }}>
            {statusData.map((item) => {
              const active = statusFilter === item.filter;
              return (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSegmentClick(item.filter)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.8rem',
                    padding: '5px 8px',
                    borderRadius: '8px',
                    border: active ? '1px solid var(--primary-border)' : '1px solid transparent',
                    backgroundColor: active ? 'var(--primary-tint)' : 'transparent',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: item.color }} />
                    {item.name}
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    {item.percentage}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
