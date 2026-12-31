import { useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { FiPieChart } from 'react-icons/fi';
import { usePocketPromise } from '../../context/PocketPromiseContext';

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
  const { allLoans } = usePocketPromise();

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
      { name: 'Repaid', value: paidCount, percentage: Math.round((paidCount / total) * 100), color: 'var(--success)' },
      { name: 'On Track', value: graceCount, percentage: Math.round((graceCount / total) * 100), color: 'var(--primary)' },
      { name: 'Overdue', value: overdueCount, percentage: Math.round((overdueCount / total) * 100), color: 'var(--warning)' },
      { name: 'Defaulted', value: defaultedCount, percentage: Math.round((defaultedCount / total) * 100), color: 'var(--danger)' },
    ].filter((item) => item.value > 0);

    return { statusData: data, hasData: data.length > 0 };
  }, [allLoans]);

  return (
    <section className="saas-card" style={{ padding: '20px' }}>
      <h2
        style={{
          fontSize: '0.95rem',
          fontWeight: 600,
          fontFamily: 'var(--font-display)',
          color: 'var(--text-primary)',
          marginBottom: '12px',
        }}
      >
        Repayment Status
      </h2>

      {!hasData ? (
        <div
          style={{
            height: '132px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '4px',
          }}
        >
          <FiPieChart size={22} style={{ color: 'var(--text-muted)', marginBottom: '4px' }} />
          <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            No loan status recorded
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Segments populate automatically as loans are added
          </span>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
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
                >
                  {statusData.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
            {statusData.map((item) => (
              <div
                key={item.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.8rem',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '2px', backgroundColor: item.color }} />
                  {item.name}
                </span>
                <span className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
