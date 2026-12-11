import { supabase } from './supabase'
import { getLoansByUser, calculateMonthlyInterest, type LoanRecord } from './loansService'
import { getExpensesByMonth, type Expense } from './expensesService'

/**
 * Loan EMIs shown as expenses.
 *
 * A loan's `emis_paid_count` (updated from the Loans page when an EMI is
 * marked paid) is the source of truth: EMIs 1..emis_paid_count are treated
 * as paid on their due dates. They are generated on the fly rather than
 * stored in the expenses table, so they always match the Loans page and
 * can't be counted twice. They are read-only: change them from Loans.
 */

export const EMI_CATEGORY = 'EMI' as const

const pad = (n: number) => String(n).padStart(2, '0')

// first EMI date + n months, clamped to the month's last day (31 Jan → 28/29 Feb)
function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number)
  const target = new Date(y, m - 1 + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(Math.min(d, lastDay))}`
}

const tenureMonths = (loan: LoanRecord) => (loan.tenure_unit === 'years' ? loan.tenure * 12 : loan.tenure)

function fallbackAmount(loan: LoanRecord, paymentNumber: number): number {
  if (loan.loan_type === 'Jewel Loan') return calculateMonthlyInterest(loan.principal, loan.interest_rate)
  if (paymentNumber === 1 && loan.first_emi_amount) return Number(loan.first_emi_amount)
  return Number(loan.emi_amount) || 0
}

// Exact per-EMI amounts from the saved repayment schedule, when one exists
async function getScheduledAmounts(userId: string): Promise<Map<string, number>> {
  const amounts = new Map<string, number>()
  if (!supabase) return amounts
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('loan_payments')
      .select('loan_id, payment_number, total_payment')
      .eq('user_id', userId)
      .order('loan_id')
      .order('payment_number')
      .range(from, from + PAGE - 1)
    if (error) {
      console.warn('Could not read loan schedules, using loan EMI amounts:', error)
      return amounts
    }
    for (const r of data || []) {
      const amt = Number(r.total_payment)
      if (amt > 0) amounts.set(`${r.loan_id}:${r.payment_number}`, amt)
    }
    if (!data || data.length < PAGE) break
  }
  return amounts
}

export function isEmiExpense(exp: Pick<Expense, 'id'>): boolean {
  return exp.id.startsWith('emi-')
}

/** Paid EMIs with a due date in [from, to], shaped as expenses. */
export async function getEmiExpenses(userId: string, from: string, to: string): Promise<Expense[]> {
  const loans = await getLoansByUser(userId)
  const paidLoans = loans.filter(l => (l.emis_paid_count || 0) > 0 && l.first_emi_date)
  if (paidLoans.length === 0) return []

  const scheduled = await getScheduledAmounts(userId)
  const out: Expense[] = []

  for (const loan of paidLoans) {
    const count = Math.min(loan.emis_paid_count, tenureMonths(loan) || loan.emis_paid_count)
    const label = loan.loan_type === 'Jewel Loan' ? 'Gold loan interest' : `${loan.loan_type || 'Loan'} EMI`
    for (let n = 1; n <= count; n++) {
      const date = addMonths(loan.first_emi_date, n - 1)
      if (date < from) continue
      if (date > to) break
      const amount = scheduled.get(`${loan.id}:${n}`) ?? fallbackAmount(loan, n)
      if (amount <= 0) continue
      out.push({
        id: `emi-${loan.id}-${n}`,
        user_id: userId,
        date,
        category: EMI_CATEGORY,
        description: `${loan.lender_name} · ${label} #${n}`,
        amount: Math.round(amount * 100) / 100,
        notes: 'Added automatically from Loans',
        created_at: `${date}T00:00:00Z`,
        updated_at: `${date}T00:00:00Z`,
      })
    }
  }
  return out
}

/** A month's expenses with paid EMIs merged in, newest first. */
export async function getExpensesWithEmiByMonth(userId: string, year: number, month: number): Promise<Expense[]> {
  const from = `${year}-${pad(month)}-01`
  const to = `${year}-${pad(month)}-${pad(new Date(year, month, 0).getDate())}`
  const [expenses, emis] = await Promise.all([
    getExpensesByMonth(userId, year, month),
    getEmiExpenses(userId, from, to).catch(err => {
      console.warn('Could not load EMIs as expenses:', err)
      return [] as Expense[]
    }),
  ])
  return [...expenses, ...emis].sort((a, b) => b.date.localeCompare(a.date))
}
