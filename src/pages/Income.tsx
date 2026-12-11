import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Trash2, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import IncomeModal from '../components/Income/IncomeModal'
import { getIncomeByDateRange, addIncome, updateIncome, deleteIncome, type Income, type IncomeInput } from '../lib/incomeService'

const pad = (n: number) => String(n).padStart(2, '0')

export default function IncomePage() {
  const { user } = useAuth()
  const today = new Date()
  const [month, setMonth] = useState({ year: today.getFullYear(), month: today.getMonth() + 1 })
  const [items, setItems] = useState<Income[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Income | null>(null)

  const start = `${month.year}-${pad(month.month)}-01`
  const end = `${month.year}-${pad(month.month)}-${pad(new Date(month.year, month.month, 0).getDate())}`

  const load = async () => {
    if (!user) return
    setIsLoading(true)
    setError(null)
    try {
      setItems(await getIncomeByDateRange(user.id, start, end))
    } catch (err: any) {
      console.error('Failed to load income:', err)
      setError(err?.message?.includes('income')
        ? 'The income table is not set up yet. Run supabase/migrations/011_create_income_table.sql in Supabase.'
        : 'Could not load income.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { load() }, [user, start])

  const handleSubmit = async (data: IncomeInput) => {
    if (!user) return
    setIsSubmitting(true)
    try {
      if (editing) await updateIncome(editing.id, data)
      else await addIncome(user.id, data)
      await load()
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this income entry?')) return
    try {
      await deleteIncome(id)
      await load()
    } catch (err) {
      console.error('Error deleting income:', err)
    }
  }

  const shiftMonth = (delta: number) => {
    const d = new Date(month.year, month.month - 1 + delta, 1)
    setMonth({ year: d.getFullYear(), month: d.getMonth() + 1 })
  }

  const total = items.reduce((s, i) => s + i.amount, 0)
  const bySource = items.reduce((acc, i) => {
    acc[i.source] = (acc[i.source] || 0) + i.amount
    return acc
  }, {} as Record<string, number>)
  const monthLabel = new Date(month.year, month.month - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const fmt = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

  return (
    <div className="p-4 md:p-6 pb-24 md:pb-8 max-w-4xl">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-700 text-[var(--foreground)] mb-1">Income</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Money received and where it came from</p>
        </div>
        <button
          onClick={() => { setEditing(null); setModalOpen(true) }}
          className="flex items-center gap-1 px-3 py-2 rounded bg-emerald-600 text-white text-[12px] font-semibold hover:opacity-90 whitespace-nowrap"
        >
          <Plus size={14} /> Add Income
        </button>
      </div>

      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4 bg-[var(--card)] border border-[var(--border)] rounded-lg p-2">
        <button onClick={() => shiftMonth(-1)} aria-label="Previous month" className="p-2 hover:bg-[var(--muted)] rounded"><ChevronLeft size={18} /></button>
        <span className="text-sm font-semibold text-[var(--foreground)]">{monthLabel}</span>
        <button onClick={() => shiftMonth(1)} aria-label="Next month" className="p-2 hover:bg-[var(--muted)] rounded"><ChevronRight size={18} /></button>
      </div>

      {/* Summary */}
      <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-lg p-4 mb-4">
        <div className="text-[11px] font-semibold uppercase text-emerald-700 dark:text-emerald-300">Total Income</div>
        <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{fmt(total)}</div>
        {Object.keys(bySource).length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {Object.entries(bySource).sort((a, b) => b[1] - a[1]).map(([src, amt]) => (
              <span key={src} className="text-[11px] px-2 py-1 rounded bg-white/70 dark:bg-black/20 text-[var(--foreground)]">
                {src}: <b>{fmt(amt)}</b>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* List */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg">
        {isLoading ? (
          <p className="text-xs text-center text-[var(--muted-foreground)] p-6">Loading income...</p>
        ) : error ? (
          <p className="text-xs text-center text-red-600 p-6">{error}</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-center text-[var(--muted-foreground)] p-6">No income recorded for {monthLabel}.</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {items.map(item => (
              <li key={item.id} className="flex items-center gap-3 p-3">
                <div className="w-12 text-center flex-shrink-0">
                  <div className="text-[16px] font-bold text-[var(--foreground)] leading-none">{Number(item.date.slice(8))}</div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">
                    {new Date(item.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' })}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-[var(--foreground)] truncate">{item.description}</div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">{item.source}</div>
                </div>
                <div className="text-[14px] font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">+{fmt(item.amount)}</div>
                <div className="flex flex-shrink-0">
                  <button onClick={() => { setEditing(item); setModalOpen(true) }} aria-label="Edit" className="p-2 rounded text-[var(--primary)] hover:bg-[var(--muted)]"><Pencil size={16} /></button>
                  <button onClick={() => handleDelete(item.id)} aria-label="Delete" className="p-2 rounded text-red-600 hover:bg-[var(--muted)]"><Trash2 size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <IncomeModal
        isOpen={modalOpen}
        income={editing}
        onClose={() => { setModalOpen(false); setEditing(null) }}
        onSubmit={handleSubmit}
        isLoading={isSubmitting}
      />
    </div>
  )
}
