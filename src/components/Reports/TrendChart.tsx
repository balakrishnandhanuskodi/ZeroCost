import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface TrendChartProps {
  dailyTrend: Array<{ date: string; amount: number }>
}

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null
  const data = payload[0].payload
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-3 shadow-lg text-xs">
      <div className="font-semibold text-[var(--foreground)] mb-1">{data.date}</div>
      <div className="text-[var(--primary)] font-semibold">₹{data.amount.toLocaleString('en-IN')}</div>
    </div>
  )
}

export default function TrendChart({ dailyTrend }: TrendChartProps) {
  // Sample every Nth day if too many data points
  const displayData = dailyTrend.length > 30
    ? dailyTrend.filter((_, idx) => idx % Math.ceil(dailyTrend.length / 30) === 0)
    : dailyTrend

  const avgAmount = dailyTrend.length > 0
    ? dailyTrend.reduce((sum, d) => sum + d.amount, 0) / dailyTrend.length
    : 0

  const maxAmount = Math.max(...dailyTrend.map(d => d.amount), 0)

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-4 md:p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-[var(--foreground)]">Spending Trend</h3>
          <div className="flex gap-4 mt-2 text-sm">
            <div>
              <div className="text-[var(--muted-foreground)] text-xs">Daily Average</div>
              <div className="font-semibold text-[var(--foreground)]">₹{avgAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
            </div>
            <div>
              <div className="text-[var(--muted-foreground)] text-xs">Peak Day</div>
              <div className="font-semibold text-[var(--primary)]">₹{maxAmount.toLocaleString('en-IN')}</div>
            </div>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={displayData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            interval={Math.ceil(displayData.length / 7) - 1}
            tickFormatter={(date) => new Date(date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickFormatter={(v) => `₹${v / 1000}K`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="amount"
            stroke="var(--primary)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
