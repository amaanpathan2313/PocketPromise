import MetricCards from '../components/dashboard/MetricCards';
import CashFlowChart from '../components/dashboard/CashFlowChart';
import RepaymentStatusChart from '../components/dashboard/RepaymentStatusChart';
import ReliabilityBarChart from '../components/dashboard/ReliabilityBarChart';
import DebtsTable from '../components/dashboard/DebtsTable';
import { usePocketPromise } from '../context/PocketPromiseContext';

export default function DashboardPage() {
  const { activeTab, setActiveTab } = usePocketPromise();

  const showCharts = activeTab === 'dashboard' || activeTab === 'analytics';
  const showTable = activeTab !== 'analytics';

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
            Filtered view:{' '}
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
            ← Back to Overview
          </button>
        </div>
      )}

      {/* 1. Portfolio Summary Metrics */}
      <MetricCards />

      {/* 2. Analytics Row */}
      {showCharts && (
        <div
          style={{
            display: 'grid',
            gap: '20px',
          }}
          className="grid-cols-1 lg:grid-cols-[1.6fr_1fr]"
        >
          <CashFlowChart />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <RepaymentStatusChart />
            <ReliabilityBarChart />
          </div>
        </div>
      )}

      {/* 3. Main Loans & Reminders Table */}
      {showTable && <DebtsTable />}
    </div>
  );
}
