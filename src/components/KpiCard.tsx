interface KpiCardProps {
  label: string;
  value: string | number | React.ReactNode;
  change?: {
    value: number;
    isPositive: boolean;
  };
  icon?: React.ReactNode;
  accentColor?: 'primary' | 'secondary' | 'accent' | 'emerald';
}

export default function KpiCard({
  label,
  value,
  change,
  icon,
  accentColor = 'primary',
}: KpiCardProps) {
  const themeColorMap = {
    primary: 'var(--theme-primary)',
    secondary: 'var(--theme-secondary)',
    accent: 'var(--theme-accent)',
    emerald: '#059669',
  };

  return (
    <div
      className="rounded-lg border p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
      style={{
        backgroundColor: '#FFFFFF',
        borderColor: 'var(--theme-border)',
      }}
    >
      <div
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: themeColorMap[accentColor] }}
      />
      <div className="pl-2">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium" style={{ color: 'var(--theme-text-muted)' }}>
            {label}
          </span>
          {icon && <div style={{ color: 'var(--theme-text-muted)' }}>{icon}</div>}
        </div>
        <div className="text-2xl font-bold" style={{ color: 'var(--theme-primary)' }}>
          {value}
        </div>
        {change && (
          <div
            className="text-sm mt-2"
            style={{
              color: change.isPositive ? '#059669' : 'var(--theme-secondary)',
            }}
          >
            {change.isPositive ? '↑' : '↓'} {Math.abs(change.value)}%
          </div>
        )}
      </div>
    </div>
  );
}
