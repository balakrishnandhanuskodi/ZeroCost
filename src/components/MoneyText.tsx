interface MoneyTextProps {
  amount: number;
  prefix?: string;
  variant?: 'display' | 'body' | 'label';
  color?: 'primary' | 'secondary' | 'accent' | 'emerald';
  textAlign?: 'left' | 'center' | 'right';
}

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
  color = 'primary',
  textAlign = 'right',
}: MoneyTextProps) {
  const isNegative = amount < 0;
  const displayAmount = formatIndianCurrency(Math.abs(amount));

  const colorMap = {
    primary: 'var(--theme-primary)',
    secondary: 'var(--theme-secondary)',
    accent: 'var(--theme-accent)',
    emerald: '#059669',
  };

  return (
    <div
      className={`${variantMap[variant]} ${alignMap[textAlign]}`}
      style={{
        color: isNegative ? 'var(--theme-secondary)' : colorMap[color],
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {isNegative && '-'}
      {displayAmount}
    </div>
  );
}
