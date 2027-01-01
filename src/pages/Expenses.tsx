import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import AddExpenseModal from '../components/Expenses/AddExpenseModal'
import ImportExpensesModal from '../components/Expenses/ImportExpensesModal'
import CalendarView from '../components/Expenses/CalendarView'
import WeekView from '../components/Expenses/WeekView'
import DayExpensesModal from '../components/Expenses/DayExpensesModal'
import ExpenseSummary from '../components/Expenses/ExpenseSummary'
import { getExpensesWithEmiByMonth } from '../lib/emiService'
import { getMonthlyStats, addExpense, updateExpense, deleteExpense, type Expense, type ExpenseInput } from '../lib/expensesService'

export default function Expenses() {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const closeDayModal = useCallback(() => setSelectedDate(null), [])

  const today = new Date()
  const [selectedMonth, setSelectedMonth] = useState({ year: today.getFullYear(), month: today.getMonth() + 1 })

  useEffect(() => {
    if (user) {
      loadExpenses()
    }
  }, [user, selectedMonth])

  const loadExpenses = async () => {
    if (!user) return
    setIsLoading(true)
    try {
      const data = await getExpensesWithEmiByMonth(user.id, selectedMonth.year, selectedMonth.month)
      setExpenses(data)
    } catch (err) {
      console.error('Failed to load expenses:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddExpense = async (expense: ExpenseInput) => {
    if (!user) return
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      await addExpense(user.id, expense)
      await loadExpenses()
      setIsModalOpen(false)
    } catch (err) {
      console.error('Error adding expense:', err)
      setErrorMessage('Failed to add expense. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleImportExpenses = async (expenses: ExpenseInput[]) => {
    if (!user) return
    setIsSubmitting(true)
    try {
      await Promise.all(expenses.map(exp => addExpense(user.id, exp)))
      await loadExpenses()
    } catch (err) {
      console.error('Error importing expenses:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateExpense = async (updates: ExpenseInput) => {
    if (!editingExpense) return
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      await updateExpense(editingExpense.id, updates)
      await loadExpenses()
      setEditingExpense(null)
    } catch (err) {
      console.error('Error updating expense:', err)
      setErrorMessage('Failed to update expense. Please try again.')
      throw err
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm('Delete this expense?')) return
    try {
      await deleteExpense(expenseId)
      await loadExpenses()
    } catch (err) {
      console.error('Error deleting expense:', err)
    }
  }

  const handlePrevMonth = () => {
    if (selectedMonth.month === 1) {
      setSelectedMonth({ year: selectedMonth.year - 1, month: 12 })
    } else {
      setSelectedMonth({ year: selectedMonth.year, month: selectedMonth.month - 1 })
    }
  }

  const handleNextMonth = () => {
    if (selectedMonth.month === 12) {
      setSelectedMonth({ year: selectedMonth.year + 1, month: 1 })
    } else {
      setSelectedMonth({ year: selectedMonth.year, month: selectedMonth.month + 1 })
    }
  }

  const monthYear = new Date(selectedMonth.year, selectedMonth.month - 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  })

  // Calculate stats
  let stats = { totalAmount: 0, categoryBreakdown: {}, topMerchants: [], averageDaily: 0, transactionCount: 0 }
  if (expenses.length > 0) {
    stats.totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0)
    stats.categoryBreakdown = expenses.reduce((acc, exp) => {
      if (!acc[exp.category]) acc[exp.category] = { amount: 0, count: 0 }
      acc[exp.category].amount += exp.amount
      acc[exp.category].count += 1
      return acc
    }, {} as Record<string, { amount: number; count: number }>)
    stats.averageDaily = stats.totalAmount / new Set(expenses.map(e => e.date)).size
    stats.transactionCount = expenses.length
  }

  return (
    <div className="p-4 pb-20">
      {/* Error Alert */}
      {errorMessage && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start justify-between">
          <p className="text-sm text-red-700">{errorMessage}</p>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-red-500 hover:text-red-700 ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-700 text-[var(--foreground)] mb-1">
            Expenses
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Track your daily spending
          </p>
        </div>
        <button
          onClick={() => setIsImportModalOpen(true)}
          className="px-3 py-2 rounded border border-[var(--border)] text-[12px] font-semibold text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors whitespace-nowrap"
        >
          📋 Import
        </button>
      </div>

      {/* Month Navigation - Desktop Only */}
      <div className="hidden md:flex items-center justify-between mb-4 gap-2">
        <button
          onClick={handlePrevMonth}
          className="p-2 hover:bg-[var(--muted)] rounded transition-colors"
        >
          ←
        </button>
        <p className="text-sm font-semibold text-[var(--foreground)] flex-1 text-center">
          {monthYear}
        </p>
        <button
          onClick={handleNextMonth}
          className="p-2 hover:bg-[var(--muted)] rounded transition-colors"
        >
          →
        </button>
      </div>

      {/* Summary Card */}
      {!isLoading && (
        <div className="mb-4">
          <ExpenseSummary
            totalAmount={stats.totalAmount}
            categoryBreakdown={stats.categoryBreakdown}
            transactionCount={stats.transactionCount}
            averageDaily={stats.averageDaily}
            onAddClick={() => setIsModalOpen(true)}
          />
        </div>
      )}

      {/* Expense Views */}
      {isLoading ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 text-center">
          <div className="w-8 h-8 rounded-full bg-[var(--muted)] mx-auto mb-2 animate-pulse" />
          <p className="text-xs text-[var(--muted-foreground)]">Loading expenses...</p>
        </div>
      ) : (
        <>
          {/* Desktop Calendar View */}
          <div className="hidden md:block">
            <CalendarView
              expenses={expenses}
              selectedMonth={selectedMonth}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onSelectDay={setSelectedDate}
              selectedDate={selectedDate}
            />
          </div>

          {/* Mobile Week View */}
          <div className="md:hidden">
            <WeekView
              expenses={expenses}
              onSelectDay={setSelectedDate}
            />
          </div>
        </>
      )}

      {/* Day Details Modal (desktop: centered, mobile: bottom sheet) */}
      <DayExpensesModal
        date={editingExpense ? null : selectedDate}
        expenses={selectedDate ? expenses.filter(e => e.date === selectedDate) : []}
        onClose={closeDayModal}
        onEditExpense={setEditingExpense}
        onDeleteExpense={handleDeleteExpense}
        isLoading={isSubmitting}
      />

      {/* Edit Expense Modal */}
      <AddExpenseModal
        isOpen={editingExpense !== null}
        expense={editingExpense}
        onClose={() => setEditingExpense(null)}
        onSubmit={handleUpdateExpense}
        isLoading={isSubmitting}
      />

      {/* Add Expense Modal */}
      <AddExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleAddExpense}
        isLoading={isSubmitting}
      />

      {/* Import Expenses Modal */}
      <ImportExpensesModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportExpenses}
        isLoading={isSubmitting}
      />
    </div>
  )
}
