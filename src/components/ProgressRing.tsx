interface ProgressRingProps {
  percentage: number;
  size?: number;
  color?: 'emerald' | 'amber' | 'rose';
  label?: string;
  value?: string;
}

const colorMap = {
  emerald: 'text-emerald-600',
  amber: 'text-amber-600',
  rose: 'text-rose-600',
};

export default function ProgressRing({
  percentage,
  size = 120,
  color = 'emerald',
  label,
  value,
}: ProgressRingProps) {
  const radius = size / 2 - 8;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;
  const strokeWidth = 6;

  const colorClass = colorMap[color];
  const bgColorClass = {
    emerald: 'from-emerald-50 to-emerald-100',
    amber: 'from-amber-50 to-amber-100',
    rose: 'from-rose-50 to-rose-100',
  }[color];

  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative bg-gradient-to-b ${bgColorClass} rounded-full flex items-center justify-center`}
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="absolute -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-gray-200"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={`transition-all duration-500 ${colorClass}`}
          />
        </svg>
        <div className="text-center">
          <div className={`text-lg font-bold ${colorClass}`}>
            {percentage.toFixed(0)}%
          </div>
          {label && <div className="text-xs text-gray-600 mt-1">{label}</div>}
        </div>
      </div>
      {value && (
        <div className="text-sm font-medium text-gray-900 mt-2">{value}</div>
      )}
    </div>
  );
}
