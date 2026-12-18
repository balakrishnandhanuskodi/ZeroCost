import { Expense } from './expensesService'

interface ExportData {
  date: string
  source: string
  category: string
  description: string
  amount: number
  balance: number
  type: 'income' | 'expense' | 'emi'
}

export async function generateExcelExport(
  data: ExportData[],
  monthName: string,
  openingBalance: number,
  closingBalance: number
) {
  // Build CSV-like string for Excel (using xlsx would require npm package)
  let csv = 'Date,Source,Category,Description,Amount (₹),Balance (₹),Type\n'

  data.forEach(item => {
    csv += `${item.date},"${item.source}","${item.category}","${item.description}",${item.amount},${item.balance},"${item.type}"\n`
  })

  // Create blob and download
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)

  link.setAttribute('href', url)
  link.setAttribute('download', `ZeroCost-Report-${monthName.replace(' ', '_')}.csv`)
  link.style.visibility = 'hidden'

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export async function generatePDFExport(
  data: ExportData[],
  monthName: string,
  openingBalance: number,
  closingBalance: number,
  totalIncome: number,
  totalExpenses: number,
  totalEMI: number,
  userName: string,
  loans: any[] = [],
  chronoTransactions: any[] = [] // Complete chronological transaction list
) {
  // Create a premium bank-style HTML that can be printed to PDF
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>ZeroCost Report - ${monthName}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          padding: 15px;
          background: #f5f5f5;
          font-size: 11px;
          font-variant-numeric: tabular-nums;
        }
        .container { max-width: 900px; margin: 0 auto; background: white; padding: 25px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }

        /* Header */
        .header { display: flex; justify-content: space-between; align-items: start; margin-bottom: 20px; border-bottom: 3px solid #10b981; padding-bottom: 15px; }
        .logo { font-size: 22px; font-weight: bold; color: #10b981; }
        .subtitle { font-size: 10px; color: #666; margin-top: 3px; }
        .period { text-align: right; }
        .period-title { font-size: 10px; color: #666; }
        .period-value { font-size: 16px; font-weight: bold; color: #333; margin-top: 3px; }
        .user-info { font-size: 10px; color: #999; margin-top: 5px; }

        /* Summary Section */
        .summary { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 12px; margin-bottom: 20px; }
        .summary-card { padding: 12px; border-radius: 6px; border-left: 3px solid #10b981; }
        .summary-card.income { border-left-color: #10b981; background: #f0fdf4; }
        .summary-card.expense { border-left-color: #f97316; background: #fef3c7; }
        .summary-card.emi { border-left-color: #ef4444; background: #fee2e2; }
        .summary-card.balance { border-left-color: #3b82f6; background: #eff6ff; }
        .summary-label { font-size: 9px; font-weight: 600; color: #666; text-transform: uppercase; margin-bottom: 6px; }
        .summary-value {
          font-size: 14px;
          font-weight: 600;
          color: #333;
          font-variant-numeric: tabular-nums;
        }

        /* SOA Table */
        .soa-section { margin-bottom: 20px; }
        .soa-title { font-size: 12px; font-weight: bold; color: #333; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb; }
        .soa-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 15px;
          font-variant-numeric: tabular-nums;
        }
        .soa-table tr { border-bottom: 1px solid #e5e7eb; }
        .soa-table td {
          padding: 8px;
          font-size: 11px;
          font-variant-numeric: tabular-nums;
        }
        .soa-table .label { font-weight: 600; color: #333; width: 40%; }
        .soa-table .amount {
          text-align: right;
          color: #333;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .soa-table .opening { background: #f3f4f6; }
        .soa-table .income-row { background: #f0fdf4; }
        .soa-table .expense-row { background: #fef3c7; }
        .soa-table .emi-row { background: #fee2e2; }
        .soa-table .closing { background: #eff6ff; font-weight: bold; }

        /* Loans Section */
        .loans-section { margin-bottom: 20px; margin-top: 20px; }
        .loans-title { font-size: 12px; font-weight: bold; color: #333; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb; }
        .loans-table {
          width: 100%;
          border-collapse: collapse;
          font-variant-numeric: tabular-nums;
        }
        .loans-table tr { border-bottom: 1px solid #e5e7eb; }
        .loans-table th {
          padding: 8px;
          text-align: left;
          font-size: 10px;
          font-weight: 600;
          background: #f3f4f6;
          border-bottom: 2px solid #e5e7eb;
          font-variant-numeric: tabular-nums;
        }
        .loans-table td {
          padding: 8px;
          font-size: 10px;
          font-variant-numeric: tabular-nums;
        }
        .loans-table .amount {
          text-align: right;
          font-variant-numeric: tabular-nums;
        }

        /* Transactions Table */
        .table-section { margin-top: 20px; }
        .table-title { font-size: 12px; font-weight: bold; color: #333; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb; }
        .data-table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
        .data-table thead { background: #f3f4f6; }
        .data-table th {
          padding: 8px;
          text-align: left;
          font-size: 10px;
          font-weight: 600;
          color: #333;
          border-bottom: 2px solid #e5e7eb;
          font-variant-numeric: tabular-nums;
        }
        .data-table td {
          padding: 8px;
          font-size: 10px;
          color: #333;
          border-bottom: 1px solid #e5e7eb;
          font-variant-numeric: tabular-nums;
        }
        .data-table .amount {
          text-align: right;
          font-weight: 500;
          font-variant-numeric: tabular-nums;
        }
        .data-table .balance {
          text-align: right;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .data-table tr:nth-child(even) { background: #f9fafb; }

        /* Type Badges */
        .type-income { color: #10b981; font-weight: 600; }
        .type-expense { color: #f97316; font-weight: 600; }
        .type-emi { color: #ef4444; font-weight: 600; }

        /* Footer */
        .footer { margin-top: 25px; padding-top: 15px; border-top: 1px solid #e5e7eb; font-size: 9px; color: #999; text-align: center; }

        @media print {
          body { background: white; }
          .container { box-shadow: none; }
          .summary { page-break-inside: avoid; }
          .soa-section { page-break-inside: avoid; }
          .table-section { page-break-inside: avoid; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- Header -->
        <div class="header">
          <div>
            <div class="logo">ZeroCost</div>
            <div class="subtitle">Financial Hub - Monthly Report</div>
          </div>
          <div class="period">
            <div class="period-title">Report Period</div>
            <div class="period-value">${monthName}</div>
            <div class="user-info">Generated on ${new Date().toLocaleDateString('en-IN')}</div>
            <div class="user-info">${userName}</div>
          </div>
        </div>

        <!-- Summary Cards -->
        <div class="summary">
          <div class="summary-card income">
            <div class="summary-label">Total Income</div>
            <div class="summary-value">₹${totalIncome.toLocaleString('en-IN')}</div>
          </div>
          <div class="summary-card expense">
            <div class="summary-label">Total Expenses</div>
            <div class="summary-value">₹${totalExpenses.toLocaleString('en-IN')}</div>
          </div>
          <div class="summary-card emi">
            <div class="summary-label">Loan EMI</div>
            <div class="summary-value">₹${totalEMI.toLocaleString('en-IN')}</div>
          </div>
          <div class="summary-card balance">
            <div class="summary-label">Closing Balance</div>
            <div class="summary-value">₹${closingBalance.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <!-- SOA Table -->
        <div class="soa-section">
          <div class="soa-title">Statement of Account</div>
          <table class="soa-table">
            <tr class="opening">
              <td class="label">Opening Balance</td>
              <td class="amount">₹${openingBalance.toLocaleString('en-IN')}</td>
            </tr>
            <tr class="income-row">
              <td class="label">Add: Monthly Income</td>
              <td class="amount">₹${totalIncome.toLocaleString('en-IN')}</td>
            </tr>
            <tr class="expense-row">
              <td class="label">Less: Total Expenses</td>
              <td class="amount">(₹${totalExpenses.toLocaleString('en-IN')})</td>
            </tr>
            <tr class="emi-row">
              <td class="label">Less: Loan EMI</td>
              <td class="amount">(₹${totalEMI.toLocaleString('en-IN')})</td>
            </tr>
            <tr class="closing">
              <td class="label">Closing Balance</td>
              <td class="amount">₹${closingBalance.toLocaleString('en-IN')}</td>
            </tr>
          </table>
        </div>

        <!-- Loans Section -->
        ${loans.length > 0 ? `
        <div class="loans-section">
          <div class="loans-title">Active Loans</div>
          <table class="loans-table">
            <thead>
              <tr>
                <th>Loan Type</th>
                <th>Amount (₹)</th>
                <th>EMI (₹)</th>
                <th>Start Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${loans.map(loan => `
                <tr>
                  <td>${loan.name || 'Loan'}</td>
                  <td class="amount">${(loan.total_amount || 0).toLocaleString('en-IN')}</td>
                  <td class="amount">${(loan.emi_amount || 0).toLocaleString('en-IN')}</td>
                  <td>${new Date(loan.start_date).toLocaleDateString('en-IN')}</td>
                  <td>${loan.status || 'Active'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        <!-- Chronological Statement of Account -->
        <div class="table-section">
          <div class="table-title">Statement of Account - Detailed Transactions</div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Day</th>
                <th>Type</th>
                <th>Description</th>
                <th class="amount">Cr. (₹)</th>
                <th class="amount">Dr. (₹)</th>
                <th class="balance">Balance (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${chronoTransactions.length > 0 ? chronoTransactions.map(txn => `
                <tr ${txn['Type'] === 'OPENING' ? 'style="background: #f3f4f6; font-weight: 600;"' : txn['Type'] === 'INCOME' ? 'style="background: #f0fdf4;"' : txn['Type'] === 'EXPENSE' ? 'style="background: #fef3c7;"' : txn['Type'] === 'EMI' ? 'style="background: #fee2e2;"' : txn['Type'] === 'CLOSING' ? 'style="background: #eff6ff; font-weight: 600;"' : ''}>
                  <td>${txn['Date']}</td>
                  <td>${txn['Day']}</td>
                  <td><span style="font-weight: 600; font-size: 9px;">${txn['Type']}</span></td>
                  <td>${txn['Description'].substring(0, 35)}${txn['Description'].length > 35 ? '...' : ''}</td>
                  <td class="amount">${txn['Cr. (₹)'] !== '-' ? '₹' + (typeof txn['Cr. (₹)'] === 'number' ? txn['Cr. (₹)'].toLocaleString('en-IN') : txn['Cr. (₹)']) : '-'}</td>
                  <td class="amount">${txn['Dr. (₹)'] !== '-' ? '₹' + (typeof txn['Dr. (₹)'] === 'number' ? txn['Dr. (₹)'].toLocaleString('en-IN') : txn['Dr. (₹)']) : '-'}</td>
                  <td class="balance">₹${(typeof txn['Balance (₹)'] === 'number' ? txn['Balance (₹)'].toLocaleString('en-IN') : txn['Balance (₹)'])}</td>
                </tr>
              `).join('') : `<tr><td colspan="7" style="text-align: center; padding: 16px; color: #999;">No transactions</td></tr>`}
            </tbody>
          </table>
        </div>

        <!-- Footer -->
        <div class="footer">
          <p>This report was generated by ZeroCost Financial Hub</p>
          <p>Keep track of your finances with confidence</p>
        </div>
      </div>

      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `

  const blob = new Blob([htmlContent], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `ZeroCost-Report-${monthName.replace(' ', '_')}.html`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
