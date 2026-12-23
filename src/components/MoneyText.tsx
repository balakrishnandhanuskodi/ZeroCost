interface MoneyTextProps {
  amount: number;
  prefix?: string;
  variant?: 'display' | 'body' | 'label';
  color?: 'emerald' | 'rose' | 'amber' | 'navy';
  textAlign?: 'left' | 'center' | 'right';
}

const colorMap = {
  emerald: 'text-emerald-600',
  rose: 'text-rose-600',
  amber: 'text-amber-600',
  navy: 'text-[#0F2942]',
};

const variantMap = {
  display: 'text-2xl font-bold',
  body: 'text-base font-medium',
  label: 'text-sm font-medium',
};

const alignMap = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

function formatIndianCurrency(amount: number): string {
  if (Math.abs(amount) < 1000) {
    return `₹${amount.toFixed(0)}`;
  }

  const absAmount = Math.abs(amount);
  if (absAmount < 100000) {
    const lakhs = absAmount / 100000;
    return `₹${lakhs.toFixed(2)}L`;
  }

  if (absAmount < 10000000) {
    const lakhs = absAmount / 100000;
    return `₹${lakhs.toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}L`;
  }

  const crores = absAmount / 10000000;
  return `₹${crores.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}Cr`;
}

export default function MoneyText({
  amount,
  prefix = '₹',
  variant = 'body',
  color = 'navy',
  textAlign = 'right',
}: MoneyTextProps) {
  const isNegative = amount < 0;
  const displayAmount = formatIndianCurrency(Math.abs(amount));

  return (
    <div
      className={`${variantMap[variant]} ${colorMap[color]} ${alignMap[textAlign]} font-variant-numeric: tabular-nums ${
        isNegative ? 'text-rose-600' : ''
      }`}
    >
      {isNegative && '-'}
      {displayAmount}
    </div>
  );
}
