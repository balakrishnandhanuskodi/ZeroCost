interface StatusBadgeProps {
  status: 'active' | 'closed' | 'pending' | 'paid' | 'overdue' | 'draft';
  label?: string;
}

const statusConfig = {
  active: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-600',
  },
  closed: {
    bg: 'bg-gray-50',
    text: 'text-gray-700',
    dot: 'bg-gray-600',
  },
  pending: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    dot: 'bg-amber-600',
  },
  paid: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-600',
  },
  overdue: {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: 'bg-rose-600',
  },
  draft: {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    dot: 'bg-blue-600',
  },
};

const statusLabels = {
  active: 'Active',
  closed: 'Closed',
  pending: 'Pending',
  paid: 'Paid',
  overdue: 'Overdue',
  draft: 'Draft',
};

export default function StatusBadge({
  status,
  label,
}: StatusBadgeProps) {
  const config = statusConfig[status];
  const displayLabel = label || statusLabels[status];

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${config.bg}`}>
      <div className={`w-2 h-2 rounded-full ${config.dot}`}></div>
      <span className={`text-xs font-medium ${config.text}`}>{displayLabel}</span>
    </div>
  );
}
