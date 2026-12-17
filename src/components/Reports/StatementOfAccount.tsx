import { useState, useEffect, useMemo } from 'react'
import { Download, Printer, Search } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { buildStatement, type Statement, type LedgerEntry } from '../../lib/soaService'

type Preset = 'this-month' | 'last-month' | 'last-3-months' | 'this-fy' | 'last-fy' | 'custom'
type Show = 'all' | 'income' | 'expense'

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const STARTING_BALANCE_KEY = 'zerocost.soa.startingBalance'

// Indian financial year runs April to March
function presetRange(p: Preset): { from: string; to: string } | null {
  const t = new Date()
  const y = t.getFullYear()
  const m = t.getMonth()
  const fyStart = m >= 3 ? y : y - 1
  switch (p) {
    case 'this-month': return { from: ymd(new Date(y, m, 1)), to: ymd(new Date(y, m + 1, 0)) }
    case 'last-month': return { from: ymd(new Date(y, m - 1, 1)), to: ymd(new Date(y, m, 0)) }
    case 'last-3-months': return { from: ymd(new Date(y, m - 2, 1)), to: ymd(new Date(y, m + 1, 0)) }
    case 'this-fy': return { from: `${fyStart}-04-01`, to: `${fyStart + 1}-03-31` }
    case 'last-fy': return { from: `${fyStart - 1}-04-01`, to: `${fyStart}-03-31` }
    default: return null
  }
}

const inr = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const balanceLabel = (n: number) => `${inr(Math.abs(n))} ${n < 0 ? 'Dr' : 'Cr'}`
const fmtDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

export default function StatementOfAccount() {
  const { user } = useAuth()
  const [preset, setPreset] = useState<Preset>('this-month')
  const [from, setFrom] = useState(presetRange('this-month')!.from)
  const [to, setTo] = useState(presetRange('this-month')!.to)
  const [show, setShow] = useState<Show>('all')
  const [query, setQuery] = useState('')
  const [startingBalance, setStartingBalance] = useState<number>(() => {
    try { return Number(localStorage.getItem(STARTING_BALANCE_KEY)) || 0 } catch { return 0 }
  })
  const [includeEmi, setIncludeEmi] = useState(true)
  const [statement, setStatement] = useState<Statement | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const r = presetRange(preset)
    if (r) { setFrom(r.from); setTo(r.to) }
  }, [preset])

  useEffect(() => {
    try { localStorage.setItem(STARTING_BALANCE_KEY, String(startingBalance || 0)) } catch { /* storage unavailable */ }
  }, [startingBalance])

  useEffect(() => {
    if (!user || !from || !to || from > to) return
    let cancelled = false
    setIsLoading(true)
    setError(null)
    buildStatement(user.id, from, to, startingBalance, includeEmi)
      .then(s => { if (!cancelled) setStatement(s) })
      .catch(err => { console.error('Failed to build statement:', err); if (!cancelled) setError('Could not build the statement.') })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [user, from, to, startingBalance, includeEmi])

  const visible: LedgerEntry[] = useMemo(() => {
    if (!statement) return []
    const q = query.trim().toLowerCase()
    return statement.entries.filter(e =>
      (show === 'all' || e.type === show) &&
      (!q || e.particulars.toLowerCase().includes(q) || e.head.toLowerCase().includes(q)))
  }, [statement, show, query])

  const periodLabel = `${fmtDate(from)} to ${fmtDate(to)}`
  const holder = (user as any)?.user_metadata?.full_name || (user as any)?.email || ''

  const exportCsv = () => {
    if (!statement) return
    const q = (s: string) => `"${String(s ?? '').replace(/"/g, '""')}"`
    const lines = [
      ['Statement of Account', periodLabel].map(q).join(','),
      '',
      ['Date', 'Particulars', 'Category / Source', 'Type', 'Debit (Out)', 'Credit (In)', 'Balance'].map(q).join(','),
      [statement.from, 'Opening Balance', '', '', '', '', statement.openingBalance.toFixed(2)].map(q).join(','),
      ...visible.map(e => [e.date, e.particulars, e.head, e.type === 'income' ? 'Income' : e.auto ? 'EMI (auto)' : 'Expense',
        e.debit ? e.debit.toFixed(2) : '', e.credit ? e.credit.toFixed(2) : '', e.balance.toFixed(2)].map(q).join(',')),
      ['', 'Total', '', '', statement.totalDebit.toFixed(2), statement.totalCredit.toFixed(2), ''].map(q).join(','),
      [statement.to, 'Closing Balance', '', '', '', '', statement.closingBalance.toFixed(2)].map(q).join(','),
    ]
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `SOA_${statement.from}_to_${statement.to}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const printStatement = () => {
    if (!statement) return
    const rows = visible.map(e => `<tr>
      <td>${fmtDate(e.date)}</td><td>${escapeHtml(e.particulars)}<div class="sub">${escapeHtml(e.head)}</div></td>
      <td class="n">${e.debit ? inr(e.debit) : ''}</td><td class="n">${e.credit ? inr(e.credit) : ''}</td>
      <td class="n">${balanceLabel(e.balance)}</td></tr>`).join('')
    const html = `<!doctype html><html><head><title>Statement of Account ${statement.from} to ${statement.to}</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111;margin:24px;font-size:12px}
h1{font-size:18px;margin:0}.meta{color:#555;margin:4px 0 16px}
.sum{display:flex;gap:24px;margin-bottom:16px}.sum div{font-size:11px;color:#555}.sum b{display:block;font-size:14px;color:#111}
table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#f3f4f6;font-size:11px;text-transform:uppercase}.n{text-align:right;white-space:nowrap}.sub{color:#666;font-size:10px}
tr.b td{font-weight:600;background:#fafafa}thead{display:table-header-group}
</style></head><body>
<h1>Statement of Account</h1>
<div class="meta">${escapeHtml(holder)}${holder ? ' · ' : ''}${periodLabel}</div>
<div class="sum"><div>Opening Balance<b>₹${balanceLabel(statement.openingBalance)}</b></div>
<div>Total Credits (In)<b>₹${inr(statement.totalCredit)}</b></div>
<div>Total Debits (Out)<b>₹${inr(statement.totalDebit)}</b></div>
<div>Closing Balance<b>₹${balanceLabel(statement.closingBalance)}</b></div></div>
<table><thead><tr><th>Date</th><th>Particulars</th><th class="n">Debit (₹)</th><th class="n">Credit (₹)</th><th class="n">Balance (₹)</th></tr></thead><tbody>
<tr class="b"><td>${fmtDate(statement.from)}</td><td>Opening Balance</td><td></td><td></td><td class="n">${balanceLabel(statement.openingBalance)}</td></tr>
${rows}
<tr class="b"><td></td><td>Total</td><td class="n">${inr(statement.totalDebit)}</td><td class="n">${inr(statement.totalCredit)}</td><td></td></tr>
<tr class="b"><td>${fmtDate(statement.to)}</td><td>Closing Balance</td><td></td><td></td><td class="n">${balanceLabel(statement.closingBalance)}</td></tr>
</tbody></table></body></html>`
    const w = window.open('', '_blank')
    if (!w) { alert('Please allow pop-ups to print the statement.'); return }
    w.document.write(html)
    w.document.close()
    w.focus()
    setTimeout(() => w.print(), 300)
  }

  const ctrl = 'px-2 py-2 border border-[var(--border)] rounded bg-[var(--muted)] text-[var(--foreground)] text-[12px]'
  const tile = (label: string, value: string, cls = 'text-[var(--foreground)]') => (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-3">
      <div className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">{label}</div>
      <div className={`text-[15px] md:text-[17px] font-bold ${cls}`}>{value}</div>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-3 md:p-4 space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <label className="col-span-2 md:col-span-1 flex flex-col gap-1">
            <span className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Period</span>
            <select value={preset} onChange={e => setPreset(e.target.value as Preset)} className={ctrl}>
              <option value="this-month">This month</option>
              <option value="last-month">Last month</option>
              <option value="last-3-months">Last 3 months</option>
              <option value="this-fy">This financial year</option>
              <option value="last-fy">Last financial year</option>
              <option value="custom">Custom dates</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">From</span>
            <input type="date" value={from} max={to} onChange={e => { setPreset('custom'); setFrom(e.target.value) }} className={ctrl} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">To</span>
            <input type="date" value={to} min={from} onChange={e => { setPreset('custom'); setTo(e.target.value) }} className={ctrl} />
          </label>
          <label className="col-span-2 md:col-span-1 flex flex-col gap-1">
            <span className="text-[10px] font-semibold uppercase text-[var(--muted-foreground)]">Starting balance (₹)</span>
            <input
              type="number"
              inputMode="decimal"
              value={startingBalance || ''}
              onChange={e => setStartingBalance(parseFloat(e.target.value) || 0)}
              placeholder="Cash/bank before first entry"
              className={ctrl}
            />
          </label>
        </div>
        <div className="flex flex-col md:flex-row gap-2 md:items-center">
          <div className="flex rounded border border-[var(--border)] overflow-hidden text-[12px] font-semibold self-start">
            {(['all', 'income', 'expense'] as Show[]).map(s => (
              <button
                key={s}
                onClick={() => setShow(s)}
                className={`px-3 py-1.5 ${show === s ? 'bg-[var(--primary)] text-white' : 'text-[var(--foreground)] hover:bg-[var(--muted)]'}`}
              >
                {s === 'all' ? 'All' : s === 'income' ? 'Credits' : 'Debits'}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-[12px] font-semibold text-[var(--foreground)] whitespace-nowrap cursor-pointer select-none">
            <input type="checkbox" checked={includeEmi} onChange={e => setIncludeEmi(e.target.checked)} className="w-4 h-4 accent-[var(--primary)]" />
            Include loan EMIs
          </label>
          <div className="relative flex-1">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search particulars, category or source" className={`${ctrl} w-full pl-7`} />
          </div>
          <div className="flex gap-2">
            <button onClick={exportCsv} disabled={!statement} className="flex-1 md:flex-none flex items-center justify-center gap-1 px-3 py-2 rounded border border-[var(--border)] text-[12px] font-semibold text-[var(--foreground)] hover:bg-[var(--muted)] disabled:opacity-50">
              <Download size={14} /> CSV
            </button>
            <button onClick={printStatement} disabled={!statement} className="flex-1 md:flex-none flex items-center justify-center gap-1 px-3 py-2 rounded bg-[var(--primary)] text-white text-[12px] font-semibold hover:opacity-90 disabled:opacity-50">
              <Printer size={14} /> Print / PDF
            </button>
          </div>
        </div>
      </div>

      {statement && !statement.incomeAvailable && (
        <div className="text-[12px] p-3 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300">
          Income isn't set up in the database yet, so this statement shows expenses only. Run <code>supabase/migrations/011_create_income_table.sql</code> in Supabase.
        </div>
      )}

      {error && <div className="text-[12px] p-3 rounded-lg border border-red-300 text-red-700">{error}</div>}

      {isLoading && !statement ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 text-center text-xs text-[var(--muted-foreground)]">Building statement...</div>
      ) : statement && (
        <div className={isLoading ? 'opacity-60 transition-opacity' : ''}>
          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
            {tile('Opening Balance', `₹${balanceLabel(statement.openingBalance)}`)}
            {tile('Total Credits (In)', `₹${inr(statement.totalCredit)}`, 'text-emerald-600 dark:text-emerald-400')}
            {tile('Total Debits (Out)', `₹${inr(statement.totalDebit)}`, 'text-red-600 dark:text-red-400')}
            {tile('Closing Balance', `₹${balanceLabel(statement.closingBalance)}`, statement.closingBalance < 0 ? 'text-red-600 dark:text-red-400' : 'text-[var(--primary)]')}
          </div>

          {statement.emiCount > 0 && (
            <p className="text-[11px] text-[var(--muted-foreground)] mb-3">
              Includes {statement.emiCount} loan EMI{statement.emiCount !== 1 ? 's' : ''} (₹{inr(statement.emiTotal)}) added automatically from Loans for EMIs marked as paid.
            </p>
          )}

          {/* Desktop ledger table */}
          <div className="hidden md:block bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden">
            <div className="max-h-[65vh] overflow-auto">
              <table className="w-full text-[12px]">
                <thead className="sticky top-0 bg-[var(--muted)] text-[10px] uppercase text-[var(--muted-foreground)]">
                  <tr>
                    <th className="text-left px-3 py-2 w-28">Date</th>
                    <th className="text-left px-3 py-2">Particulars</th>
                    <th className="text-left px-3 py-2 w-36">Category / Source</th>
                    <th className="text-right px-3 py-2 w-32">Debit (₹)</th>
                    <th className="text-right px-3 py-2 w-32">Credit (₹)</th>
                    <th className="text-right px-3 py-2 w-36">Balance (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  <tr className="bg-[var(--muted)]/40 font-semibold">
                    <td className="px-3 py-2">{fmtDate(statement.from)}</td>
                    <td className="px-3 py-2" colSpan={4}>Opening Balance</td>
                    <td className="px-3 py-2 text-right">{balanceLabel(statement.openingBalance)}</td>
                  </tr>
                  {visible.map(e => (
                    <tr key={e.id} className="hover:bg-[var(--muted)]/30">
                      <td className="px-3 py-2 whitespace-nowrap text-[var(--muted-foreground)]">{fmtDate(e.date)}</td>
                      <td className="px-3 py-2 text-[var(--foreground)]">
                        {e.particulars}
                        {e.auto && <span className="ml-2 text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 align-middle">AUTO · LOANS</span>}
                      </td>
                      <td className="px-3 py-2 text-[var(--muted-foreground)]">{e.head}</td>
                      <td className="px-3 py-2 text-right text-red-600 dark:text-red-400">{e.debit ? inr(e.debit) : ''}</td>
                      <td className="px-3 py-2 text-right text-emerald-600 dark:text-emerald-400">{e.credit ? inr(e.credit) : ''}</td>
                      <td className={`px-3 py-2 text-right font-medium ${e.balance < 0 ? 'text-red-600 dark:text-red-400' : 'text-[var(--foreground)]'}`}>{balanceLabel(e.balance)}</td>
                    </tr>
                  ))}
                  {visible.length === 0 && (
                    <tr><td colSpan={6} className="px-3 py-6 text-center text-[var(--muted-foreground)]">No transactions in this period.</td></tr>
                  )}
                  <tr className="bg-[var(--muted)]/40 font-semibold">
                    <td className="px-3 py-2" />
                    <td className="px-3 py-2" colSpan={2}>Total</td>
                    <td className="px-3 py-2 text-right text-red-600 dark:text-red-400">{inr(statement.totalDebit)}</td>
                    <td className="px-3 py-2 text-right text-emerald-600 dark:text-emerald-400">{inr(statement.totalCredit)}</td>
                    <td className="px-3 py-2" />
                  </tr>
                  <tr className="bg-[var(--muted)]/40 font-semibold">
                    <td className="px-3 py-2">{fmtDate(statement.to)}</td>
                    <td className="px-3 py-2" colSpan={4}>Closing Balance</td>
                    <td className="px-3 py-2 text-right">{balanceLabel(statement.closingBalance)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile ledger cards */}
          <div className="md:hidden bg-[var(--card)] border border-[var(--border)] rounded-lg divide-y divide-[var(--border)]">
            <div className="flex justify-between p-3 text-[12px] font-semibold bg-[var(--muted)]/40">
              <span>Opening · {fmtDate(statement.from)}</span><span>₹{balanceLabel(statement.openingBalance)}</span>
            </div>
            {visible.map(e => (
              <div key={e.id} className="p-3 flex gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-[var(--foreground)] truncate">{e.particulars}</div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">
                    {fmtDate(e.date)} · {e.head}
                    {e.auto && <span className="ml-1 text-[9px] font-semibold px-1 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300">AUTO</span>}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className={`text-[13px] font-bold ${e.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {e.type === 'income' ? '+' : '−'}₹{inr(e.credit || e.debit)}
                  </div>
                  <div className="text-[10px] text-[var(--muted-foreground)]">Bal ₹{balanceLabel(e.balance)}</div>
                </div>
              </div>
            ))}
            {visible.length === 0 && <div className="p-6 text-center text-[12px] text-[var(--muted-foreground)]">No transactions in this period.</div>}
            <div className="flex justify-between p-3 text-[12px] font-semibold bg-[var(--muted)]/40">
              <span>Closing · {fmtDate(statement.to)}</span><span>₹{balanceLabel(statement.closingBalance)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
