import MoneyText from './MoneyText';

interface TransactionRowProps {
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense' | 'emi';
  category?: string;
  onEdit?: () => void;
  onDelete?: () => void;
}

const typeConfig = {
  income: { color: 'emerald' as const, label: 'Income' },
  expense: { color: 'rose' as const, label: 'Expense' },
  emi: { color: 'amber' as const, label: 'EMI' },
};

export default function TransactionRow({
  date,
  description,
  amount,
  type,
  category,
  onEdit,
  onDelete,
}: TransactionRowProps) {
  const config = typeConfig[type];
  const dateObj = new Date(date);
  const formattedDate = dateObj.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="border-b border-gray-100 py-3 px-4 hover:bg-gray-50 transition-colors flex items-center justify-between group">
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <div className="text-xs font-medium text-gray-500 w-10">{formattedDate}</div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">{description}</p>
            {category && (
              <p className="text-xs text-gray-500 mt-0.5">{category}</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <MoneyText
          amount={amount}
          color={config.color}
          variant="body"
          textAlign="right"
        />
        {(onEdit || onDelete) && (
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {onEdit && (
              <button
                onClick={onEdit}
                className="p-1 hover:bg-blue-50 rounded text-blue-600 hover:text-blue-700"
                title="Edit"
              >
                ✎
              </button>
            )}
            {onDelete && (
              <button
                onClick={onDelete}
                className="p-1 hover:bg-rose-50 rounded text-rose-600 hover:text-rose-700"
                title="Delete"
              >
                ✕
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
