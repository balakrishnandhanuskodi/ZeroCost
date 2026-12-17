import { useState, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Expense } from '../../lib/expensesService'

interface WeekViewProps {
  expenses: Expense[]
  onSelectDay: (date: string) => void
}

// Local YYYY-MM-DD (toISOString shifts to UTC, which picks the wrong day early in the morning in IST)
const toLocalDateStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function WeekView({ expenses, onSelectDay }: WeekViewProps) {
  const [weekOffset, setWeekOffset] = useState(0)
  const touchStart = useRef(0)

  const getWeekDates = () => {
    const today = new Date()
    const currentDate = new Date(today.setDate(today.getDate() + weekOffset * 7))
    const monday = new Date(currentDate)
    monday.setDate(currentDate.getDate() - currentDate.getDay() + 1)

    const week = []
    for (let i = 0; i < 7; i++) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      const dateStr = toLocalDateStr(date)
      week.push({ date, dateStr })
    }
    return week
  }

  const groupExpensesByDay = (weekDates: ReturnType<typeof getWeekDates>) => {
    const grouped: Record<string, Expense[]> = {}
    weekDates.forEach(({ dateStr }) => {
      grouped[dateStr] = expenses.filter(exp => exp.date === dateStr)
    })
    return grouped
  }

  const weekDates = getWeekDates()
  const expensesByDay = groupExpensesByDay(weekDates)

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touchEnd = e.changedTouches[0].clientX
    if (touchStart.current - touchEnd > 50) {
      setWeekOffset(prev => prev + 1)
    } else if (touchEnd - touchStart.current > 50) {
      setWeekOffset(prev => prev - 1)
    }
  }

  const weekRange = `${weekDates[0].date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} - ${weekDates[6].date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      {/* Week Navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setWeekOffset(prev => prev - 1)}
          className="p-2 hover:bg-[var(--muted)] rounded transition-colors"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="text-center flex-1">
          <div className="text-[12px] font-semibold text-[var(--muted-foreground)]">Week of</div>
          <div className="text-sm font-semibold text-[var(--foreground)]">{weekRange}</div>
        </div>
        <button
          onClick={() => setWeekOffset(prev => prev + 1)}
          className="p-2 hover:bg-[var(--muted)] rounded transition-colors"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Daily Cards */}
      <div className="space-y-3">
        {weekDates.map(({ date, dateStr }) => {
          const dayExpenses = expensesByDay[dateStr]
          const dayTotal = dayExpenses.reduce((sum, exp) => sum + exp.amount, 0)
          const dayName = date.toLocaleDateString('en-IN', { weekday: 'short' })

          return (
            <button
              key={dateStr}
              onClick={() => dayExpenses.length > 0 && onSelectDay(dateStr)}
              className={`w-full p-3 rounded-lg border transition-all text-left ${
                dayTotal > 0
                  ? 'border-[var(--primary)] bg-[var(--muted)]/50 hover:bg-[var(--muted)]/80'
                  : 'border-[var(--border)] bg-[var(--muted)]/20 hover:bg-[var(--muted)]/40'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[12px] font-semibold text-[var(--muted-foreground)]">{dayName}</div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">{date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</div>
                </div>
                <div className="flex items-center gap-2">
                  {dayTotal > 0 && (
                    <div className="text-right">
                      <div className="text-[14px] font-bold text-[var(--primary)]">₹{dayTotal.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-[var(--muted-foreground)]">{dayExpenses.length} transaction{dayExpenses.length !== 1 ? 's' : ''}</div>
                    </div>
                  )}
                  {dayExpenses.length > 0 && (
                    <div className="text-[var(--muted-foreground)]">
                      <ChevronRight size={16} />
                    </div>
                  )}
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
