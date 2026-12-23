import MoneyText from './MoneyText';

interface SOARow {
  date: string;
  description: string;
  credit?: number;
  debit?: number;
  balance: number;
  type: 'opening' | 'income' | 'expense' | 'emi' | 'closing';
}

interface TableSOAProps {
  rows: SOARow[];
  title?: string;
}

const typeConfig = {
  opening: { bg: 'bg-blue-50', textColor: 'text-blue-900' },
  income: { bg: 'bg-emerald-50', textColor: 'text-emerald-900' },
  expense: { bg: 'bg-amber-50', textColor: 'text-amber-900' },
  emi: { bg: 'bg-rose-50', textColor: 'text-rose-900' },
  closing: { bg: 'bg-gray-100', textColor: 'text-gray-900' },
};

export default function TableSOA({ rows, title }: TableSOAProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
      {title && (
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">{title}</h3>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left px-6 py-3 font-semibold text-gray-700">Date</th>
              <th className="text-left px-6 py-3 font-semibold text-gray-700">
                Description
              </th>
              <th className="text-right px-6 py-3 font-semibold text-gray-700">
                Cr. (₹)
              </th>
              <th className="text-right px-6 py-3 font-semibold text-gray-700">
                Dr. (₹)
              </th>
              <th className="text-right px-6 py-3 font-semibold text-gray-700">
                Balance (₹)
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const config = typeConfig[row.type];
              return (
                <tr
                  key={idx}
                  className={`border-b border-gray-100 ${config.bg}`}
                >
                  <td className={`px-6 py-3 ${config.textColor} text-xs font-medium`}>
                    {new Date(row.date).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td className={`px-6 py-3 ${config.textColor} text-xs`}>
                    {row.description}
                  </td>
                  <td className={`px-6 py-3 text-right font-mono ${config.textColor}`}>
                    {row.credit ? (
                      <MoneyText
                        amount={row.credit}
                        variant="label"
                        textAlign="right"
                      />
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className={`px-6 py-3 text-right font-mono ${config.textColor}`}>
                    {row.debit ? (
                      <MoneyText
                        amount={row.debit}
                        variant="label"
                        textAlign="right"
                      />
                    ) : (
                      '-'
                    )}
                  </td>
                  <td
                    className={`px-6 py-3 text-right font-semibold font-mono ${config.textColor}`}
                  >
                    <MoneyText
                      amount={row.balance}
                      variant="label"
                      textAlign="right"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
