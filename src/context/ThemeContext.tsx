import { createContext, useContext, useState, useEffect } from 'react'

export type ThemeName = 'fintech' | 'stormy' | 'mossy' | 'eclipse' | 'forest'

export interface ThemeColors {
  primary: string
  secondary: string
  accent: string
  canvas: string
  text: string
  textMuted: string
  border: string
}

const themes: Record<ThemeName, ThemeColors> = {
  fintech: {
    primary: '#0F2942', // Navy
    secondary: '#DC2626', // Rose
    accent: '#D97706', // Amber
    canvas: '#F8FAFC',
    text: '#1E293B',
    textMuted: '#64748B',
    border: 'rgba(15, 23, 42, 0.08)',
  },
  stormy: {
    primary: '#384959', // Stormy gray
    secondary: '#88BDF2', // Light blue
    accent: '#BDDFC', // Lightest blue
    canvas: '#6A89A7',
    text: '#1E293B',
    textMuted: '#64748B',
    border: 'rgba(56, 73, 89, 0.08)',
  },
  mossy: {
    primary: '#3D4127', // Dark olive
    secondary: '#D4DE95', // Light lime
    accent: '#BAC095', // Muted sage
    canvas: '#636B2F',
    text: '#1E293B',
    textMuted: '#64748B',
    border: 'rgba(61, 65, 39, 0.08)',
  },
  eclipse: {
    primary: '#272757', // Deep navy
    secondary: '#505081', // Purple-blue
    accent: '#8686AC', // Light purple-gray
    canvas: '#0F0E47', // Very dark blue
    text: '#E2E8F0',
    textMuted: '#94A3B8',
    border: 'rgba(39, 39, 87, 0.3)',
  },
  forest: {
    primary: '#2E6F40', // Forest green
    secondary: '#68BA7F', // Medium green
    accent: '#0FFFDC', // Mint
    canvas: '#253D2C', // Dark green
    text: '#1E293B',
    textMuted: '#64748B',
    border: 'rgba(46, 111, 64, 0.08)',
  },
}

interface ThemeContextType {
  currentTheme: ThemeName
  colors: ThemeColors
  setTheme: (theme: ThemeName) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [currentTheme, setCurrentThemeState] = useState<ThemeName>(() => {
    const saved = localStorage.getItem('zerocost-theme')
    return (saved as ThemeName) || 'fintech'
  })

  useEffect(() => {
    localStorage.setItem('zerocost-theme', currentTheme)
    // Apply theme to CSS variables
    const colors = themes[currentTheme]
    const root = document.documentElement
    root.style.setProperty('--theme-primary', colors.primary)
    root.style.setProperty('--theme-secondary', colors.secondary)
    root.style.setProperty('--theme-accent', colors.accent)
    root.style.setProperty('--theme-canvas', colors.canvas)
    root.style.setProperty('--theme-text', colors.text)
    root.style.setProperty('--theme-text-muted', colors.textMuted)
    root.style.setProperty('--theme-border', colors.border)
  }, [currentTheme])

  const setTheme = (theme: ThemeName) => {
    setCurrentThemeState(theme)
  }

  return (
    <ThemeContext.Provider value={{ currentTheme, colors: themes[currentTheme], setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return context
}
