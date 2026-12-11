import { Expense } from './expensesService'

export interface MonthlyReportData {
  month: string
  totalExpenses: number
  categoryBreakdown: Record<string, number>
  transactionCount: number
  averageTransaction: number
  topCategory: { name: string; amount: number }
}

export interface CategoryTrendData {
  date: string
  [category: string]: number | string
}

export interface DateRangeReport {
  startDate: string
  endDate: string
  totalExpenses: number
  categoryBreakdown: Record<string, { amount: number; percentage: number; count: number }>
  dailyAverage: number
  topCategories: Array<{ name: string; amount: number; percentage: number }>
  transactionCount: number
  dailyTrend: Array<{ date: string; amount: number }>
}

export function generateDateRangeReport(expenses: Expense[], startDate: string, endDate: string): DateRangeReport {
  const filtered = expenses.filter(exp => exp.date >= startDate && exp.date <= endDate)

  const totalExpenses = filtered.reduce((sum, exp) => sum + exp.amount, 0)

  const categoryBreakdown: Record<string, { amount: number; percentage: number; count: number }> = {}
  filtered.forEach(exp => {
    if (!categoryBreakdown[exp.category]) {
      categoryBreakdown[exp.category] = { amount: 0, percentage: 0, count: 0 }
    }
    categoryBreakdown[exp.category].amount += exp.amount
    categoryBreakdown[exp.category].count += 1
  })

  // Calculate percentages
  Object.keys(categoryBreakdown).forEach(cat => {
    categoryBreakdown[cat].percentage = totalExpenses > 0 ? (categoryBreakdown[cat].amount / totalExpenses) * 100 : 0
  })

  // Get top categories
  const topCategories = Object.entries(categoryBreakdown)
    .map(([name, data]) => ({ name, amount: data.amount, percentage: data.percentage }))
    .sort((a, b) => b.amount - a.amount)

  // Calculate daily trend
  const dailyData: Record<string, number> = {}
  filtered.forEach(exp => {
    dailyData[exp.date] = (dailyData[exp.date] || 0) + exp.amount
  })

  const dailyTrend = Object.entries(dailyData)
    .map(([date, amount]) => ({ date, amount }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const daysInRange = new Set(filtered.map(e => e.date)).size || 1
  const dailyAverage = totalExpenses / daysInRange

  return {
    startDate,
    endDate,
    totalExpenses,
    categoryBreakdown,
    dailyAverage,
    topCategories,
    transactionCount: filtered.length,
    dailyTrend,
  }
}

export function getMonthlyReports(expenses: Expense[], months: number = 6): MonthlyReportData[] {
  const today = new Date()
  const reports: MonthlyReportData[] = []

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1)
    const year = date.getFullYear()
    const month = date.getMonth() + 1

    const monthStr = date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    const monthExpenses = expenses.filter(exp => {
      const [expYear, expMonth] = exp.date.split('-').map(Number)
      return expYear === year && expMonth === month
    })

    const totalExpenses = monthExpenses.reduce((sum, exp) => sum + exp.amount, 0)
    const categoryBreakdown: Record<string, number> = {}

    monthExpenses.forEach(exp => {
      categoryBreakdown[exp.category] = (categoryBreakdown[exp.category] || 0) + exp.amount
    })

    const topCategory = Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1])[0]

    reports.push({
      month: monthStr,
      totalExpenses,
      categoryBreakdown,
      transactionCount: monthExpenses.length,
      averageTransaction: monthExpenses.length > 0 ? totalExpenses / monthExpenses.length : 0,
      topCategory: topCategory ? { name: topCategory[0], amount: topCategory[1] } : { name: 'N/A', amount: 0 },
    })
  }

  return reports
}

export function formatCurrency(amount: number, compact: boolean = false): string {
  if (compact && amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`
  }
  return `₹${amount.toLocaleString('en-IN')}`
}
