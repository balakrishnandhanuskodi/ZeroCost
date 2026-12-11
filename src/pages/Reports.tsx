import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import ExpenseReportBuilder from '../components/Reports/ExpenseReportBuilder'
import StatementOfAccount from '../components/Reports/StatementOfAccount'
import { getExpensesByMonth, type Expense } from '../lib/expensesService'
import { getEmiExpenses } from '../lib/emiService'

export default function Reports() {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [tab, setTab] = useState<'expenses' | 'soa'>('expenses')

  useEffect(() => {
    if (user) {
      loadExpenses()
    }
  }, [user])

  const loadExpenses = async () => {
    if (!user) return
    setIsLoading(true)
    try {
      // Load last 12 months of expenses
      const allExpenses: Expense[] = []
      const today = new Date()

      for (let i = 0; i < 12; i++) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
        const data = await getExpensesByMonth(user.id, date.getFullYear(), date.getMonth() + 1)
        allExpenses.push(...data)
      }

      const pad = (n: number) => String(n).padStart(2, '0')
      const first = new Date(today.getFullYear(), today.getMonth() - 11, 1)
      const last = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      const emis = await getEmiExpenses(
        user.id,
        `${first.getFullYear()}-${pad(first.getMonth() + 1)}-01`,
        `${last.getFullYear()}-${pad(last.getMonth() + 1)}-${pad(last.getDate())}`
      ).catch(() => [] as Expense[])

      setExpenses([...allExpenses, ...emis])
    } catch (err) {
      console.error('Failed to load expenses:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="p-4 md:p-6 pb-20 md:pb-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-display font-700 text-[var(--foreground)] mb-1">
          Reports
        </h1>
        <p className="text-sm md:text-base text-[var(--muted-foreground)]">
          Analyze your spending patterns and financial trends
        </p>
      </div>

      {/* Report tabs */}
      <div className="flex gap-1 mb-4 border-b border-[var(--border)]">
        {([['expenses', 'Expense Report'], ['soa', 'Statement of Account']] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-3 py-2 text-[13px] font-semibold -mb-px border-b-2 transition-colors ${
              tab === id ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'expenses'
        ? <ExpenseReportBuilder expenses={expenses} isLoading={isLoading} />
        : <StatementOfAccount />}
    </div>
  )
}

