interface EmiSplitProps {
  principalAmount: number;
  interestAmount: number;
  total: number;
}

export default function EmiSplit({
  principalAmount,
  interestAmount,
  total,
}: EmiSplitProps) {
  const principalPercent = total > 0 ? (principalAmount / total) * 100 : 0;
  const interestPercent = total > 0 ? (interestAmount / total) * 100 : 0;

  return (
    <div
      className="rounded-lg border p-6"
      style={{
        backgroundColor: '#FFFFFF',
        borderColor: 'var(--theme-border)',
      }}
    >
      <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--theme-text)' }}>
        EMI Breakdown
      </h3>

      {/* Stacked Bar Visualization */}
      <div className="mb-6">
        <div className="flex gap-1 h-8 rounded-lg overflow-hidden" style={{ borderColor: 'var(--theme-border)', borderWidth: '1px' }}>
          <div
            style={{
              width: `${principalPercent}%`,
              backgroundColor: '#059669'
            }}
            title={`Principal: ${principalPercent.toFixed(0)}%`}
          />
          <div
            style={{
              width: `${interestPercent}%`,
              backgroundColor: 'var(--theme-accent)'
            }}
            title={`Interest: ${interestPercent.toFixed(0)}%`}
          />
        </div>
      </div>

      {/* Legend */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: '#059669' }} />
            <span style={{ color: 'var(--theme-text-muted)' }}>Principal</span>
          </div>
          <span className="font-semibold" style={{ color: 'var(--theme-text)' }}>
            {principalPercent.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: 'var(--theme-accent)' }} />
            <span style={{ color: 'var(--theme-text-muted)' }}>Interest</span>
          </div>
          <span className="font-semibold" style={{ color: 'var(--theme-text)' }}>
            {interestPercent.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
