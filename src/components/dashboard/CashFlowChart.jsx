import { useMemo, useState } from 'react';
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
import { useLanguage } from '../../context/LanguageContext';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const RANGES = [3, 6, 12];

function CustomTooltip({ active, payload, label, lentLabel, recoveredLabel }) {
  if (!active || !payload?.length) return null;
  const lentItem = payload.find((p) => p.dataKey === 'lent');
  const recoveredItem = payload.find((p) => p.dataKey === 'recovered');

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
        {lentItem && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>{lentLabel}:</span>
            <span className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              ₹{Number(lentItem.value || 0).toLocaleString('en-IN')}
            </span>
          </div>
        )}
        {recoveredItem && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>{recoveredLabel}:</span>
            <span className="tabular-nums" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              ₹{Number(recoveredItem.value || 0).toLocaleString('en-IN')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CashFlowChart() {
  const { allLoans, setIsAddModalOpen } = usePocketPromise();
  const { t } = useLanguage();
  const [rangeMonths, setRangeMonths] = useState(6);
  const [showLent, setShowLent] = useState(true);
  const [showRecovered, setShowRecovered] = useState(true);

  const chartData = useMemo(() => {
    const today = new Date();
    const months = [];
    for (let i = rangeMonths - 1; i >= 0; i--) {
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

      const recoveredVal =
        loan.status === 'Repaid' || loan.statusType === 'repaid'
          ? amount
          : Math.min(amount, Number(loan.paidAmount || 0));

      if (recoveredVal > 0) {
        const repaidSource = loan.repaidAt || loan.paidAt || loan.createdAt || loan.dueDate;
        const repaidDate = repaidSource ? new Date(repaidSource) : today;
        if (!Number.isNaN(repaidDate.getTime())) {
          const matchRepaid = months.find(
            (m) => m.monthIndex === repaidDate.getMonth() && m.year === repaidDate.getFullYear()
          );
          if (matchRepaid) matchRepaid.recovered += recoveredVal;
        }
      }
    });

    return months;
  }, [allLoans, rangeMonths]);

  const hasData = Boolean(allLoans && allLoans.length > 0);

  const toggleSeries = (which) => {
    if (which === 'lent') {
      if (showLent && !showRecovered) return;
      setShowLent((p) => !p);
    } else {
      if (showRecovered && !showLent) return;
      setShowRecovered((p) => !p);
    }
  };

  return (
    <section
      className="saas-card"
      style={{
        padding: 'clamp(16px, 3vw, 22px)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: '340px',
        minWidth: 0,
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
            {t('charts.cashFlowTitle')}
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {t('charts.cashFlowSubtitle')}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* Interactive Series Toggles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              aria-pressed={showLent}
              onClick={() => toggleSeries('lent')}
              className="saas-btn"
              style={{
                minHeight: '28px',
                padding: '3px 10px',
                fontSize: '0.76rem',
                backgroundColor: showLent ? 'var(--primary-tint)' : 'var(--bg-inset)',
                borderColor: showLent ? 'var(--primary-border)' : 'var(--border-subtle)',
                color: showLent ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
              {t('charts.lent')}
            </button>
            <button
              type="button"
              aria-pressed={showRecovered}
              onClick={() => toggleSeries('recovered')}
              className="saas-btn"
              style={{
                minHeight: '28px',
                padding: '3px 10px',
                fontSize: '0.76rem',
                backgroundColor: showRecovered ? 'var(--success-tint)' : 'var(--bg-inset)',
                borderColor: showRecovered ? 'var(--success-border)' : 'var(--border-subtle)',
                color: showRecovered ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
              {t('charts.recovered')}
            </button>
          </div>

          {/* Timeframe Switcher */}
          <div role="group" aria-label="Chart timeframe" style={{ display: 'flex', gap: '4px' }}>
            {RANGES.map((m) => {
              const active = rangeMonths === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRangeMonths(m)}
                  className="saas-btn"
                  style={{
                    minHeight: '28px',
                    padding: '3px 9px',
                    fontSize: '0.74rem',
                    backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                    borderColor: active ? 'var(--border-strong)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {m}M
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, width: '100%', minHeight: '250px' }}>
        {!hasData ? (
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            style={{
              width: '100%',
              height: '100%',
              minHeight: '250px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '20px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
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
              {t('charts.noCashFlowTitle')}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', maxWidth: '300px' }}>
              {t('charts.noCashFlowDesc')}
            </p>
          </button>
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
              <Tooltip
                content={
                  <CustomTooltip
                    lentLabel={t('charts.lent')}
                    recoveredLabel={t('charts.recovered')}
                  />
                }
              />
              {showLent && (
                <Area
                  type="monotone"
                  dataKey="lent"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#lentGradient)"
                />
              )}
              {showRecovered && (
                <Area
                  type="monotone"
                  dataKey="recovered"
                  stroke="var(--success)"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#recoveredGradient)"
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
