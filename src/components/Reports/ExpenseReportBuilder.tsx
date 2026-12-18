import { useState, useEffect } from 'react'
import { Expense } from '../../lib/expensesService'
import { generateDateRangeReport, formatCurrency } from '../../lib/reportService'
import { generatePDFExport } from '../../lib/reportExportService'
import CategoryBreakdown from './CategoryBreakdown'
import TrendChart from './TrendChart'
import { Download, ChevronDown, FileText } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

interface ExpenseReportBuilderProps {
  expenses: Expense[]
  isLoading: boolean
}

type DateRangeType = 'this-month' | 'last-3-months' | 'last-6-months' | 'this-year' | 'custom'

export default function ExpenseReportBuilder({ expenses, isLoading }: ExpenseReportBuilderProps) {
  const { user } = useAuth()
  const [rangeType, setRangeType] = useState<DateRangeType>('this-month')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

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

  const handleExport = (format: 'csv' | 'excel' | 'pdf') => {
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
      // Excel export with date-wise summary
      let csv = 'Date,Day,Category,Description,Amount (₹),Running Balance (₹)\n'
      let balance = 0
      filteredExpenses.forEach(e => {
        balance -= e.amount
        const date = new Date(e.date)
        const day = date.toLocaleDateString('en-IN', { weekday: 'short' })
        csv += `${e.date},${day},"${e.category}","${e.description}",${e.amount},${balance}\n`
      })

      // Add summary at the end
      csv += `\n\n"SUMMARY",,,""\n`
      csv += `"Total Expenses",,"","₹${report.totalExpenses.toLocaleString('en-IN')}"\n`
      csv += `"Total Transactions",,"","${report.transactionCount}"\n`
      csv += `"Daily Average",,"","₹${report.dailyAverage.toLocaleString('en-IN')}"\n`
      csv += `"Top Category",,"","${report.topCategories[0]?.name || 'N/A'}: ₹${report.topCategories[0]?.amount.toLocaleString('en-IN') || '0'}"\n`

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `ZeroCost-DetailedReport-${startDate}-to-${endDate}.xlsx.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } else if (format === 'pdf') {
      // Convert expenses to PDF export format
      const exportData = filteredExpenses.map((exp, idx) => ({
        date: exp.date,
        source: 'Expense',
        category: exp.category,
        description: exp.description,
        amount: exp.amount,
        balance: 0,
        type: 'expense' as const
      }))

      generatePDFExport(
        exportData,
        monthName,
        0,
        -report.totalExpenses,
        0,
        report.totalExpenses,
        0,
        user?.name || 'User'
      )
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
            className="flex items-center gap-2 px-3 py-2 rounded bg-[var(--primary)] text-white text-sm font-medium hover:opacity-80 transition-opacity"
          >
            <FileText size={14} />
            PDF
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

      {/* Charts */}
      <div className="space-y-6">
        <TrendChart dailyTrend={report.dailyTrend} />
        <CategoryBreakdown
          categoryBreakdown={report.categoryBreakdown}
          topCategories={report.topCategories}
        />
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
