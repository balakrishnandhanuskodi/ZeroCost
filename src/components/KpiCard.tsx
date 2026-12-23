interface KpiCardProps {
  label: string;
  value: string | number | React.ReactNode;
  change?: {
    value: number;
    isPositive: boolean;
  };
  icon?: React.ReactNode;
  accentColor?: 'navy' | 'amber' | 'emerald' | 'rose';
}

const colorMap = {
  navy: 'border-l-blue-600',
  amber: 'border-l-amber-600',
  emerald: 'border-l-emerald-600',
  rose: 'border-l-rose-600',
};

export default function KpiCard({
  label,
  value,
  change,
  icon,
  accentColor = 'navy',
}: KpiCardProps) {
  return (
    <div className={`bg-white rounded-lg border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden`}>
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${colorMap[accentColor]}`} />
      <div className="pl-2">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-600">{label}</span>
          {icon && <div className="text-gray-400">{icon}</div>}
        </div>
        <div className="text-2xl font-bold text-[#0F2942]">
          {value}
        </div>
        {change && (
          <div
            className={`text-sm mt-2 ${
              change.isPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {change.isPositive ? '↑' : '↓'} {Math.abs(change.value)}%
          </div>
        )}
      </div>
    </div>
  );
}
