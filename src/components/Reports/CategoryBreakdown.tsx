import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'

interface CategoryBreakdownProps {
  categoryBreakdown: Record<string, { amount: number; percentage: number; count: number }>
  topCategories: Array<{ name: string; amount: number; percentage: number }>
}

const CATEGORY_COLORS: Record<string, string> = {
  'Food': '#f97316',
  'Shopping': '#3b82f6',
  'Travel': '#10b981',
  'Petrol Expense': '#ef4444',
  'Bills': '#a855f7',
  'Sports': '#ec4899',
  'Others': '#6b7280',
  'Transfer': '#6366f1',
  'EMI': '#d97706',
}

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null
  const data = payload[0].payload
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-2 shadow-lg text-xs">
      <div className="font-semibold text-[var(--foreground)]">{data.name}</div>
      <div className="text-[var(--muted-foreground)]">₹{data.value.toLocaleString('en-IN')}</div>
      <div className="text-[11px] text-[var(--muted-foreground)]">{data.percentage.toFixed(1)}%</div>
    </div>
  )
}

export default function CategoryBreakdown({ categoryBreakdown, topCategories }: CategoryBreakdownProps) {
  const chartData = topCategories.map(cat => ({
    name: cat.name,
    value: cat.amount,
    percentage: cat.percentage,
  }))

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 md:p-6">
      <h3 className="font-semibold text-[var(--foreground)] mb-4">Expense Breakdown by Category</h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Pie Chart */}
        <div className="md:col-span-1">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percentage }) => `${name} ${percentage.toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || '#6b7280'} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Category List */}
        <div className="md:col-span-2">
          <div className="space-y-3">
            {topCategories.map((cat, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: CATEGORY_COLORS[cat.name] || '#6b7280' }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-[var(--foreground)]">{cat.name}</div>
                    <div className="w-full bg-[var(--muted)] rounded-full h-1.5 mt-1">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${cat.percentage}%`,
                          backgroundColor: CATEGORY_COLORS[cat.name] || '#6b7280',
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-sm font-semibold text-[var(--foreground)]">₹{cat.amount.toLocaleString('en-IN')}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">{cat.percentage.toFixed(1)}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
