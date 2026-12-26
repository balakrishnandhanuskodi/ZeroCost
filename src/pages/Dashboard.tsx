import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getLoansByUser, calculateEMI, calculateMonthlyInterest, LoanRecord } from '../lib/loansService'
import { getExpensesWithEmiByMonth } from '../lib/emiService'
import DashboardEMISplit from '../components/Loans/DashboardEMISplit'
import ThisMonthEMIs from '../components/Loans/ThisMonthEMIs'
import ExpenseSummary from '../components/Expenses/ExpenseSummary'
import KpiCard from '../components/KpiCard'
import MoneyText from '../components/MoneyText'
import StatusBadge from '../components/StatusBadge'
import ThemeSwitcher from '../components/ThemeSwitcher'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loans, setLoans] = useState<LoanRecord[]>([])
  const [expenses, setExpenses] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    await Promise.all([loadLoans(), loadExpenses()])
  }

  const loadLoans = async () => {
    if (!user) return
    try {
      const data = await getLoansByUser(user.id)
      setLoans(data)
    } catch (err) {
      console.error('Failed to load loans:', err)
    }
  }

  const loadExpenses = async () => {
    if (!user) return
    try {
      const today = new Date()
      const data = await getExpensesWithEmiByMonth(user.id, today.getFullYear(), today.getMonth() + 1)
      setExpenses(data)
    } catch (err) {
      console.error('Failed to load expenses:', err)
    } finally {
      setIsLoading(false)
    }
  }

  // Calculate metrics
  const totalLoanAmount = loans.reduce((sum, loan) => sum + loan.principal, 0)
  const totalOutstanding = loans.reduce((sum, loan) => sum + loan.current_balance, 0)
  const activeLoanCount = loans.filter(l => l.status === 'active').length

  const totalEMI = loans.reduce((sum, loan) => {
    if (loan.loan_type === 'Jewel Loan') {
      // For Jewel Loans, use the monthly interest calculation
      return sum + calculateMonthlyInterest(loan.principal, loan.interest_rate)
    }
    const tenureMonths = loan.tenure_unit === 'years' ? loan.tenure * 12 : loan.tenure
    return sum + (loan.emi_amount || calculateEMI(loan.principal, loan.interest_rate, tenureMonths))
  }, 0)

  // Calculate this month's EMI split (using Payment 1 as reference for upcoming EMIs)
  // This gives accurate principal vs interest breakdown for the current EMI cycle
  const getThisMonthEMISplit = () => {
    let totalPrincipal = 0
    let totalInterest = 0

    loans.forEach(loan => {
      const tenureMonths = loan.tenure_unit === 'years' ? loan.tenure * 12 : loan.tenure

      // For Jewel Loans: 100% of payment is interest, 0% is principal
      if (loan.loan_type === 'Jewel Loan') {
        const monthlyInterest = calculateMonthlyInterest(loan.principal, loan.interest_rate)
        totalInterest += monthlyInterest
        totalPrincipal += 0
      } else if (loan.first_payment_interest && loan.first_payment_principal) {
        // For Payment 1: use official breakdown if available
        totalInterest += loan.first_payment_interest
        totalPrincipal += loan.first_payment_principal
      } else {
        // Fallback: calculate using reducing balance for first month
        const monthlyRate = loan.interest_rate / 100 / 12
        const monthlyInterest = Math.round(loan.principal * monthlyRate * 100) / 100
        const monthlyPrincipal = (loan.emi_amount || calculateEMI(loan.principal, loan.interest_rate, tenureMonths)) - monthlyInterest

        totalInterest += monthlyInterest
        totalPrincipal += monthlyPrincipal
      }
    })

    return { totalPrincipal, totalInterest }
  }

  const emiSplit = getThisMonthEMISplit()
  const totalPrincipalInEMI = emiSplit.totalPrincipal
  const totalInterestInEMI = emiSplit.totalInterest

  return (
    <div
      className="p-6 pb-20 md:pb-8 animate-fade-in min-h-screen"
      style={{ backgroundColor: 'var(--theme-canvas)' }}
    >
      {/* Header with Status and Theme Switcher */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-3xl mb-1" style={{ color: 'var(--theme-primary)' }}>
            Welcome back, {user?.name}!
          </h1>
          <p className="text-sm" style={{ color: 'var(--theme-text-muted)' }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <StatusBadge status="active" label="All Accounts Active" />
          <ThemeSwitcher />
        </div>
      </div>

      {/* KPI Grid - Bento Style */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total Loans */}
        <KpiCard
          label="Total Loans"
          value={<MoneyText amount={totalLoanAmount} variant="display" />}
          accentColor="primary"
        />

        {/* Outstanding Balance */}
        <KpiCard
          label="Outstanding Balance"
          value={<MoneyText amount={totalOutstanding} variant="display" color="secondary" />}
          accentColor="secondary"
        />

        {/* Monthly EMI */}
        <KpiCard
          label="Monthly EMI"
          value={<MoneyText amount={Math.round(totalEMI)} variant="display" color="accent" />}
          accentColor="accent"
        />

        {/* Principal Paid */}
        <KpiCard
          label="Principal Paid"
          value={<MoneyText amount={totalLoanAmount - totalOutstanding} variant="display" color="emerald" />}
          accentColor="primary"
        />
      </div>

      {/* EMI Split Card & This Month's EMIs */}
      {loans.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          <DashboardEMISplit
            totalMonthlyEMI={totalEMI}
            totalPrincipalPayment={Math.round(totalPrincipalInEMI)}
            totalInterestPayment={Math.round(totalInterestInEMI)}
          />
          <ThisMonthEMIs loans={loans} onLoanUpdate={loadLoans} />
        </div>
      )}

      {/* Expense Summary Card */}
      {!isLoading && (
        <div className="mb-4">
          {expenses.length > 0 ? (
            <ExpenseSummary
              totalAmount={expenses.reduce((sum, exp) => sum + exp.amount, 0)}
              categoryBreakdown={expenses.reduce((acc, exp) => {
                if (!acc[exp.category]) acc[exp.category] = { amount: 0, count: 0 }
                acc[exp.category].amount += exp.amount
                acc[exp.category].count += 1
                return acc
              }, {} as Record<string, { amount: number; count: number }>)}
              transactionCount={expenses.length}
              averageDaily={expenses.reduce((sum, exp) => sum + exp.amount, 0) / new Set(expenses.map(e => e.date)).size}
              onAddClick={() => navigate('/expenses')}
            />
          ) : (
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
              <h2 className="font-display font-700 text-sm text-[var(--foreground)] mb-1">Daily Expenses</h2>
              <p className="text-xs text-[var(--muted-foreground)] mb-3">Track your daily spending</p>
              <button
                onClick={() => navigate('/expenses')}
                className="px-3 py-1.5 rounded bg-[var(--primary)] text-white text-[12px] font-semibold hover:opacity-80 transition-opacity"
              >
                Start Tracking Expenses
              </button>
            </div>
          )}
        </div>
      )}

      {/* Account Overview */}
      {isLoading ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 text-center">
          <div className="w-8 h-8 rounded-full bg-[var(--muted)] mx-auto mb-2 animate-pulse" />
          <p className="text-xs text-[var(--muted-foreground)]">Loading your financial data...</p>
        </div>
      ) : loans.length === 0 ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
          <h2 className="font-display font-700 text-sm text-[var(--foreground)] mb-1">Get Started</h2>
          <p className="text-xs text-[var(--muted-foreground)]">
            Add your first loan in the Loans section to see your financial overview here. We'll track your EMI payments, interest, and help you achieve your financial goals.
          </p>
        </div>
      ) : (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4">
          <h2 className="font-display font-700 text-base text-[var(--foreground)] mb-2">Loan Summary</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
            <div>
              <p className="text-[12px] text-[var(--muted-foreground)] mb-1">Total Loans</p>
              <p className="font-semibold text-sm text-[var(--foreground)]">{activeLoanCount}</p>
            </div>
            <div>
              <p className="text-[12px] text-[var(--muted-foreground)] mb-1">Avg Interest Rate</p>
              <p className="font-semibold text-sm text-[var(--foreground)]">
                {(loans.reduce((sum, l) => sum + l.interest_rate, 0) / loans.length).toFixed(2)}%
              </p>
            </div>
            <div>
              <p className="text-[12px] text-[var(--muted-foreground)] mb-1">Months to Clear</p>
              <p className="font-semibold text-sm text-[var(--foreground)]">
                {Math.max(...loans.map(l => l.tenure_unit === 'years' ? l.tenure * 12 : l.tenure))}
              </p>
            </div>
            <div>
              <p className="text-[12px] text-[var(--muted-foreground)] mb-1">Healthy Loans</p>
              <p className="font-semibold text-sm text-[var(--success)]">
                {loans.filter(l => (l.health_score || 75) >= 60).length}/{activeLoanCount}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
