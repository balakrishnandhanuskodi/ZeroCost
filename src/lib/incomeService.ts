import { supabase } from './supabase'

export type IncomeSource =
  | 'Salary' | 'Business' | 'Freelance' | 'Rent' | 'Interest'
  | 'Dividend' | 'Loan Received' | 'Refund' | 'Gift' | 'Transfer In' | 'Others'

export interface Income {
  id: string
  user_id: string
  date: string
  source: IncomeSource
  description: string
  amount: number
  notes?: string
  created_at: string
  updated_at: string
}

export interface IncomeInput {
  date: string
  source: IncomeSource
  description: string
  amount: number
  notes?: string
}

export const INCOME_SOURCES: IncomeSource[] = [
  'Salary', 'Business', 'Freelance', 'Rent', 'Interest',
  'Dividend', 'Loan Received', 'Refund', 'Gift', 'Transfer In', 'Others'
]

// Supabase returns at most 1000 rows per request, so page through results
const PAGE_SIZE = 1000

export async function getIncomeByDateRange(userId: string, startDate: string, endDate: string): Promise<Income[]> {
  const rows: Income[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('income')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...((data || []).map(r => ({ ...r, amount: Number(r.amount) })) as Income[]))
    if (!data || data.length < PAGE_SIZE) break
  }
  return rows
}

export async function addIncome(userId: string, income: IncomeInput): Promise<Income> {
  const { data, error } = await supabase
    .from('income')
    .insert({ user_id: userId, ...income })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateIncome(incomeId: string, updates: Partial<IncomeInput>): Promise<Income> {
  const { data, error } = await supabase
    .from('income')
    .update(updates)
    .eq('id', incomeId)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteIncome(incomeId: string): Promise<void> {
  const { error } = await supabase.from('income').delete().eq('id', incomeId)
  if (error) throw error
}
