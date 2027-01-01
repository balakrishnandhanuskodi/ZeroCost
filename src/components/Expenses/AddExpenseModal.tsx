import { useState, useEffect } from 'react'
import { EXPENSE_CATEGORIES, Expense, ExpenseInput } from '../../lib/expensesService'

interface AddExpenseModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (expense: ExpenseInput) => Promise<void>
  isLoading?: boolean
  /** When set, the modal edits this expense instead of adding a new one */
  expense?: Expense | null
}

const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function AddExpenseModal({ isOpen, onClose, onSubmit, isLoading = false, expense = null }: AddExpenseModalProps) {
  const isEdit = !!expense
  const today = localToday()
  const [formData, setFormData] = useState<ExpenseInput>({
    date: today,
    category: 'Food',
    description: '',
    amount: 0,
    notes: ''
  })
  const [customOtherCategory, setCustomOtherCategory] = useState('')
  const isOthersSelected = formData.category === 'Others' || (!EXPENSE_CATEGORIES.includes(formData.category as any) && formData.category !== 'Food')

  // Validation logic
  const isDescriptionEmpty = !formData.description || !formData.description.trim()
  const isAmountInvalid = formData.amount <= 0
  const isCategoryEmpty = isOthersSelected && !customOtherCategory.trim()
  const isFormValid = !isDescriptionEmpty && !isAmountInvalid && !isCategoryEmpty
  const validationErrors = [
    isDescriptionEmpty && 'Description is required',
    isAmountInvalid && 'Amount must be greater than 0',
    isCategoryEmpty && 'Please specify a category'
  ].filter(Boolean)

  // Load the expense being edited (or reset to a blank form) each time the modal opens
  useEffect(() => {
    if (!isOpen) return
    setFormData(expense
      ? { date: expense.date, category: expense.category as ExpenseInput['category'], description: expense.description, amount: expense.amount, notes: expense.notes || '' }
      : { date: localToday(), category: 'Food', description: '', amount: 0, notes: '' })
  }, [isOpen, expense])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.description || formData.amount <= 0) return
    if (isOthersSelected && !customOtherCategory.trim()) return

    try {
      await onSubmit(formData)
      setFormData({
        date: today,
        category: 'Food',
        description: '',
        amount: 0,
        notes: ''
      })
      onClose()
    } catch (error) {
      console.error(isEdit ? 'Error updating expense:' : 'Error adding expense:', error)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 w-full max-w-sm max-h-[90vh] overflow-y-auto"
      >
        <h3 className="font-display font-700 text-sm text-[var(--foreground)] mb-4">
          {isEdit ? 'Edit Expense' : 'Add Expense'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Validation Errors */}
          {validationErrors.length > 0 && (
            <div className="p-2 bg-amber-50 border border-amber-200 rounded text-amber-800 text-[11px]">
              <p className="font-semibold mb-1">Please fix:</p>
              <ul className="list-disc list-inside space-y-0.5">
                {validationErrors.map((error, idx) => (
                  <li key={idx}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Date */}
          <div>
            <label className="text-[11px] font-semibold text-[var(--muted-foreground)] uppercase mb-1 block">
              Date
            </label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-2 py-1.5 border border-[var(--border)] rounded bg-[var(--muted)] text-[var(--foreground)] text-[12px]"
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-[11px] font-semibold text-[var(--muted-foreground)] uppercase mb-1 block">
              Category
            </label>
            <select
              value={isOthersSelected ? 'Others' : formData.category}
              onChange={(e) => {
                if (e.target.value === 'Others') {
                  setFormData({ ...formData, category: 'Others' })
                  setCustomOtherCategory('')
                } else {
                  setFormData({ ...formData, category: e.target.value })
                  setCustomOtherCategory('')
                }
              }}
              className="w-full px-2 py-1.5 border border-[var(--border)] rounded bg-[var(--muted)] text-[var(--foreground)] text-[12px]"
            >
              {EXPENSE_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Custom Other Category */}
          {isOthersSelected && (
            <div>
              <label className="text-[11px] font-semibold text-[var(--muted-foreground)] uppercase mb-1 block">
                Specify Category
              </label>
              <input
                type="text"
                value={customOtherCategory || (isEdit && !EXPENSE_CATEGORIES.includes(formData.category as any) ? formData.category : '')}
                onChange={(e) => {
                  const value = e.target.value
                  setCustomOtherCategory(value)
                  setFormData({ ...formData, category: value })
                }}
                placeholder="e.g., Medical, Insurance, Gifts"
                className="w-full px-2 py-1.5 border border-[var(--border)] rounded bg-[var(--muted)] text-[var(--foreground)] text-[12px]"
              />
            </div>
          )}

          {/* Description */}
          <div>
            <label className="text-[11px] font-semibold text-[var(--muted-foreground)] uppercase mb-1 block">
              Description
            </label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Merchant or description"
              className="w-full px-2 py-1.5 border border-[var(--border)] rounded bg-[var(--muted)] text-[var(--foreground)] text-[12px]"
            />
          </div>

          {/* Amount */}
          <div>
            <label className="text-[11px] font-semibold text-[var(--muted-foreground)] uppercase mb-1 block">
              Amount (₹)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              value={formData.amount || ''}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
              placeholder="0"
              className="w-full px-2 py-1.5 border border-[var(--border)] rounded bg-[var(--muted)] text-[var(--foreground)] text-[12px]"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="text-[11px] font-semibold text-[var(--muted-foreground)] uppercase mb-1 block">
              Notes (Optional)
            </label>
            <textarea
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any notes..."
              className="w-full px-2 py-1.5 border border-[var(--border)] rounded bg-[var(--muted)] text-[var(--foreground)] text-[12px] resize-none h-16"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-3 py-2 rounded border border-[var(--border)] text-[12px] font-semibold text-[var(--foreground)] hover:bg-[var(--muted)] disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !isFormValid}
              title={!isFormValid ? validationErrors[0] : ''}
              className="flex-1 px-3 py-2 rounded bg-[var(--primary)] text-white text-[12px] font-semibold hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              {isEdit ? (isLoading ? 'Saving...' : 'Save Changes') : (isLoading ? 'Adding...' : 'Add Expense')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
