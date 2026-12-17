import { useEffect } from 'react'
import { Pencil, Trash2, X, Landmark } from 'lucide-react'
import { isEmiExpense } from '../../lib/emiService'
import { Expense } from '../../lib/expensesService'

interface DayExpensesModalProps {
  date: string | null
  expenses: Expense[]
  onClose: () => void
  onEditExpense: (expense: Expense) => void
  onDeleteExpense: (id: string) => void
  isLoading?: boolean
}

const CATEGORY_COLORS: Record<string, string> = {
  'Food': 'bg-orange-100 dark:bg-orange-900/30',
  'Shopping': 'bg-blue-100 dark:bg-blue-900/30',
  'Travel': 'bg-green-100 dark:bg-green-900/30',
  'Petrol Expense': 'bg-red-100 dark:bg-red-900/30',
  'Bills': 'bg-purple-100 dark:bg-purple-900/30',
  'Sports': 'bg-pink-100 dark:bg-pink-900/30',
  'Others': 'bg-gray-100 dark:bg-gray-900/30',
  'Transfer': 'bg-indigo-100 dark:bg-indigo-900/30',
  'EMI': 'bg-amber-100 dark:bg-amber-900/30',
}

export default function DayExpensesModal({ date, expenses, onClose, onEditExpense, onDeleteExpense, isLoading = false }: DayExpensesModalProps) {
  const isOpen = date !== null

  // Close on Escape and stop the page behind from scrolling while open
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])

  if (!isOpen || !date) return null

  const [y, m, d] = date.split('-').map(Number)
  const heading = new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })
  const total = expenses.reduce((sum, exp) => sum + exp.amount, 0)

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Expenses for ${heading}`}
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card)] border border-[var(--border)] w-full sm:max-w-lg rounded-t-2xl sm:rounded-lg flex flex-col max-h-[85vh] sm:max-h-[80vh] shadow-xl"
      >
        {/* Grab handle (mobile) */}
        <div className="sm:hidden flex justify-center pt-2">
          <div className="w-10 h-1 rounded-full bg-[var(--border)]" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 pt-3 sm:pt-4 pb-3 border-b border-[var(--border)]">
          <div>
            <div className="text-[15px] font-semibold text-[var(--foreground)]">{heading}</div>
            <div className="text-[12px] text-[var(--muted-foreground)]">
              {expenses.length} transaction{expenses.length !== 1 ? 's' : ''}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 -mr-2 -mt-1 rounded hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
          >
            <X size={20} />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {expenses.length === 0 && (
            <p className="text-[12px] text-center text-[var(--muted-foreground)] py-6">No expenses left for this day.</p>
          )}
          {expenses.map(exp => (
            <div
              key={exp.id}
              className={`flex items-center justify-between gap-3 p-3 rounded-lg ${CATEGORY_COLORS[exp.category] || CATEGORY_COLORS['Others']}`}
            >
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-[var(--foreground)] truncate">{exp.description}</div>
                <div className="text-[11px] text-[var(--muted-foreground)]">{exp.category}</div>
                {exp.notes && (
                  <div className="text-[11px] text-[var(--muted-foreground)] mt-0.5 line-clamp-2">{exp.notes}</div>
                )}
              </div>
              <div className="text-[14px] font-bold text-[var(--foreground)] whitespace-nowrap">
                ₹{exp.amount.toLocaleString('en-IN')}
              </div>
              {isEmiExpense(exp) ? (
                <div
                  className="flex items-center gap-1 flex-shrink-0 text-[10px] font-semibold px-2 py-1 rounded bg-white/60 dark:bg-black/20 text-amber-800 dark:text-amber-300"
                  title="Added automatically from Loans. Change it on the Loans page."
                >
                  <Landmark size={12} /> Auto
                </div>
              ) : (
              <div className="flex items-center flex-shrink-0">
                <button
                  onClick={() => onEditExpense(exp)}
                  disabled={isLoading}
                  aria-label={`Edit ${exp.description}`}
                  title="Edit"
                  className="p-2 rounded text-[var(--primary)] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => onDeleteExpense(exp.id)}
                  disabled={isLoading}
                  aria-label={`Delete ${exp.description}`}
                  title="Delete"
                  className="p-2 rounded text-red-600 dark:text-red-400 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer total */}
        <div className="px-4 py-3 border-t border-[var(--border)] flex justify-between items-center pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <span className="text-[13px] font-semibold text-[var(--foreground)]">Daily Total</span>
          <span className="text-[17px] font-bold text-[var(--primary)]">₹{total.toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>
  )
}
