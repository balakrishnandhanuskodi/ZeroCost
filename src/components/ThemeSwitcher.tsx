import { useState, useRef, useEffect } from 'react'
import { useTheme, ThemeName } from '../context/ThemeContext'

const themes: { name: ThemeName; label: string; colors: [string, string, string] }[] = [
  {
    name: 'fintech',
    label: 'Fintech',
    colors: ['#0F2942', '#D97706', '#DC2626'],
  },
  {
    name: 'stormy',
    label: 'Stormy Morning',
    colors: ['#6A89A7', '#88BDF2', '#BDDFC'],
  },
  {
    name: 'mossy',
    label: 'Mossy Hollow',
    colors: ['#636B2F', '#D4DE95', '#BAC095'],
  },
  {
    name: 'eclipse',
    label: 'Blue Eclipse',
    colors: ['#272757', '#505081', '#8686AC'],
  },
  {
    name: 'forest',
    label: 'Lush Forest',
    colors: ['#2E6F40', '#68BA7F', '#0FFFDC'],
  },
]

export default function ThemeSwitcher() {
  const { currentTheme, setTheme } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        title="Theme Settings"
      >
        <svg
          className="w-5 h-5 text-gray-700"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 p-4 z-50">
          <h3 className="font-semibold text-gray-900 mb-4 text-sm">Color Theme</h3>
          <div className="space-y-3">
            {themes.map((theme) => (
              <button
                key={theme.name}
                onClick={() => {
                  setTheme(theme.name)
                  setIsOpen(false)
                  // Auto-refresh page after theme change
                  setTimeout(() => window.location.reload(), 300)
                }}
                className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                  currentTheme === theme.name
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm text-gray-900">
                    {theme.label}
                  </span>
                  {currentTheme === theme.name && (
                    <svg
                      className="w-4 h-4 text-blue-600"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </div>
                {/* 60-30-10 Color Preview */}
                <div className="flex gap-1 h-6 rounded overflow-hidden">
                  <div
                    style={{ backgroundColor: theme.colors[0], width: '60%' }}
                    className="transition-all"
                    title="60% - Dominant"
                  />
                  <div
                    style={{ backgroundColor: theme.colors[1], width: '30%' }}
                    className="transition-all"
                    title="30% - Secondary"
                  />
                  <div
                    style={{ backgroundColor: theme.colors[2], width: '10%' }}
                    className="transition-all"
                    title="10% - Accent"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {theme.name === 'fintech' && 'Deep navy with warm amber accents'}
                  {theme.name === 'stormy' && 'Professional blue-gray with mist effect'}
                  {theme.name === 'mossy' && 'Natural olive green with earth tones'}
                  {theme.name === 'eclipse' && 'Sophisticated midnight blue'}
                  {theme.name === 'forest' && 'Organic forest green with mint accents'}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
