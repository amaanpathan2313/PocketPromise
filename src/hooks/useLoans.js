import { usePocketPromise } from '../context/PocketPromiseContext';

/**
 * Hook for CRUD operations on loans, bridging to PocketPromiseContext & Firebase Realtime Database.
 */
export function useLoans() {
  const { allLoans, addLoan, markAsRepaid } = usePocketPromise();

  const activeLoans = (allLoans || []).filter(
    (l) => l.status !== 'Repaid' && l.statusType !== 'repaid'
  );

  const paidLoans = (allLoans || []).filter(
    (l) => l.status === 'Repaid' || l.statusType === 'repaid'
  );

  return {
    activeLoans,
    paidLoans,
    loading: false,
    addLoan,
    markAsPaid: markAsRepaid,
  };
}
