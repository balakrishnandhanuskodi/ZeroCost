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

      {/* Detailed Bank-Style SOA Table */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-x-auto">
        <table className="w-full text-xs md:text-sm">
          <thead>
            <tr className="bg-[var(--muted)] border-b border-[var(--border)]">
              <th className="px-2 md:px-3 py-2 text-left font-semibold whitespace-nowrap">Date</th>
              <th className="px-2 md:px-3 py-2 text-left font-semibold">Description</th>
              <th className="px-2 md:px-3 py-2 text-right font-semibold whitespace-nowrap">Cr. (₹)</th>
              <th className="px-2 md:px-3 py-2 text-right font-semibold whitespace-nowrap">Dr. (₹)</th>
              <th className="px-2 md:px-3 py-2 text-right font-semibold whitespace-nowrap">Balance (₹)</th>
            </tr>
          </thead>
          <tbody>
            {/* Opening Balance */}
            <tr className="border-b border-[var(--border)] bg-blue-50 dark:bg-blue-950/30">
              <td className="px-2 md:px-3 py-2">-</td>
              <td className="px-2 md:px-3 py-2 font-semibold">Opening Balance</td>
              <td className="px-2 md:px-3 py-2 text-right">-</td>
              <td className="px-2 md:px-3 py-2 text-right">-</td>
              <td className="px-2 md:px-3 py-2 text-right font-bold text-blue-600 dark:text-blue-400">₹{openingBalance.toLocaleString('en-IN')}</td>
            </tr>

            {/* Individual Income Entries with Running Balance */}
            {incomeEntries.length > 0 ? (
              incomeEntries.map((income, idx) => {
                const incomeSoFar = incomeEntries.slice(0, idx + 1).reduce((sum, i) => sum + (i.amount || 0), 0)
                const balance = incomeSoFar
                return (
                  <tr key={`income-${idx}`} className="border-b border-[var(--border)] bg-green-50 dark:bg-green-950/20">
                    <td className="px-2 md:px-3 py-2 text-xs md:text-sm">{income.date}</td>
                    <td className="px-2 md:px-3 py-2 text-xs md:text-sm truncate">{income.source || income.name || 'Income'}</td>
                    <td className="px-2 md:px-3 py-2 text-right font-bold text-green-600 dark:text-green-400 whitespace-nowrap">₹{(income.amount || 0).toLocaleString('en-IN')}</td>
                    <td className="px-2 md:px-3 py-2 text-right">-</td>
                    <td className="px-2 md:px-3 py-2 text-right font-bold text-green-600 dark:text-green-400 whitespace-nowrap">₹{balance.toLocaleString('en-IN')}</td>
                  </tr>
                )
              })
            ) : (
              <tr className="border-b border-[var(--border)] bg-green-50 dark:bg-green-950/20">
                <td className="px-2 md:px-3 py-2">-</td>
                <td className="px-2 md:px-3 py-2 font-semibold">Total Income</td>
                <td className="px-2 md:px-3 py-2 text-right">
                  {isLoading ? (
                    <div className="w-16 h-3 bg-[var(--muted)] animate-pulse rounded ml-auto" />
                  ) : (
                    <span className="font-bold text-green-600 dark:text-green-400 whitespace-nowrap">₹{monthlyIncome.toLocaleString('en-IN')}</span>
                  )}
                </td>
                <td className="px-2 md:px-3 py-2 text-right">-</td>
                <td className="px-2 md:px-3 py-2 text-right font-bold text-green-600 dark:text-green-400 whitespace-nowrap">₹{monthlyIncome.toLocaleString('en-IN')}</td>
              </tr>
            )}

            {/* Total Expenses Summary */}
            <tr className="border-b border-[var(--border)] bg-orange-50 dark:bg-orange-950/20">
              <td className="px-2 md:px-3 py-2">-</td>
              <td className="px-2 md:px-3 py-2 font-semibold text-xs md:text-sm">Total Expenses</td>
              <td className="px-2 md:px-3 py-2 text-right">-</td>
              <td className="px-2 md:px-3 py-2 text-right font-bold text-orange-600 dark:text-orange-400 whitespace-nowrap">₹{totalExpenses.toLocaleString('en-IN')}</td>
              <td className="px-2 md:px-3 py-2 text-right font-bold text-orange-600 dark:text-orange-400 whitespace-nowrap">₹{(monthlyIncome - totalExpenses).toLocaleString('en-IN')}</td>
            </tr>

            {/* Individual Loan EMI Entries with Running Balance */}
            {loans
              .filter(loan => loan.status === 'active' && (loan.emi_amount || 0) > 0)
              .map((loan, idx) => {
                const activeLoanEMIs = loans.filter(l => l.status === 'active' && (l.emi_amount || 0) > 0)
                const emiSoFar = activeLoanEMIs.slice(0, idx + 1).reduce((sum, l) => sum + (l.emi_amount || 0), 0)
                const balance = monthlyIncome - totalExpenses - emiSoFar
                return (
                  <tr key={`emi-${idx}`} className="border-b border-[var(--border)] bg-red-50 dark:bg-red-950/20">
                    <td className="px-2 md:px-3 py-2 text-xs md:text-sm">{selectedMonth.year}-{String(selectedMonth.month).padStart(2, '0')}-04</td>
                    <td className="px-2 md:px-3 py-2 text-xs md:text-sm truncate">{loan.name} EMI</td>
                    <td className="px-2 md:px-3 py-2 text-right">-</td>
                    <td className="px-2 md:px-3 py-2 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap">₹{(loan.emi_amount || 0).toLocaleString('en-IN')}</td>
                    <td className="px-2 md:px-3 py-2 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap">₹{balance.toLocaleString('en-IN')}</td>
                  </tr>
                )
              })}

            {/* Closing Balance */}
            <tr className={`${isPositive ? 'bg-green-50 dark:bg-green-950/30' : 'bg-red-50 dark:bg-red-950/30'}`}>
              <td className="px-2 md:px-3 py-2">-</td>
              <td className="px-2 md:px-3 py-2 font-bold">Closing Balance</td>
              <td className="px-2 md:px-3 py-2 text-right">-</td>
              <td className="px-2 md:px-3 py-2 text-right">-</td>
              <td className={`px-2 md:px-3 py-2 text-right font-bold whitespace-nowrap ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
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
