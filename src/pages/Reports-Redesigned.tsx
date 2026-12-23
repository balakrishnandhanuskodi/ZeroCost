import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import TableSOA from '../components/TableSOA'
import KpiCard from '../components/KpiCard'
import MoneyText from '../components/MoneyText'

interface SOARow {
  date: string
  description: string
  credit?: number
  debit?: number
  balance: number
  type: 'opening' | 'income' | 'expense' | 'emi' | 'closing'
}

export default function ReportsRedesigned() {
  const { user } = useAuth()
  const [soaRows, setSOARows] = useState<SOARow[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadReport()
    }
  }, [user])

  const loadReport = async () => {
    try {
      // Placeholder: Replace with actual API call
      const rows: SOARow[] = [
        {
          date: '2024-12-01',
          description: 'Opening Balance',
          balance: 0,
          type: 'opening',
        },
        {
          date: '2024-12-01',
          description: 'Salary',
          credit: 139818,
          balance: 139818,
          type: 'income',
        },
        {
          date: '2024-12-02',
          description: 'Grocery',
          debit: 2500,
          balance: 137318,
          type: 'expense',
        },
        {
          date: '2024-12-03',
          description: 'Home Loan EMI',
          debit: 15000,
          balance: 122318,
          type: 'emi',
        },
        {
          date: '2024-12-15',
          description: 'Closing Balance',
          balance: 122318,
          type: 'closing',
        },
      ]
      setSOARows(rows)
    } catch (err) {
      console.error('Failed to load report:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const totalIncome = soaRows
    .filter((row) => row.type === 'income')
    .reduce((sum, row) => sum + (row.credit || 0), 0)

  const totalExpenses = soaRows
    .filter((row) => row.type === 'expense' || row.type === 'emi')
    .reduce((sum, row) => sum + (row.debit || 0), 0)

  const closingBalance =
    soaRows.length > 0 ? soaRows[soaRows.length - 1].balance : 0

  if (isLoading) {
    return (
      <div className="p-6 bg-[#F8FAFC] min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mb-2" />
          <p className="text-gray-600">Generating report...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 pb-20 md:pb-8 bg-[#F8FAFC] min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-bold text-3xl text-[#0F2942] mb-1">Reports</h1>
        <p className="text-sm text-gray-600">
          Statement of Account for December 2024
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <KpiCard
          label="Opening Balance"
          value={
            <MoneyText
              amount={soaRows.length > 0 ? soaRows[0].balance : 0}
              variant="display"
            />
          }
          accentColor="navy"
        />
        <KpiCard
          label="Total Income"
          value={
            <MoneyText
              amount={totalIncome}
              variant="display"
              color="emerald"
            />
          }
          accentColor="emerald"
        />
        <KpiCard
          label="Total Outflow"
          value={
            <MoneyText
              amount={totalExpenses}
              variant="display"
              color="rose"
            />
          }
          accentColor="rose"
        />
        <KpiCard
          label="Closing Balance"
          value={
            <MoneyText
              amount={closingBalance}
              variant="display"
              color={closingBalance >= 0 ? 'emerald' : 'rose'}
            />
          }
          accentColor={closingBalance >= 0 ? 'emerald' : 'rose'}
        />
      </div>

      {/* SOA Table */}
      <div className="mb-8">
        <TableSOA
          rows={soaRows}
          title="Statement of Account"
        />
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Income vs Expenses
          </h3>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-600 mb-1">Income</p>
              <p className="text-lg font-bold text-emerald-600">
                <MoneyText amount={totalIncome} variant="body" textAlign="left" />
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-1">Expenses</p>
              <p className="text-lg font-bold text-rose-600">
                <MoneyText amount={totalExpenses} variant="body" textAlign="left" />
              </p>
            </div>
            <div className="pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-600 mb-1">Net Position</p>
              <p
                className={`text-lg font-bold ${
                  totalIncome - totalExpenses >= 0
                    ? 'text-emerald-600'
                    : 'text-rose-600'
                }`}
              >
                <MoneyText
                  amount={totalIncome - totalExpenses}
                  variant="body"
                  textAlign="left"
                />
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Expense Ratio
          </h3>
          <p className="text-3xl font-bold text-amber-600 mb-2">
            {totalIncome > 0
              ? ((totalExpenses / totalIncome) * 100).toFixed(1)
              : '0'}
            %
          </p>
          <p className="text-xs text-gray-600">
            {totalIncome > 0
              ? totalExpenses > totalIncome
                ? 'Spending exceeds income'
                : 'Healthy spending pattern'
              : 'No income recorded'}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Transactions
          </h3>
          <p className="text-3xl font-bold text-blue-600 mb-2">
            {soaRows.length}
          </p>
          <p className="text-xs text-gray-600">
            {soaRows.filter((r) => r.type !== 'opening' && r.type !== 'closing')
              .length}{' '}
            transactions this month
          </p>
        </div>
      </div>
    </div>
  )
}
