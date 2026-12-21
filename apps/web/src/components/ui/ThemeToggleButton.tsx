import React from 'react'
import { Moon, Sun } from 'lucide-react'
import { useSiteTheme } from '../../lib/theme'

interface ThemeToggleButtonProps {
  variant?: 'icon' | 'pill' | 'row'
  className?: string
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  variant = 'icon',
  className = '',
}) => {
  const { theme, toggleTheme } = useSiteTheme()
  const isDark = theme === 'dark'
  const nextLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode'

  if (variant === 'row') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={nextLabel}
        aria-pressed={isDark}
        className={`w-full flex items-center justify-between min-h-[42px] rounded-lg px-3 py-2 border border-slate-200 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#1C2541] text-xs font-semibold text-[#0A1628] dark:text-slate-100 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 transition-colors cursor-pointer ${className}`}
      >
        <span className="inline-flex items-center gap-2">
          <Moon className="size-4 text-[#0052cb] dark:hidden" aria-hidden="true" />
          <Sun className="size-4 text-[#7CD5C7] hidden dark:block" aria-hidden="true" />
          <span>Appearance</span>
        </span>
        <span className="font-mono text-[0.6875rem] text-slate-600 dark:text-[#7CD5C7]">
          <span className="dark:hidden">Light</span>
          <span className="hidden dark:inline">Dark</span>
        </span>
      </button>
    )
  }

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={nextLabel}
        aria-pressed={isDark}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 dark:border-[#3A506B]/85 bg-white dark:bg-[#1C2541] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#0052cb] dark:hover:border-[#7CD5C7]/70 transition-colors cursor-pointer ${className}`}
      >
        <Moon className="size-3.5 text-[#0052cb] dark:hidden" aria-hidden="true" />
        <Sun className="size-3.5 text-[#7CD5C7] hidden dark:block" aria-hidden="true" />
        <span className="dark:hidden">Dark Mode</span>
        <span className="hidden dark:inline">Light Mode</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={nextLabel}
      aria-pressed={isDark}
      title={nextLabel}
      className={`inline-flex items-center justify-center rounded-lg border border-slate-200/90 dark:border-[#3A506B]/85 bg-[#F8FAFC] dark:bg-[#1C2541] hover:bg-white dark:hover:bg-[#3A506B] hover:border-[#0052cb]/50 dark:hover:border-[#7CD5C7]/70 text-[#0A1628] dark:text-slate-100 transition-colors cursor-pointer ${className}`}
    >
      <Moon className="size-4 2xl:size-4.5 text-[#0052cb] dark:hidden" aria-hidden="true" />
      <Sun className="size-4 2xl:size-4.5 text-[#7CD5C7] hidden dark:block" aria-hidden="true" />
    </button>
  )
}
