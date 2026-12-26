interface StatusBadgeProps {
  status: 'active' | 'closed' | 'pending' | 'paid' | 'overdue' | 'draft';
  label?: string;
}

const statusConfig = {
  active: {
    bgColor: 'rgba(5, 150, 105, 0.1)',
    textColor: '#059669',
    dotColor: '#059669',
  },
  closed: {
    bgColor: 'rgba(107, 114, 128, 0.1)',
    textColor: '#374151',
    dotColor: '#6B7280',
  },
  pending: {
    bgColor: 'rgba(217, 119, 6, 0.1)',
    textColor: '#B45309',
    dotColor: '#D97706',
  },
  paid: {
    bgColor: 'rgba(5, 150, 105, 0.1)',
    textColor: '#059669',
    dotColor: '#059669',
  },
  overdue: {
    bgColor: 'rgba(220, 38, 38, 0.1)',
    textColor: '#991B1B',
    dotColor: '#DC2626',
  },
  draft: {
    bgColor: 'rgba(59, 130, 246, 0.1)',
    textColor: '#1E40AF',
    dotColor: '#3B82F6',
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
    <div
      className="inline-flex items-center gap-2 px-3 py-1 rounded-full"
      style={{ backgroundColor: config.bgColor }}
    >
      <div
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: config.dotColor }}
      ></div>
      <span
        className="text-xs font-medium"
        style={{ color: config.textColor }}
      >
        {displayLabel}
      </span>
    </div>
  );
}
