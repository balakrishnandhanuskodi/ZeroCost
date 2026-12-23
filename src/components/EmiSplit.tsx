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
    <div className="bg-white rounded-lg border border-gray-100 p-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">EMI Breakdown</h3>

      {/* Stacked Bar Visualization */}
      <div className="mb-6">
        <div className="flex gap-1 h-8 rounded-lg overflow-hidden border border-gray-200">
          <div
            className="bg-emerald-600"
            style={{ width: `${principalPercent}%` }}
            title={`Principal: ${principalPercent.toFixed(0)}%`}
          />
          <div
            className="bg-amber-500"
            style={{ width: `${interestPercent}%` }}
            title={`Interest: ${interestPercent.toFixed(0)}%`}
          />
        </div>
      </div>

      {/* Legend */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-emerald-600" />
            <span className="text-gray-600">Principal</span>
          </div>
          <span className="font-semibold text-gray-900">
            {principalPercent.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-amber-500" />
            <span className="text-gray-600">Interest</span>
          </div>
          <span className="font-semibold text-gray-900">
            {interestPercent.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
