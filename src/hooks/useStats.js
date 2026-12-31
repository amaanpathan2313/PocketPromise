import { useMemo } from 'react';

/**
 * Computes summary statistics from active and paid loans safely.
 */
export function useStats(activeLoans = [], paidLoans = []) {
  return useMemo(() => {
    const now = new Date();
    const totalLent =
      activeLoans.reduce((sum, l) => sum + Number(l.amount || 0), 0) +
      paidLoans.reduce((sum, l) => sum + Number(l.amount || 0), 0);

    const totalReceived = paidLoans.reduce(
      (sum, l) => sum + Number(l.amount || 0),
      0
    );

    const outstanding = activeLoans.reduce(
      (sum, l) => sum + Number(l.amount || 0),
      0
    );

    const overdueCount = activeLoans.filter(
      (l) => l.status === 'overdue' || (l.dueDate && new Date(l.dueDate) < now)
    ).length;

    const allLoans = [...activeLoans, ...paidLoans];
    const uniqueBorrowers = new Set(
      allLoans
        .map((l) => (l.borrowerName || l.debtor || '').trim().toLowerCase())
        .filter(Boolean)
    ).size;

    return {
      totalLent,
      totalReceived,
      outstanding,
      overdueCount,
      totalBorrowers: uniqueBorrowers,
      activeCount: activeLoans.length,
      paidCount: paidLoans.length,
    };
  }, [activeLoans, paidLoans]);
}
