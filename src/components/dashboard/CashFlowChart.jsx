import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { FiTrendingUp } from 'react-icons/fi';
import { usePocketPromise } from '../../context/PocketPromiseContext';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="saas-card"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        padding: '10px 14px',
        boxShadow: 'var(--shadow-medium)',
      }}
    >
      <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: '6px', fontWeight: 600 }}>
        {label}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
          <span style={{ color: 'var(--text-secondary)' }}>Lent:</span>
          <span className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
            ₹{Number(payload[0]?.value || 0).toLocaleString('en-IN')}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
          <span style={{ color: 'var(--text-secondary)' }}>Recovered:</span>
          <span className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
            ₹{Number(payload[1]?.value || 0).toLocaleString('en-IN')}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function CashFlowChart() {
  const { allLoans } = usePocketPromise();

  const chartData = useMemo(() => {
    const today = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      months.push({
        monthIndex: d.getMonth(),
        year: d.getFullYear(),
        month: `${MONTH_NAMES[d.getMonth()]} '${String(d.getFullYear()).slice(-2)}`,
        lent: 0,
        recovered: 0,
      });
    }

    if (!allLoans?.length) return months;

    allLoans.forEach((loan) => {
      const amount = Number(loan.amount || 0);
      const lentDate = loan.createdAt ? new Date(loan.createdAt) : loan.dueDate ? new Date(loan.dueDate) : today;
      if (!Number.isNaN(lentDate.getTime())) {
        const matchLent = months.find(
          (m) => m.monthIndex === lentDate.getMonth() && m.year === lentDate.getFullYear()
        );
        if (matchLent) matchLent.lent += amount;
      }

      if (loan.status === 'Repaid' || loan.statusType === 'repaid') {
        const repaidSource = loan.repaidAt || loan.paidAt || loan.createdAt || loan.dueDate;
        const repaidDate = repaidSource ? new Date(repaidSource) : today;
        if (!Number.isNaN(repaidDate.getTime())) {
          const matchRepaid = months.find(
            (m) => m.monthIndex === repaidDate.getMonth() && m.year === repaidDate.getFullYear()
          );
          if (matchRepaid) matchRepaid.recovered += amount;
        }
      }
    });

    return months;
  }, [allLoans]);

  const hasData = Boolean(allLoans && allLoans.length > 0);

  return (
    <section
      className="saas-card"
      style={{
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: '340px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '18px',
        }}
      >
        <div>
          <h2
            style={{
              fontSize: '1rem',
              fontWeight: 600,
              fontFamily: 'var(--font-display)',
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            Cash Flow
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            Money lent vs. recovered over the last 6 months
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.8rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
            Lent
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
            Recovered
          </span>
        </div>
      </div>

      <div style={{ flex: 1, width: '100%', minHeight: '250px' }}>
        {!hasData ? (
          <div
            style={{
              height: '100%',
              minHeight: '250px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '20px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                backgroundColor: 'var(--primary-tint)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '12px',
              }}
            >
              <FiTrendingUp size={20} />
            </div>
            <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.94rem', marginBottom: '4px' }}>
              No cash flow activity yet
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', maxWidth: '300px' }}>
              Add your first loan record to plot monthly lending and recovery trends.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="lentGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="recoveredGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--success)" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="var(--success)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="lent"
                stroke="var(--primary)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#lentGradient)"
              />
              <Area
                type="monotone"
                dataKey="recovered"
                stroke="var(--success)"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#recoveredGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
