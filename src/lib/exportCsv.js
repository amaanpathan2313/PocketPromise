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

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Generates a print-ready UTF-8 PDF report via hidden iframe (supports ₹ and Devanagari text).
 */
export function exportLoansToPdf(loans, reportTitle = 'PocketPromise — Loan Ledger') {
  if (!Array.isArray(loans) || loans.length === 0) return false;

  const totalAmount = loans.reduce((sum, l) => sum + Number(l.amount || 0), 0);
  const totalPaid = loans.reduce((sum, l) => {
    const isRepaid = l.status === 'Repaid' || l.statusType === 'repaid';
    return sum + (isRepaid ? Number(l.amount || 0) : Math.min(Number(l.amount || 0), Number(l.paidAmount || 0)));
  }, 0);
  const outstanding = Math.max(0, totalAmount - totalPaid);
  const generatedAt = new Date().toLocaleString('en-IN');

  const rowsHtml = loans
    .map((l) => {
      const name = escapeHtml(l.debtor || l.borrowerName || 'Borrower');
      const contact = escapeHtml(l.phone || l.borrowerPhone || l.email || l.borrowerEmail || '—');
      const amt = `₹${Number(l.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      const due = escapeHtml(l.dueDateDisplay || l.dueDate || l.promiseDate || '—');
      const status = escapeHtml(l.status || 'Active');
      const notes = escapeHtml(l.notes || '—');
      return `
        <tr>
          <td><strong>${name}</strong><div class="sub">${contact}</div></td>
          <td class="num">${amt}</td>
          <td>${due}</td>
          <td><span class="badge">${status}</span></td>
          <td class="notes">${notes}</td>
        </tr>
      `;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(reportTitle)}</title>
    <style>
      @page { size: A4; margin: 16mm; }
      * { box-sizing: border-box; }
      body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #111827; margin: 0; font-size: 12px; line-height: 1.45; }
      .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #e5e7eb; padding-bottom: 12px; margin-bottom: 16px; }
      .brand { font-size: 18px; font-weight: 700; color: #111827; }
      .brand span { color: #4f46e5; }
      .meta { font-size: 11px; color: #6b7280; text-align: right; }
      .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
      .stat { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; background: #f9fafb; }
      .stat-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #6b7280; }
      .stat-val { font-size: 15px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }
      table { width: 100%; border-collapse: collapse; }
      th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #6b7280; border-bottom: 1px solid #d1d5db; padding: 8px 6px; }
      th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
      td { border-bottom: 1px solid #f3f4f6; padding: 8px 6px; vertical-align: top; }
      .sub { font-size: 10px; color: #6b7280; margin-top: 2px; }
      .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; border: 1px solid #d1d5db; font-size: 10px; font-weight: 600; }
      .notes { color: #4b5563; max-width: 180px; }
    </style>
  </head>
  <body>
    <div class="header">
      <div>
        <div class="brand">Pocket<span>Promise</span></div>
        <div style="font-size: 12px; color: #4b5563; margin-top: 2px;">${escapeHtml(reportTitle)}</div>
      </div>
      <div class="meta">
        <div>Generated: ${escapeHtml(generatedAt)}</div>
        <div>Records: ${loans.length}</div>
      </div>
    </div>

    <div class="summary">
      <div class="stat">
        <div class="stat-label">Total Amount</div>
        <div class="stat-val">₹${totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Recovered</div>
        <div class="stat-val" style="color: #059669;">₹${totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Outstanding</div>
        <div class="stat-val" style="color: #d97706;">₹${outstanding.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Debtor</th>
          <th class="num">Amount</th>
          <th>Due Date</th>
          <th>Status</th>
          <th>Notes</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  iframe.setAttribute('aria-hidden', 'true');

  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return false;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1000);
  };

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  }, 150);

  return true;
}
