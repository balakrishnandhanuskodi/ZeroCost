import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import KpiCard from '../components/KpiCard'
import MoneyText from '../components/MoneyText'
import TransactionRow from '../components/TransactionRow'

interface ExpenseTransaction {
  id: string
  date: string
  description: string
  amount: number
  category?: string
}

export default function ExpensesRedesigned() {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState<ExpenseTransaction[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadExpenses()
    }
  }, [user])

  const loadExpenses = async () => {
    try {
      // Placeholder: Replace with actual API call
      setExpenses([
        { id: '1', date: '2024-12-01', description: 'Grocery Shopping', amount: 2500, category: 'Groceries' },
        { id: '2', date: '2024-12-02', description: 'Gas', amount: 500, category: 'Transport' },
        { id: '3', date: '2024-12-03', description: 'Restaurant', amount: 800, category: 'Food' },
        { id: '4', date: '2024-12-04', description: 'Utilities', amount: 1200, category: 'Bills' },
        { id: '5', date: '2024-12-05', description: 'Shopping', amount: 3000, category: 'Shopping' },
      ])
    } catch (err) {
      console.error('Failed to load expenses:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0)
  const averageDaily = totalExpenses / (expenses.length || 1)
  const categoryBreakdown = expenses.reduce(
    (acc, item) => {
      if (!acc[item.category || 'Other']) {
        acc[item.category || 'Other'] = { amount: 0, count: 0 }
      }
      acc[item.category || 'Other'].amount += item.amount
      acc[item.category || 'Other'].count += 1
      return acc
    },
    {} as Record<string, { amount: number; count: number }>
  )

  if (isLoading) {
    return (
      <div className="p-6 bg-[#F8FAFC] min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-gray-200 border-t-amber-600 rounded-full animate-spin mb-2" />
          <p className="text-gray-600">Loading your expenses...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 pb-20 md:pb-8 bg-[#F8FAFC] min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-bold text-3xl text-[#0F2942] mb-1">Expenses</h1>
        <p className="text-sm text-gray-600">Track your daily spending</p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <KpiCard
          label="Total Expenses"
          value={<MoneyText amount={totalExpenses} variant="display" color="rose" />}
          accentColor="rose"
        />
        <KpiCard
          label="Transaction Count"
          value={expenses.length}
          accentColor="amber"
        />
        <KpiCard
          label="Daily Average"
          value={<MoneyText amount={Math.round(averageDaily)} variant="display" />}
          accentColor="navy"
        />
      </div>

      {/* Category Breakdown */}
      {Object.entries(categoryBreakdown).length > 0 && (
        <div className="bg-white rounded-lg border border-gray-100 p-6 mb-8">
          <h3 className="font-semibold text-gray-900 mb-4">Category Breakdown</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(categoryBreakdown).map(([category, data]) => (
              <div key={category} className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">{category}</p>
                <p className="font-semibold text-gray-900">
                  <MoneyText amount={data.amount} variant="label" textAlign="left" />
                </p>
                <p className="text-xs text-gray-500 mt-1">{data.count} transaction{data.count !== 1 ? 's' : ''}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transactions */}
      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-semibold text-gray-900">Recent Transactions</h3>
        </div>
        {expenses.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-gray-600">No expenses recorded yet</p>
          </div>
        ) : (
          <div>
            {expenses.map((item) => (
              <TransactionRow
                key={item.id}
                date={item.date}
                description={item.description}
                amount={item.amount}
                type="expense"
                category={item.category}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
