import MoneyText from './MoneyText';

interface SummaryItem {
  label: string;
  amount: number;
}

interface SummaryCardProps {
  title: string;
  total: number;
  items: SummaryItem[];
  color?: 'emerald' | 'amber' | 'rose' | 'blue';
}

const colorMap = {
  emerald: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-900',
    accent: 'bg-emerald-100',
  },
  amber: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-900',
    accent: 'bg-amber-100',
  },
  rose: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-900',
    accent: 'bg-rose-100',
  },
  blue: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-900',
    accent: 'bg-blue-100',
  },
};

export default function SummaryCard({
  title,
  total,
  items,
  color = 'emerald',
}: SummaryCardProps) {
  const colors = colorMap[color];

  return (
    <div
      className={`rounded-lg border ${colors.border} ${colors.bg} p-6`}
    >
      <h2 className={`font-semibold ${colors.text} mb-4`}>{title}</h2>

      {/* Total */}
      <div className="mb-6 pb-6 border-b border-current border-opacity-10">
        <p className={`text-xs ${colors.text} opacity-70 mb-1`}>Total</p>
        <div className="text-3xl font-bold">
          <MoneyText amount={total} variant="display" textAlign="left" />
        </div>
      </div>

      {/* Breakdown */}
      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between">
            <span className={`text-sm ${colors.text} opacity-80`}>
              {item.label}
            </span>
            <MoneyText amount={item.amount} variant="body" />
          </div>
        ))}
      </div>
    </div>
  );
}
