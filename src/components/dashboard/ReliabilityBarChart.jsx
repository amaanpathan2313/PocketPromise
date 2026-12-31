import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';
import { FiCheckCircle } from 'react-icons/fi';
import { usePocketPromise } from '../../context/PocketPromiseContext';
import { useLanguage } from '../../context/LanguageContext';

function BarTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const data = payload[0];
  return (
    <div
      className="saas-card"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        padding: '6px 10px',
        boxShadow: 'var(--shadow-medium)',
      }}
    >
      <span className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.8rem' }}>
        {data.payload.range}: {data.value} {data.value === 1 ? 'borrower' : 'borrowers'}
      </span>
    </div>
  );
}

export default function ReliabilityBarChart() {
  const {
    allLoans,
    overdueBucketFilter,
    setOverdueBucketFilter,
    setStatusFilter,
    setIsAddModalOpen,
  } = usePocketPromise();
  const { t } = useLanguage();

  const { reliabilityData, hasOverdue } = useMemo(() => {
    const buckets = [
      { range: '1-7d', count: 0, color: 'var(--primary)' },
      { range: '8-14d', count: 0, color: 'var(--secondary)' },
      { range: '15-30d', count: 0, color: 'var(--warning)' },
      { range: '31-60d', count: 0, color: 'var(--warning)' },
      { range: '60+d', count: 0, color: 'var(--danger)' },
      { range: '90+d', count: 0, color: 'var(--danger)' },
    ];

    if (!allLoans?.length) return { reliabilityData: buckets, hasOverdue: false };

    const now = new Date();
    let foundOverdue = false;

    allLoans.forEach((loan) => {
      if (loan.status === 'Repaid' || loan.statusType === 'repaid' || !loan.dueDate) return;
      const due = new Date(loan.dueDate);
      if (due < now) {
        foundOverdue = true;
        const diffDays = Math.floor((now - due) / (1000 * 60 * 60 * 24));
        if (diffDays <= 7) buckets[0].count++;
        else if (diffDays <= 14) buckets[1].count++;
        else if (diffDays <= 30) buckets[2].count++;
        else if (diffDays <= 60) buckets[3].count++;
        else if (diffDays <= 90) buckets[4].count++;
        else buckets[5].count++;
      }
    });

    return { reliabilityData: buckets, hasOverdue: foundOverdue };
  }, [allLoans]);

  const handleEmptyClick = () => {
    if (!allLoans?.length) {
      setIsAddModalOpen(true);
    } else {
      setStatusFilter('active');
      const el = document.getElementById('debts-ledger');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="saas-card" style={{ padding: 'clamp(16px, 3vw, 20px)', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '8px' }}>
        <h2
          style={{
            fontSize: '0.95rem',
            fontWeight: 600,
            fontFamily: 'var(--font-display)',
            color: 'var(--text-primary)',
            margin: 0,
          }}
        >
          {t('charts.overdueAging')}
        </h2>

        {overdueBucketFilter ? (
          <button
            type="button"
            onClick={() => setOverdueBucketFilter(null)}
            className="saas-btn saas-btn-ghost"
            style={{ minHeight: '24px', padding: '2px 8px', fontSize: '0.72rem', color: 'var(--primary)' }}
          >
            {overdueBucketFilter} · {t('action.clearFilter')}
          </button>
        ) : (
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t('charts.daysPastDue')}</span>
        )}
      </div>

      {!hasOverdue ? (
        <button
          type="button"
          onClick={handleEmptyClick}
          style={{
            width: '100%',
            height: '132px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              backgroundColor: 'var(--success-tint)',
              color: 'var(--success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '6px',
            }}
          >
            <FiCheckCircle size={17} />
          </div>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-primary)', fontWeight: 600 }}>
            {t('charts.noOverdue')}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {t('charts.noOverdueDesc')}
          </span>
        </button>
      ) : (
        <div style={{ width: '100%', height: '132px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reliabilityData} margin={{ top: 8, right: 4, left: -28, bottom: -4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="range"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                interval={0}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                allowDecimals={false}
              />
              <Tooltip content={<BarTooltip />} />
              <Bar
                dataKey="count"
                radius={[4, 4, 0, 0]}
                maxBarSize={22}
                style={{ cursor: 'pointer' }}
                onClick={(entry) => {
                  if (!entry?.range || entry.count === 0) return;
                  setStatusFilter('all');
                  setOverdueBucketFilter(overdueBucketFilter === entry.range ? null : entry.range);
                }}
              >
                {reliabilityData.map((entry, idx) => (
                  <Cell
                    key={`bar-${idx}`}
                    fill={entry.color}
                    opacity={!overdueBucketFilter || overdueBucketFilter === entry.range ? 1 : 0.35}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
