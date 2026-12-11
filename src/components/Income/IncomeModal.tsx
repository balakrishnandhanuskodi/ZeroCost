import { useState, useEffect } from 'react'
import { INCOME_SOURCES, Income, IncomeInput } from '../../lib/incomeService'

interface IncomeModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (income: IncomeInput) => Promise<void>
  isLoading?: boolean
  /** When set, the modal edits this entry instead of adding a new one */
  income?: Income | null
}

const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const blank = (): IncomeInput => ({ date: localToday(), source: 'Salary', description: '', amount: 0, notes: '' })

export default function IncomeModal({ isOpen, onClose, onSubmit, isLoading = false, income = null }: IncomeModalProps) {
  const isEdit = !!income
  const [formData, setFormData] = useState<IncomeInput>(blank())

  useEffect(() => {
    if (!isOpen) return
    setFormData(income
      ? { date: income.date, source: income.source, description: income.description, amount: income.amount, notes: income.notes || '' }
      : blank())
  }, [isOpen, income])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.description || formData.amount <= 0) return
    try {
      await onSubmit(formData)
      onClose()
    } catch (error) {
      console.error('Error saving income:', error)
    }
  }

  if (!isOpen) return null

  const inputCls = 'w-full px-2 py-2 border border-[var(--border)] rounded bg-[var(--muted)] text-[var(--foreground)] text-[13px]'
  const labelCls = 'text-[11px] font-semibold text-[var(--muted-foreground)] uppercase mb-1 block'

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 w-full max-w-sm max-h-[90vh] overflow-y-auto"
      >
        <h3 className="font-display font-700 text-sm text-[var(--foreground)] mb-4">
          {isEdit ? 'Edit Income' : 'Add Income'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={labelCls}>Date</label>
            <input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Source of Income</label>
            <select value={formData.source} onChange={(e) => setFormData({ ...formData, source: e.target.value as IncomeInput['source'] })} className={inputCls}>
              {INCOME_SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="e.g. December salary, received from Ravi"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Amount (₹)</label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              value={formData.amount || ''}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
              placeholder="0"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Notes (Optional)</label>
            <textarea
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any notes..."
              className={`${inputCls} resize-none h-16`}
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-3 py-2 rounded border border-[var(--border)] text-[12px] font-semibold text-[var(--foreground)] hover:bg-[var(--muted)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !formData.description || formData.amount <= 0}
              className="flex-1 px-3 py-2 rounded bg-emerald-600 text-white text-[12px] font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {isEdit ? (isLoading ? 'Saving...' : 'Save Changes') : (isLoading ? 'Adding...' : 'Add Income')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
