import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import MonthlySummary from '../components/Reports/MonthlySummary'
import ExpenseReportBuilder from '../components/Reports/ExpenseReportBuilder'
import StatementOfAccount from '../components/Reports/StatementOfAccount'
import { getExpensesByMonth, type Expense } from '../lib/expensesService'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Reports() {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loans, setLoans] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [tab, setTab] = useState<'expenses' | 'soa'>('expenses')

  const today = new Date()
  const [selectedMonth, setSelectedMonth] = useState({ year: today.getFullYear(), month: today.getMonth() + 1 })

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    if (!user) return
    setIsLoading(true)
    try {
      // Load expenses
      const allExpenses: Expense[] = []
      const today = new Date()

      for (let i = 0; i < 12; i++) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
        const data = await getExpensesByMonth(user.id, date.getFullYear(), date.getMonth() + 1)
        allExpenses.push(...data)
      }

      setExpenses(allExpenses)

      // Load loans
      const { data: loansData } = await supabase
        .from('loans')
        .select('*')
        .eq('user_id', user.id)

      setLoans(loansData || [])
    } catch (err) {
      console.error('Failed to load data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePrevMonth = () => {
    if (selectedMonth.month === 1) {
      setSelectedMonth({ year: selectedMonth.year - 1, month: 12 })
    } else {
      setSelectedMonth({ year: selectedMonth.year, month: selectedMonth.month - 1 })
    }
  }

  const handleNextMonth = () => {
    if (selectedMonth.month === 12) {
      setSelectedMonth({ year: selectedMonth.year + 1, month: 1 })
    } else {
      setSelectedMonth({ year: selectedMonth.year, month: selectedMonth.month + 1 })
    }
  }

  const monthYear = new Date(selectedMonth.year, selectedMonth.month - 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  })

  return (
    <div className="p-4 md:p-6 pb-20 md:pb-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-display font-700 text-[var(--foreground)] mb-1">
          Financial Reports
        </h1>
        <p className="text-sm md:text-base text-[var(--muted-foreground)]">
          Track your income, expenses, and financial health
        </p>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-6 gap-2">
        <button
          onClick={handlePrevMonth}
          className="p-2 hover:bg-[var(--muted)] rounded-lg transition-colors"
          title="Previous month"
        >
          <ChevronLeft size={20} />
        </button>
        <h2 className="text-lg font-semibold text-[var(--foreground)] flex-1 text-center">
          {monthYear}
        </h2>
        <button
          onClick={handleNextMonth}
          className="p-2 hover:bg-[var(--muted)] rounded-lg transition-colors"
          title="Next month"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {isLoading ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-8 text-center">
          <div className="w-8 h-8 rounded-full bg-[var(--muted)] mx-auto mb-2 animate-pulse" />
          <p className="text-sm text-[var(--muted-foreground)]">Loading financial data...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Monthly Summary with Loans */}
          <MonthlySummary expenses={expenses} selectedMonth={selectedMonth} loans={loans} />

          {/* Detailed Expense Report */}
          <div>
            <h2 className="text-xl md:text-2xl font-semibold text-[var(--foreground)] mb-4">
              Detailed Analysis
            </h2>
            <ExpenseReportBuilder expenses={expenses} loans={loans} isLoading={isLoading} />
          </div>
        </div>
      )}
    </div>
  )
}



