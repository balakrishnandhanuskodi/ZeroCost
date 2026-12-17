import { supabase } from './supabase'
import type { Expense } from './expensesService'
import { getIncomeByDateRange, type Income } from './incomeService'
import { getEmiExpenses, isEmiExpense } from './emiService'

export interface LedgerEntry {
  id: string
  date: string
  type: 'income' | 'expense'
  /** true for EMIs generated from Loans */
  auto?: boolean
  particulars: string
  head: string // expense category or income source
  notes?: string
  debit: number // money out
  credit: number // money in
  balance: number // running balance after this entry
  createdAt: string
}

export interface Statement {
  from: string
  to: string
  openingBalance: number
  totalCredit: number
  totalDebit: number
  closingBalance: number
  entries: LedgerEntry[]
  incomeAvailable: boolean
  emiCount: number
  emiTotal: number
}

const PAGE_SIZE = 1000
const EARLIEST = '1900-01-01'

async function getAllExpensesUpTo(userId: string, to: string): Promise<Expense[]> {
  const rows: Expense[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('user_id', userId)
      .lte('date', to)
      .order('date', { ascending: true })
      .order('created_at', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...((data || []).map(r => ({ ...r, amount: Number(r.amount) })) as Expense[]))
    if (!data || data.length < PAGE_SIZE) break
  }
  return rows
}

/**
 * Builds a Statement of Account for [from, to].
 * Opening balance = starting balance + all income before `from` − all expenses (and paid EMIs) before `from`.
 */
export async function buildStatement(userId: string, from: string, to: string, startingBalance = 0, includeEmi = true): Promise<Statement> {
  const [manual, emis] = await Promise.all([
    getAllExpensesUpTo(userId, to),
    includeEmi
      ? getEmiExpenses(userId, EARLIEST, to).catch(err => { console.warn('Could not load EMIs for statement:', err); return [] as Expense[] })
      : Promise.resolve([] as Expense[]),
  ])
  const expenses = [...manual, ...emis]

  let income: Income[] = []
  let incomeAvailable = true
  try {
    income = await getIncomeByDateRange(userId, EARLIEST, to)
  } catch (err) {
    console.warn('Income table not available, statement will show expenses only:', err)
    incomeAvailable = false
  }

  const all = [
    ...expenses.map(e => ({
      id: `e-${e.id}`, date: e.date, type: 'expense' as const, auto: isEmiExpense(e), particulars: e.description,
      head: e.category, notes: e.notes, debit: e.amount, credit: 0, createdAt: e.created_at || '',
    })),
    ...income.map(i => ({
      id: `i-${i.id}`, date: i.date, type: 'income' as const, auto: false, particulars: i.description,
      head: i.source, notes: i.notes, debit: 0, credit: i.amount, createdAt: i.created_at || '',
    })),
  ].sort((a, b) =>
    a.date.localeCompare(b.date) ||
    // on the same day list money in before money out, then by entry time
    (a.type === b.type ? 0 : a.type === 'income' ? -1 : 1) ||
    a.createdAt.localeCompare(b.createdAt))

  let openingBalance = startingBalance
  const entries: LedgerEntry[] = []
  let running = 0
  let started = false
  let totalCredit = 0
  let totalDebit = 0

  for (const row of all) {
    if (row.date < from) {
      openingBalance += row.credit - row.debit
      continue
    }
    if (!started) {
      running = openingBalance
      started = true
    }
    running += row.credit - row.debit
    totalCredit += row.credit
    totalDebit += row.debit
    entries.push({ ...row, balance: round2(running) })
  }

  return {
    from, to,
    openingBalance: round2(openingBalance),
    totalCredit: round2(totalCredit),
    totalDebit: round2(totalDebit),
    closingBalance: round2(openingBalance + totalCredit - totalDebit),
    entries,
    incomeAvailable,
    emiCount: entries.filter(e => e.auto).length,
    emiTotal: round2(entries.filter(e => e.auto).reduce((s, e) => s + e.debit, 0)),
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100
