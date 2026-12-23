import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import SummaryCard from '../components/SummaryCard'
import TransactionRow from '../components/TransactionRow'

interface IncomeTransaction {
  id: string
  date: string
  description: string
  amount: number
  category?: string
}

export default function IncomeRedesigned() {
  const { user } = useAuth()
  const [income, setIncome] = useState<IncomeTransaction[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadIncome()
    }
  }, [user])

  const loadIncome = async () => {
    try {
      // Placeholder: Replace with actual API call
      setIncome([
        { id: '1', date: '2024-12-01', description: 'Salary', amount: 139818, category: 'Salary' },
        { id: '2', date: '2024-12-11', description: 'Rathi Income', amount: 10000, category: 'Others' },
        { id: '3', date: '2024-12-11', description: 'Borrowed from Divesh', amount: 10000, category: 'Loan' },
      ])
    } catch (err) {
      console.error('Failed to load income:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const totalIncome = income.reduce((sum, item) => sum + item.amount, 0)
  const salaryIncome = income
    .filter((item) => item.category === 'Salary')
    .reduce((sum, item) => sum + item.amount, 0)
  const otherIncome = totalIncome - salaryIncome

  if (isLoading) {
    return (
      <div className="p-6 bg-[#F8FAFC] min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-gray-200 border-t-emerald-600 rounded-full animate-spin mb-2" />
          <p className="text-gray-600">Loading your income...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 pb-20 md:pb-8 bg-[#F8FAFC] min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-bold text-3xl text-[#0F2942] mb-1">Income</h1>
        <p className="text-sm text-gray-600">Track your income sources</p>
      </div>

      {/* Summary Card */}
      <div className="mb-8">
        <SummaryCard
          title="Income Summary"
          total={totalIncome}
          items={[
            { label: 'Salary', amount: salaryIncome },
            { label: 'Others', amount: otherIncome },
          ]}
          color="emerald"
        />
      </div>

      {/* Transactions */}
      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-semibold text-gray-900">Recent Income</h3>
        </div>
        {income.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-gray-600">No income transactions yet</p>
          </div>
        ) : (
          <div>
            {income.map((item) => (
              <TransactionRow
                key={item.id}
                date={item.date}
                description={item.description}
                amount={item.amount}
                type="income"
                category={item.category}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
