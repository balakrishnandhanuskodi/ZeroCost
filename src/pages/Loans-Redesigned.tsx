import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { getLoansByUser, calculateEMI, calculateMonthlyInterest, LoanRecord } from '../lib/loansService'
import LoanCard from '../components/LoanCard'
import KpiCard from '../components/KpiCard'
import MoneyText from '../components/MoneyText'
import EmiSplit from '../components/EmiSplit'

export default function LoansRedesigned() {
  const { user } = useAuth()
  const [loans, setLoans] = useState<LoanRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadLoans()
    }
  }, [user])

  const loadLoans = async () => {
    if (!user) return
    try {
      const data = await getLoansByUser(user.id)
      setLoans(data)
    } catch (err) {
      console.error('Failed to load loans:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const totalPrincipal = loans.reduce((sum, loan) => sum + loan.principal, 0)
  const totalBalance = loans.reduce((sum, loan) => sum + loan.current_balance, 0)
  const totalEMI = loans.reduce((sum, loan) => {
    if (loan.loan_type === 'Jewel Loan') {
      return sum + calculateMonthlyInterest(loan.principal, loan.interest_rate)
    }
    const tenureMonths = loan.tenure_unit === 'years' ? loan.tenure * 12 : loan.tenure
    return sum + (loan.emi_amount || calculateEMI(loan.principal, loan.interest_rate, tenureMonths))
  }, 0)

  const getEMISplit = () => {
    let totalPrincipal = 0
    let totalInterest = 0
    loans.forEach(loan => {
      const tenureMonths = loan.tenure_unit === 'years' ? loan.tenure * 12 : loan.tenure
      if (loan.loan_type === 'Jewel Loan') {
        totalInterest += calculateMonthlyInterest(loan.principal, loan.interest_rate)
      } else if (loan.first_payment_interest && loan.first_payment_principal) {
        totalInterest += loan.first_payment_interest
        totalPrincipal += loan.first_payment_principal
      } else {
        const monthlyRate = loan.interest_rate / 100 / 12
        const monthlyInterest = Math.round(loan.principal * monthlyRate * 100) / 100
        const monthlyPrincipal = (loan.emi_amount || calculateEMI(loan.principal, loan.interest_rate, tenureMonths)) - monthlyInterest
        totalInterest += monthlyInterest
        totalPrincipal += monthlyPrincipal
      }
    })
    return { totalPrincipal, totalInterest }
  }

  const emiSplit = getEMISplit()

  if (isLoading) {
    return (
      <div className="p-6 bg-[#F8FAFC] min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin mb-2" />
          <p className="text-gray-600">Loading your loans...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 pb-20 md:pb-8 bg-[#F8FAFC] min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-bold text-3xl text-[#0F2942] mb-1">Loans</h1>
        <p className="text-sm text-gray-600">Manage your loans and track EMI payments</p>
      </div>

      {/* Summary KPIs */}
      {loans.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <KpiCard
            label="Total Loans"
            value={<MoneyText amount={totalPrincipal} variant="display" />}
            accentColor="navy"
          />
          <KpiCard
            label="Outstanding Balance"
            value={<MoneyText amount={totalBalance} variant="display" color="rose" />}
            accentColor="rose"
          />
          <KpiCard
            label="Monthly EMI"
            value={<MoneyText amount={Math.round(totalEMI)} variant="display" color="amber" />}
            accentColor="amber"
          />
        </div>
      )}

      {/* EMI Split */}
      {loans.length > 0 && (
        <div className="mb-8">
          <EmiSplit
            principalAmount={emiSplit.totalPrincipal}
            interestAmount={emiSplit.totalInterest}
            total={totalEMI}
          />
        </div>
      )}

      {/* Loan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {loans.length === 0 ? (
          <div className="col-span-full bg-white rounded-lg border border-gray-100 p-8 text-center">
            <p className="text-gray-600 mb-4">No loans added yet</p>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              Add Your First Loan
            </button>
          </div>
        ) : (
          loans.map((loan) => {
            const paidPercentage = ((loan.principal - loan.current_balance) / loan.principal) * 100
            return (
              <LoanCard
                key={loan.id}
                bankName={loan.lender_name}
                loanType={loan.loan_type}
                status={loan.status as 'active' | 'closed' | 'pending'}
                principal={loan.principal}
                balance={loan.current_balance}
                interestRate={loan.interest_rate}
                emiAmount={
                  loan.loan_type === 'Jewel Loan'
                    ? calculateMonthlyInterest(loan.principal, loan.interest_rate)
                    : loan.emi_amount || 0
                }
                paidPercentage={paidPercentage}
                insight={`${paidPercentage.toFixed(0)}% of loan paid, ${((loan.current_balance / loan.principal) * 100).toFixed(0)}% remaining`}
              />
            )
          })
        )}
      </div>
    </div>
  )
}
