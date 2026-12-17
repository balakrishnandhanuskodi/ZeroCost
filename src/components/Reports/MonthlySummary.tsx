import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Expense } from '../../lib/expensesService'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface MonthlySummaryProps {
  expenses: Expense[]
  selectedMonth: { year: number; month: number }
  loans?: any[]
}

export default function MonthlySummary({ expenses, selectedMonth, loans = [] }: MonthlySummaryProps) {
  const [monthlyIncome, setMonthlyIncome] = useState(0)
  const [isEditing, setIsEditing] = useState(false)
  const [inputValue, setInputValue] = useState('')

  // Calculate this month's expenses
  const monthExpenses = expenses.filter(exp => {
    const [expYear, expMonth] = exp.date.split('-').map(Number)
    return expYear === selectedMonth.year && expMonth === selectedMonth.month
  })

  const totalExpenses = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0)

  // Calculate this month's loan EMI
  const totalEMI = loans.reduce((sum, loan) => {
    if (loan.status !== 'active') return sum
    // Check if EMI should be paid in this month
    const monthPaymentDate = loan.monthly_payment_date || 1
    // For simplicity, add EMI if the loan is active (can enhance with payment date logic)
    return sum + (loan.emi_amount || 0)
  }, 0)

  const net = monthlyIncome - totalExpenses - totalEMI

  const monthName = new Date(selectedMonth.year, selectedMonth.month - 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })

  const chartData = [
    {
      name: monthName,
      Income: monthlyIncome,
      Expenses: totalExpenses,
      'Loan EMI': totalEMI,
    },
  ]

  const handleSaveIncome = () => {
    const amount = parseFloat(inputValue)
    if (!isNaN(amount) && amount > 0) {
      setMonthlyIncome(amount)
      setInputValue('')
      setIsEditing(false)
    }
  }

  const isPositive = net >= 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--foreground)]">Monthly Summary</h2>
          <p className="text-sm text-[var(--muted-foreground)]">{monthName}</p>
        </div>
      </div>

      {/* Income Input Section */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border border-green-200 dark:border-green-800 rounded-lg p-4 md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-green-700 dark:text-green-400 uppercase mb-2">Monthly Income</div>
            {!isEditing ? (
              <div>
                <div className="text-3xl font-bold text-[var(--foreground)]">
                  ₹{monthlyIncome.toLocaleString('en-IN')}
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">Click to update income for the month</p>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="number"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Enter monthly income"
                  className="px-3 py-2 rounded border border-green-300 bg-white dark:bg-[var(--background)] text-[var(--foreground)] text-lg font-semibold w-full max-w-xs"
                  autoFocus
                />
                <button
                  onClick={handleSaveIncome}
                  className="px-4 py-2 rounded bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded border border-green-300 text-green-700 dark:text-green-400 font-semibold hover:bg-green-100 dark:hover:bg-green-900/50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
          {!isEditing && (
            <button
              onClick={() => {
                setInputValue(monthlyIncome.toString())
                setIsEditing(true)
              }}
              className="px-3 py-2 rounded text-sm text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/50 transition-colors font-medium"
            >
              Edit
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Income Card */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 md:p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold text-[var(--muted-foreground)] uppercase">Income</div>
            <TrendingUp className="text-green-600 dark:text-green-400" size={18} />
          </div>
          <div className="text-2xl md:text-3xl font-bold text-green-600 dark:text-green-400">
            ₹{monthlyIncome.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">Money in</p>
        </div>

        {/* Expenses Card */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 md:p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold text-[var(--muted-foreground)] uppercase">Expenses</div>
            <TrendingDown className="text-orange-600 dark:text-orange-400" size={18} />
          </div>
          <div className="text-2xl md:text-3xl font-bold text-orange-600 dark:text-orange-400">
            ₹{totalExpenses.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">{monthExpenses.length} transactions</p>
        </div>

        {/* Loan EMI Card */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 md:p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold text-[var(--muted-foreground)] uppercase">Loan EMI</div>
            <TrendingDown className="text-red-600 dark:text-red-400" size={18} />
          </div>
          <div className="text-2xl md:text-3xl font-bold text-red-600 dark:text-red-400">
            ₹{totalEMI.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">{loans.filter(l => l.status === 'active').length} active loans</p>
        </div>

        {/* Net/Balance Card */}
        <div className={`bg-[var(--card)] border rounded-lg p-4 md:p-6 ${isPositive ? 'border-green-500/50' : 'border-red-500/50'}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold text-[var(--muted-foreground)] uppercase">Net Balance</div>
            {isPositive ? (
              <TrendingUp className="text-green-600 dark:text-green-400" size={18} />
            ) : (
              <TrendingDown className="text-red-600 dark:text-red-400" size={18} />
            )}
          </div>
          <div className={`text-2xl md:text-3xl font-bold ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            ₹{net.toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-2">
            {isPositive ? 'Money saved this month' : 'Exceeded available money'}
          </p>
        </div>
      </div>

      {/* Comparison Chart */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 md:p-6">
        <h3 className="font-semibold text-[var(--foreground)] mb-4">Income vs Expenses vs Loan EMI</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(v) => `₹${v / 100000}L`} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
              }}
              formatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`}
            />
            <Legend />
            <Bar dataKey="Income" fill="#10b981" radius={[8, 8, 0, 0]} />
            <Bar dataKey="Expenses" fill="#f97316" radius={[8, 8, 0, 0]} />
            {totalEMI > 0 && <Bar dataKey="Loan EMI" fill="#ef4444" radius={[8, 8, 0, 0]} />}
          </BarChart>
        </ResponsiveContainer>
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
            • <span className="font-medium">Savings Rate:</span> {monthlyIncome > 0 ? ((net / monthlyIncome) * 100).toFixed(1) : 0}% of income
          </div>
        </div>
      </div>
    </div>
  )
}
