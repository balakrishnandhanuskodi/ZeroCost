import MoneyText from './MoneyText';
import ProgressRing from './ProgressRing';
import StatusBadge from './StatusBadge';

interface LoanCardProps {
  bankName: string;
  loanType: string;
  status: 'active' | 'closed' | 'pending';
  principal: number;
  balance: number;
  interestRate: number;
  emiAmount: number;
  paidPercentage: number;
  insight?: string;
}

export default function LoanCard({
  bankName,
  loanType,
  status,
  principal,
  balance,
  interestRate,
  emiAmount,
  paidPercentage,
  insight,
}: LoanCardProps) {
  const principalPaid = principal - balance;

  return (
    <div className="bg-white rounded-lg border border-gray-100 p-6 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">{bankName}</h3>
          <p className="text-sm text-gray-600">{loanType}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 mb-6 pb-6 border-b border-gray-100">
        <div>
          <p className="text-xs text-gray-600 mb-1">Principal</p>
          <p className="font-semibold text-gray-900">
            <MoneyText amount={principal} variant="label" />
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600 mb-1">Balance</p>
          <p className="font-semibold text-gray-900">
            <MoneyText amount={balance} variant="label" />
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-600 mb-1">Rate</p>
          <p className="font-semibold text-gray-900">{interestRate.toFixed(2)}%</p>
        </div>
        <div>
          <p className="text-xs text-gray-600 mb-1">Monthly EMI</p>
          <p className="font-semibold text-gray-900">
            <MoneyText amount={emiAmount} variant="label" />
          </p>
        </div>
      </div>

      {/* Progress Ring */}
      <div className="flex justify-center mb-6">
        <ProgressRing
          percentage={paidPercentage}
          size={100}
          label="Paid"
          value={`${principalPaid.toLocaleString('en-IN')} / ${principal.toLocaleString('en-IN')}`}
        />
      </div>

      {/* Insight */}
      {insight && (
        <div className="bg-amber-50 rounded-lg p-3 text-sm text-amber-900">
          {insight}
        </div>
      )}
    </div>
  );
}
