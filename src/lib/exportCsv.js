/**
 * Exports an array of loan records to a downloadable CSV file.
 */
export function exportLoansToCsv(loans, filename = 'pocketpromise-loans.csv') {
  if (!Array.isArray(loans) || loans.length === 0) return false;

  const headers = ['Debtor', 'Amount (INR)', 'Due Date', 'Status', 'Phone', 'Email', 'Notes', 'Created At', 'Settled At'];
  const escapeCell = (val) => {
    const str = String(val ?? '').replaceAll('"', '""');
    return `"${str}"`;
  };

  const rows = loans.map((l) => [
    l.debtor || l.borrowerName || '',
    Number(l.amount || 0),
    l.dueDate || l.promiseDate || '',
    l.status || '',
    l.phone || l.borrowerPhone || '',
    l.email || l.borrowerEmail || '',
    l.notes || '',
    l.createdAt || '',
    l.repaidAt || l.paidAt || '',
  ]);

  const csvContent = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

