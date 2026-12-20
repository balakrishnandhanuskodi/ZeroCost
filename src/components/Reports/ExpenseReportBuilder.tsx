import { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import { Expense } from '../../lib/expensesService'
import { generateDateRangeReport, formatCurrency } from '../../lib/reportService'
import { generatePDFExport } from '../../lib/reportExportService'
import { Download, ChevronDown, FileText } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

interface ExpenseReportBuilderProps {
  expenses: Expense[]
  loans: any[]
  isLoading: boolean
}

type DateRangeType = 'this-month' | 'last-3-months' | 'last-6-months' | 'this-year' | 'custom'

export default function ExpenseReportBuilder({ expenses, loans, isLoading }: ExpenseReportBuilderProps) {
  const { user } = useAuth()
  const [rangeType, setRangeType] = useState<DateRangeType>('this-month')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const today = new Date()
    const start = new Date()

    switch (rangeType) {
      case 'this-month':
        start.setDate(1)
        break
      case 'last-3-months':
        start.setMonth(start.getMonth() - 3)
        break
      case 'last-6-months':
        start.setMonth(start.getMonth() - 6)
        break
      case 'this-year':
        start.setMonth(0)
        start.setDate(1)
        break
      case 'custom':
        return // Don't update if custom
    }

    setStartDate(start.toISOString().split('T')[0])
    setEndDate(today.toISOString().split('T')[0])
  }, [rangeType])

  const report = generateDateRangeReport(expenses, startDate || '2020-01-01', endDate || '2050-12-31')

  const calculateLoanEMI = (startDt: string, endDt: string): number => {
    let totalEMI = 0
    const start = new Date(startDt)
    const end = new Date(endDt)

    loans.forEach((loan: any) => {
      if (!loan.emi_amount || !loan.start_date) return

      const loanStart = new Date(loan.start_date)
      const loanEnd = loan.end_date ? new Date(loan.end_date) : new Date('2099-12-31')

      // Check if loan period overlaps with report period
      if (loanStart <= end && loanEnd >= start) {
        // Calculate number of EMI payments in the period
        const monthsStart = start.getFullYear() * 12 + start.getMonth()
        const monthsEnd = end.getFullYear() * 12 + end.getMonth()
        const months = monthsEnd - monthsStart + 1
        totalEMI += (loan.emi_amount || 0) * months
      }
    })
    return totalEMI
  }

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    const filteredExpenses = expenses.filter(e => e.date >= startDate && e.date <= endDate)
    const monthName = new Date(startDate).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

    if (format === 'csv') {
      let csv = 'Date,Category,Description,Amount\n'
      filteredExpenses.forEach(e => {
        csv += `${e.date},${e.category},"${e.description}",${e.amount}\n`
      })
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ZeroCost-Expenses-${startDate}-to-${endDate}.csv`
      a.click()
    } else if (format === 'excel') {
      // Fetch income and prepare complete transaction data for Excel
      const { data: incomeData } = await supabase
        .from('income')
        .select('*')
        .eq('user_id', user?.id)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: true })

      const incomeEntries = incomeData || []
      const totalIncome = incomeEntries.reduce((sum: number, item: any) => sum + (item.amount || 0), 0)

      // Calculate total EMI
      let totalEMI = 0
      loans.forEach((loan: any) => {
        if (!loan.emi_amount || !loan.start_date) return
        const loanStart = new Date(loan.start_date)
        const loanEnd = loan.end_date ? new Date(loan.end_date) : new Date('2099-12-31')
        const start = new Date(startDate)
        const end = new Date(endDate)
        if (loanStart <= end && loanEnd >= start) {
          totalEMI += loan.emi_amount || 0
        }
      })

      // Build complete transaction list with all entries sorted by date
      const allTransactions: any[] = []
      let runningBalance = 0

      // Add Opening Balance
      allTransactions.push({
        'Date': '-',
        'Day': '-',
        'Type': 'OPENING',
        'Description': 'Opening Balance',
        'Cr. (₹)': '-',
        'Dr. (₹)': '-',
        'Balance (₹)': 0
      })

      // Create unified transaction list
      const allTxns: any[] = []

      // Add Income entries with full description
      incomeEntries.forEach((income: any) => {
        allTxns.push({
          date: income.date,
          type: 'INCOME',
          source: income.source || income.name || 'Income',
          description: income.description || (income.source || income.name || 'Income'),
          amount: income.amount || 0
        })
      })

      // Add Expense entries
      filteredExpenses.forEach(exp => {
        allTxns.push({
          date: exp.date,
          type: 'EXPENSE',
          source: `${exp.category} - ${exp.description}`,
          amount: exp.amount
        })
      })

      // Add EMI entries
      loans
        .filter(loan => loan.status === 'active' && (loan.emi_amount || 0) > 0)
        .forEach((loan: any, idx: number) => {
          const year = startDate.substring(0, 4)
          const month = startDate.substring(5, 7)
          const payDate = Math.min(loan.monthly_payment_date || 4, new Date(parseInt(year), parseInt(month), 0).getDate())
          const emiDate = `${year}-${month}-${payDate.toString().padStart(2, '0')}`
          const loanName = loan.lender_name && loan.lender_name.trim() ? loan.lender_name : `Loan ${idx + 1}`
          const principal = loan.principal || 0
          const principalStr = principal > 0 ? ` (₹${principal.toLocaleString('en-IN')})` : ''

          // Calculate EMI number
          const totalEMIs = loan.emi_amount ? Math.ceil(principal / loan.emi_amount) : 0
          let currentEMI = 1
          if (loan.start_date) {
            const startMonth = new Date(loan.start_date)
            const currentMonth = new Date(emiDate)
            currentEMI = Math.max(1, (currentMonth.getFullYear() - startMonth.getFullYear()) * 12 +
                                      (currentMonth.getMonth() - startMonth.getMonth()) + 1)
          }
          const emiStr = totalEMIs > 0 ? ` (${currentEMI}/${totalEMIs})` : ''

          allTxns.push({
            date: emiDate,
            type: 'EMI',
            source: `${loanName}${principalStr} - EMI${emiStr}`,
            description: `${loanName}${principalStr} EMI${emiStr}`,
            amount: loan.emi_amount || 0
          })
        })

      // Sort all transactions by date
      allTxns.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

      // Add transactions to sheet with running balance
      allTxns.forEach(txn => {
        const date = new Date(txn.date)
        const day = date.toLocaleDateString('en-IN', { weekday: 'short' })

        if (txn.type === 'INCOME') {
          runningBalance += txn.amount
          allTransactions.push({
            'Date': txn.date,
            'Day': day,
            'Type': 'INCOME',
            'Description': txn.description || txn.source,
            'Cr. (₹)': txn.amount,
            'Dr. (₹)': '-',
            'Balance (₹)': runningBalance
          })
        } else if (txn.type === 'EXPENSE') {
          runningBalance -= txn.amount
          allTransactions.push({
            'Date': txn.date,
            'Day': day,
            'Type': 'EXPENSE',
            'Description': txn.source,
            'Cr. (₹)': '-',
            'Dr. (₹)': txn.amount,
            'Balance (₹)': runningBalance
          })
        } else if (txn.type === 'EMI') {
          runningBalance -= txn.amount
          allTransactions.push({
            'Date': txn.date,
            'Day': day,
            'Type': 'EMI',
            'Description': txn.source,
            'Cr. (₹)': '-',
            'Dr. (₹)': txn.amount,
            'Balance (₹)': runningBalance
          })
        }
      })

      // Add Closing Balance
      allTransactions.push({
        'Date': '-',
        'Day': '-',
        'Type': 'CLOSING',
        'Description': 'Closing Balance',
        'Cr. (₹)': '-',
        'Dr. (₹)': '-',
        'Balance (₹)': runningBalance
      })

      // Add Summary section
      allTransactions.push({})
      allTransactions.push({
        'Date': 'SUMMARY',
        'Description': ''
      })
      allTransactions.push({
        'Date': 'Total Income',
        'Balance (₹)': totalIncome
      })
      allTransactions.push({
        'Date': 'Total Expenses',
        'Balance (₹)': report.totalExpenses
      })
      allTransactions.push({
        'Date': 'Total EMI',
        'Balance (₹)': totalEMI
      })
      allTransactions.push({
        'Date': 'Net Balance',
        'Balance (₹)': runningBalance
      })

      // Create workbook with proper styling
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.json_to_sheet(allTransactions)

      // Set column widths
      ws['!cols'] = [
        { wch: 12 },
        { wch: 8 },
        { wch: 12 },
        { wch: 30 },
        { wch: 15 },
        { wch: 15 },
        { wch: 15 }
      ]

      XLSX.utils.book_append_sheet(wb, ws, 'Statement of Account')
      XLSX.writeFile(wb, `ZeroCost-SOA-${startDate}-to-${endDate}.xlsx`)
    } else if (format === 'pdf') {
      setExporting(true)
      try {
        // Fetch income for the period with full details
        const { data: incomeData } = await supabase
          .from('income')
          .select('*')
          .eq('user_id', user?.id)
          .gte('date', startDate)
          .lte('date', endDate)
          .order('date', { ascending: true })

        const totalIncome = (incomeData || []).reduce((sum: number, item: any) => sum + (item.amount || 0), 0)

        // Calculate total EMI from individual loans
        let totalEMI = 0
        loans.forEach((loan: any) => {
          if (!loan.emi_amount || !loan.start_date) return
          const loanStart = new Date(loan.start_date)
          const loanEnd = loan.end_date ? new Date(loan.end_date) : new Date('2099-12-31')
          const start = new Date(startDate)
          const end = new Date(endDate)
          if (loanStart <= end && loanEnd >= start) {
            totalEMI += loan.emi_amount || 0
          }
        })

        // Calculate closing balance: 0 + income - expenses - emi
        const closingBalance = totalIncome - report.totalExpenses - totalEMI

        // Convert expenses to PDF export format with running balance
        // Include income as first transaction, then expenses
        const exportData: any[] = []
        let runningBalance = 0

        // Add income entry at the start
        if (totalIncome > 0) {
          runningBalance = totalIncome
          exportData.push({
            date: startDate,
            source: 'Income',
            category: 'Salary',
            description: 'Monthly Income',
            amount: totalIncome,
            balance: runningBalance,
            type: 'income'
          })
        }

        // Add expenses sorted by date
        filteredExpenses
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .forEach((exp) => {
            exportData.push({
              date: exp.date,
              source: 'Expense',
              category: exp.category,
              description: exp.description,
              amount: exp.amount,
              balance: 0, // Will be recalculated after sorting
              type: 'expense'
            })
          })

        // Add individual loan EMI entries for each active loan
        const startDateObj = new Date(startDate)
        const endDateObj = new Date(endDate)

        loans.forEach((loan: any) => {
          if (!loan.emi_amount || !loan.start_date) return

          const loanStart = new Date(loan.start_date)
          const loanEnd = loan.end_date ? new Date(loan.end_date) : new Date('2099-12-31')

          // Check if loan is active in this period
          if (loanStart <= endDateObj && loanEnd >= startDateObj) {
            // Generate EMI entry for the month (assume it's due on the start date of each month)
            const emiDate = new Date(startDateObj.getFullYear(), startDateObj.getMonth(), loanStart.getDate())

            if (emiDate >= startDateObj && emiDate <= endDateObj) {
              exportData.push({
                date: emiDate.toISOString().split('T')[0],
                source: 'Loan',
                category: loan.name || 'Loan',
                description: `${loan.name || 'Loan'} EMI`,
                amount: loan.emi_amount || 0,
                balance: 0, // Will be recalculated after sorting
                type: 'emi'
              })
            }
          }
        })

        // Sort all entries by date
        exportData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

        // Recalculate balances after sorting
        runningBalance = totalIncome
        exportData.forEach((item) => {
          if (item.type === 'expense' || item.type === 'emi') {
            runningBalance -= item.amount
          }
          item.balance = runningBalance
        })

        // Build chronological transaction list for PDF
        const pdfTransactions: any[] = []
        let pdfBalance = 0

        // Opening Balance
        pdfTransactions.push({
          'Date': '-',
          'Day': '-',
          'Type': 'OPENING',
          'Description': 'Opening Balance',
          'Cr. (₹)': '-',
          'Dr. (₹)': '-',
          'Balance (₹)': 0
        })

        // Build unified list
        const pdfAllTxns: any[] = []

        incomeData?.forEach((income: any) => {
          pdfAllTxns.push({
            date: income.date,
            type: 'INCOME',
            desc: income.description || (income.source || income.name || 'Income'),
            amount: income.amount || 0
          })
        })

        filteredExpenses.forEach(exp => {
          pdfAllTxns.push({
            date: exp.date,
            type: 'EXPENSE',
            desc: `${exp.category} - ${exp.description}`,
            amount: exp.amount
          })
        })

        loans.filter(l => l.status === 'active' && (l.emi_amount || 0) > 0).forEach((loan: any, idx: number) => {
          const year = startDate.substring(0, 4)
          const month = startDate.substring(5, 7)
          const payDate = Math.min(loan.monthly_payment_date || 4, new Date(parseInt(year), parseInt(month), 0).getDate())
          const emiDate = `${year}-${month}-${payDate.toString().padStart(2, '0')}`
          const loanName = loan.lender_name && loan.lender_name.trim() ? loan.lender_name : `Loan ${idx + 1}`
          const principal = loan.principal || 0
          const principalStr = principal > 0 ? ` (₹${principal.toLocaleString('en-IN')})` : ''

          // Calculate EMI number
          const totalEMIs = loan.emi_amount ? Math.ceil(principal / loan.emi_amount) : 0
          let currentEMI = 1
          if (loan.start_date) {
            const startMonth = new Date(loan.start_date)
            const currentMonth = new Date(emiDate)
            currentEMI = Math.max(1, (currentMonth.getFullYear() - startMonth.getFullYear()) * 12 +
                                      (currentMonth.getMonth() - startMonth.getMonth()) + 1)
          }
          const emiStr = totalEMIs > 0 ? ` (${currentEMI}/${totalEMIs})` : ''

          pdfAllTxns.push({
            date: emiDate,
            type: 'EMI',
            desc: `${loanName}${principalStr} - EMI${emiStr}`,
            amount: loan.emi_amount || 0
          })
        })

        // Sort by date
        pdfAllTxns.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

        // Add to PDF transactions with running balance
        pdfAllTxns.forEach(txn => {
          const date = new Date(txn.date)
          const day = date.toLocaleDateString('en-IN', { weekday: 'short' })

          if (txn.type === 'INCOME') {
            pdfBalance += txn.amount
            pdfTransactions.push({
              'Date': txn.date,
              'Day': day,
              'Type': 'INCOME',
              'Description': txn.desc,
              'Cr. (₹)': txn.amount,
              'Dr. (₹)': '-',
              'Balance (₹)': pdfBalance
            })
          } else {
            pdfBalance -= txn.amount
            pdfTransactions.push({
              'Date': txn.date,
              'Day': day,
              'Type': txn.type,
              'Description': txn.desc,
              'Cr. (₹)': '-',
              'Dr. (₹)': txn.amount,
              'Balance (₹)': pdfBalance
            })
          }
        })

        // Closing Balance
        pdfTransactions.push({
          'Date': '-',
          'Day': '-',
          'Type': 'CLOSING',
          'Description': 'Closing Balance',
          'Cr. (₹)': '-',
          'Dr. (₹)': '-',
          'Balance (₹)': pdfBalance
        })

        generatePDFExport(
          exportData,
          monthName,
          0,
          closingBalance,
          totalIncome,
          report.totalExpenses,
          totalEMI,
          user?.name || 'User',
          loans.filter(loan => {
            const loanStart = new Date(loan.start_date)
            const loanEnd = loan.end_date ? new Date(loan.end_date) : new Date('2099-12-31')
            const start = new Date(startDate)
            const end = new Date(endDate)
            return loanStart <= end && loanEnd >= start
          }),
          pdfTransactions
        )
      } catch (err) {
        console.error('PDF export failed:', err)
      } finally {
        setExporting(false)
      }
    }
  }

  if (isLoading) {
    return (
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-8 text-center">
        <div className="w-8 h-8 rounded-full bg-[var(--muted)] mx-auto mb-2 animate-pulse" />
        <p className="text-sm text-[var(--muted-foreground)]">Loading expenses...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-semibold text-[var(--foreground)]">Expense Report</h2>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            {new Date(startDate).toLocaleDateString('en-IN')} to {new Date(endDate).toLocaleDateString('en-IN')}
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-2">
          <div className="relative">
            <select
              value={rangeType}
              onChange={(e) => setRangeType(e.target.value as DateRangeType)}
              className="px-3 py-2 rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm font-medium appearance-none cursor-pointer pr-8"
            >
              <option value="this-month">This Month</option>
              <option value="last-3-months">Last 3 Months</option>
              <option value="last-6-months">Last 6 Months</option>
              <option value="this-year">This Year</option>
              <option value="custom">Custom Range</option>
            </select>
            <ChevronDown size={16} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] pointer-events-none" />
          </div>

          {rangeType === 'custom' && (
            <div className="flex gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm"
              />
            </div>
          )}

          <button
            onClick={() => handleExport('csv')}
            className="flex items-center gap-2 px-3 py-2 rounded border border-[var(--border)] text-[var(--foreground)] text-sm font-medium hover:bg-[var(--muted)] transition-colors"
          >
            <Download size={14} />
            CSV
          </button>

          <button
            onClick={() => handleExport('excel')}
            className="flex items-center gap-2 px-3 py-2 rounded border border-[var(--border)] text-[var(--foreground)] text-sm font-medium hover:bg-[var(--muted)] transition-colors"
          >
            <Download size={14} />
            Excel
          </button>

          <button
            onClick={() => handleExport('pdf')}
            disabled={exporting}
            className="flex items-center gap-2 px-3 py-2 rounded bg-[var(--primary)] text-white text-sm font-medium hover:opacity-80 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileText size={14} />
            {exporting ? 'Exporting...' : 'PDF'}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
          <div className="text-xs font-semibold text-[var(--muted-foreground)] uppercase mb-1">Total Expenses</div>
          <div className="text-2xl font-bold text-[var(--primary)]">{formatCurrency(report.totalExpenses, true)}</div>
          <div className="text-xs text-[var(--muted-foreground)] mt-1">{report.transactionCount} transactions</div>
        </div>

        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
          <div className="text-xs font-semibold text-[var(--muted-foreground)] uppercase mb-1">Daily Average</div>
          <div className="text-2xl font-bold text-[var(--foreground)]">{formatCurrency(report.dailyAverage)}</div>
          <div className="text-xs text-[var(--muted-foreground)] mt-1">per day</div>
        </div>

        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
          <div className="text-xs font-semibold text-[var(--muted-foreground)] uppercase mb-1">Top Category</div>
          <div className="text-2xl font-bold text-[var(--foreground)]">{report.topCategories[0]?.name || 'N/A'}</div>
          <div className="text-xs text-[var(--muted-foreground)] mt-1">{formatCurrency(report.topCategories[0]?.amount || 0, true)}</div>
        </div>

        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
          <div className="text-xs font-semibold text-[var(--muted-foreground)] uppercase mb-1">Avg Transaction</div>
          <div className="text-2xl font-bold text-[var(--foreground)]">
            {formatCurrency(report.transactionCount > 0 ? report.totalExpenses / report.transactionCount : 0)}
          </div>
          <div className="text-xs text-[var(--muted-foreground)] mt-1">per transaction</div>
        </div>
      </div>

      {/* Empty State */}
      {report.transactionCount === 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-12 text-center">
          <div className="text-[var(--muted-foreground)]">No expenses found in this period.</div>
        </div>
      )}
    </div>
  )
}
