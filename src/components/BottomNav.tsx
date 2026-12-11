import { LayoutDashboard, Banknote, Receipt, HandCoins, BarChart3 } from 'lucide-react'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'loans', label: 'Loans', icon: Banknote },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'income', label: 'Income', icon: HandCoins },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
]

interface BottomNavProps {
  active: string
  onNavigate: (id: string) => void
}

export default function BottomNav({ active, onNavigate }: BottomNavProps) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[var(--card)] border-t border-[var(--border)] z-40 px-2 pb-safe">
      <div className="flex items-center justify-around">
        {navItems.map(({ id, label, icon: Icon }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex-1 flex flex-col items-center gap-0.5 px-1 py-3 transition-all ${
                isActive ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]'
              }`}
            >
              <Icon size={20} />
              <span className="text-[10px] font-medium">{label}</span>
              {isActive && <div className="w-1 h-1 rounded-full bg-[var(--primary)] mt-0.5" />}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
