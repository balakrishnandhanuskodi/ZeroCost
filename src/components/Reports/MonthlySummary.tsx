import { useState, useEffect } from 'react'
import { Expense } from '../../lib/expensesService'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

interface MonthlySummaryProps {
  expenses: Expense[]
  selectedMonth: { year: number; month: number }
  loans?: any[]
}

export default function MonthlySummary({ expenses, selectedMonth, loans = [] }: MonthlySummaryProps) {
  const { user } = useAuth()
  const [monthlyIncome, setMonthlyIncome] = useState(0)
  const [incomeEntries, setIncomeEntries] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // Fetch individual income entries for selected month
  useEffect(() => {
    const loadMonthlyIncome = async () => {
      if (!user) return
      setIsLoading(true)
      try {
        const { data } = await supabase
          .from('income')
          .select('*')
          .eq('user_id', user.id)
          .gte('date', `${selectedMonth.year}-${String(selectedMonth.month).padStart(2, '0')}-01`)
          .lt('date', selectedMonth.month === 12
            ? `${selectedMonth.year + 1}-01-01`
            : `${selectedMonth.year}-${String(selectedMonth.month + 1).padStart(2, '0')}-01`)
          .order('date', { ascending: true })

        setIncomeEntries(data || [])
        const total = (data || []).reduce((sum, item) => sum + (item.amount || 0), 0)
        setMonthlyIncome(total)
      } catch (err) {
        console.error('Failed to load income:', err)
      } finally {
        setIsLoading(false)
      }
    }

    loadMonthlyIncome()
  }, [selectedMonth, user])

  // Calculate this month's expenses
  const monthExpenses = expenses.filter(exp => {
    const [expYear, expMonth] = exp.date.split('-').map(Number)
    return expYear === selectedMonth.year && expMonth === selectedMonth.month
  })

  const totalExpenses = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0)

  // Calculate this month's loan EMI
  const totalEMI = loans.reduce((sum, loan) => {
    if (loan.status !== 'active') return sum
    return sum + (loan.emi_amount || 0)
  }, 0)

  // SOA Calculation
  const openingBalance = 0
  const closingBalance = openingBalance + monthlyIncome - totalExpenses - totalEMI

  const monthName = new Date(selectedMonth.year, selectedMonth.month - 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })

  const isPositive = closingBalance >= 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--foreground)]">Monthly Statement of Account</h2>
          <p className="text-sm text-[var(--muted-foreground)]">{monthName}</p>
        </div>
      </div>

      {/* Detailed SOA Table */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[var(--muted)] border-b border-[var(--border)]">
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Description</th>
              <th className="px-4 py-3 text-left font-semibold">Type</th>
              <th className="px-4 py-3 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {/* Opening Balance */}
            <tr className="border-b border-[var(--border)] bg-blue-50 dark:bg-blue-950/30">
              <td className="px-4 py-3">-</td>
              <td className="px-4 py-3 font-semibold">Opening Balance</td>
              <td className="px-4 py-3"><span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">OPENING</span></td>
              <td className="px-4 py-3 text-right font-bold text-blue-600 dark:text-blue-400">₹{openingBalance.toLocaleString('en-IN')}</td>
            </tr>

            {/* Individual Income Entries */}
            {incomeEntries.length > 0 ? (
              incomeEntries.map((income, idx) => (
                <tr key={`income-${idx}`} className="border-b border-[var(--border)] bg-green-50 dark:bg-green-950/20">
                  <td className="px-4 py-3 text-sm">{income.date}</td>
                  <td className="px-4 py-3">{income.source || income.name || 'Income'}</td>
                  <td className="px-4 py-3"><span className="text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-2 py-1 rounded">INCOME</span></td>
                  <td className="px-4 py-3 text-right font-bold text-green-600 dark:text-green-400">₹{(income.amount || 0).toLocaleString('en-IN')}</td>
                </tr>
              ))
            ) : (
              <tr className="border-b border-[var(--border)] bg-green-50 dark:bg-green-950/20">
                <td className="px-4 py-3">-</td>
                <td className="px-4 py-3 font-semibold">Total Income</td>
                <td className="px-4 py-3"><span className="text-xs bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-2 py-1 rounded">INCOME</span></td>
                <td className="px-4 py-3 text-right">
                  {isLoading ? (
                    <div className="w-16 h-4 bg-[var(--muted)] animate-pulse rounded ml-auto" />
                  ) : (
                    <span className="font-bold text-green-600 dark:text-green-400">₹{monthlyIncome.toLocaleString('en-IN')}</span>
                  )}
                </td>
              </tr>
            )}

            {/* Less: Total Expenses */}
            <tr className="border-b border-[var(--border)] bg-orange-50 dark:bg-orange-950/20">
              <td className="px-4 py-3">-</td>
              <td className="px-4 py-3 font-semibold">Less: Total Expenses</td>
              <td className="px-4 py-3"><span className="text-xs bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300 px-2 py-1 rounded">EXPENSE</span></td>
              <td className="px-4 py-3 text-right font-bold text-orange-600 dark:text-orange-400">(₹{totalExpenses.toLocaleString('en-IN')})</td>
            </tr>

            {/* Individual Loan EMI Entries */}
            {loans
              .filter(loan => loan.status === 'active' && (loan.emi_amount || 0) > 0)
              .map((loan, idx) => (
                <tr key={`emi-${idx}`} className="border-b border-[var(--border)] bg-red-50 dark:bg-red-950/20">
                  <td className="px-4 py-3 text-sm">{selectedMonth.year}-{String(selectedMonth.month).padStart(2, '0')}-04</td>
                  <td className="px-4 py-3">{loan.name || 'Loan'} - EMI</td>
                  <td className="px-4 py-3"><span className="text-xs bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 px-2 py-1 rounded">EMI</span></td>
                  <td className="px-4 py-3 text-right font-bold text-red-600 dark:text-red-400">(₹{(loan.emi_amount || 0).toLocaleString('en-IN')})</td>
                </tr>
              ))}

            {/* Closing Balance */}
            <tr className={`${isPositive ? 'bg-green-50 dark:bg-green-950/30' : 'bg-red-50 dark:bg-red-950/30'}`}>
              <td className="px-4 py-3">-</td>
              <td className="px-4 py-3 font-bold">Closing Balance</td>
              <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded font-semibold ${isPositive ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'}`}>CLOSING</span></td>
              <td className={`px-4 py-3 text-right font-bold text-lg font-variant-numeric: tabular-nums ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                ₹{closingBalance.toLocaleString('en-IN')}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Opening Balance Card */}
        <div className="bg-[var(--card)] border border-blue-500/50 rounded-lg p-4 md:p-6">
          <div className="text-sm font-semibold text-[var(--muted-foreground)] uppercase mb-2">Opening Balance</div>
          <div className="text-2xl md:text-3xl font-bold text-blue-600 dark:text-blue-400">
            ₹{openingBalance.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">Month start</p>
        </div>

        {/* Income Card */}
        <div className="bg-[var(--card)] border border-green-500/50 rounded-lg p-4 md:p-6">
          <div className="text-sm font-semibold text-[var(--muted-foreground)] uppercase mb-2">Income</div>
          <div className="text-2xl md:text-3xl font-bold text-green-600 dark:text-green-400">
            ₹{monthlyIncome.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">Money in</p>
        </div>

        {/* Total Outflow Card */}
        <div className="bg-[var(--card)] border border-orange-500/50 rounded-lg p-4 md:p-6">
          <div className="text-sm font-semibold text-[var(--muted-foreground)] uppercase mb-2">Total Outflow</div>
          <div className="text-2xl md:text-3xl font-bold text-orange-600 dark:text-orange-400">
            ₹{(totalExpenses + totalEMI).toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">Expenses + EMI</p>
        </div>

        {/* Closing Balance Card */}
        <div className={`bg-[var(--card)] border rounded-lg p-4 md:p-6 ${isPositive ? 'border-green-500/50' : 'border-red-500/50'}`}>
          <div className="text-sm font-semibold text-[var(--muted-foreground)] uppercase mb-2">Closing Balance</div>
          <div className={`text-2xl md:text-3xl font-bold ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            ₹{closingBalance.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">Month end</p>
        </div>
      </div>

      {/* Quick Insights */}
      <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4 md:p-6">
        <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">Quick Insights</h3>
        <div className="space-y-2 text-sm">
          <div className="text-blue-800 dark:text-blue-200">
            • <span className="font-medium">Expense Ratio:</span> {monthlyIncome > 0 ? ((totalExpenses / monthlyIncome) * 100).toFixed(1) : 0}% of income
          </div>
          <div className="text-blue-800 dark:text-blue-200">
            • <span className="font-medium">Loan EMI Ratio:</span> {monthlyIncome > 0 ? ((totalEMI / monthlyIncome) * 100).toFixed(1) : 0}% of income
          </div>
          <div className="text-blue-800 dark:text-blue-200">
            • <span className="font-medium">Total Outflow:</span> {monthlyIncome > 0 ? (((totalExpenses + totalEMI) / monthlyIncome) * 100).toFixed(1) : 0}% of income
          </div>
          <div className="text-blue-800 dark:text-blue-200">
            • <span className="font-medium">Savings/Deficit:</span> {isPositive ? 'Surplus' : 'Deficit'} of ₹{Math.abs(closingBalance).toLocaleString('en-IN')}
          </div>
        </div>
      </div>
    </div>
  )
}
