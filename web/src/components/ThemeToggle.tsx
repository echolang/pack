import { useState } from 'react'
import { MoonIcon, SunIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { resolvedTheme, setThemePref } from '@/lib/theme'

export function ThemeToggle() {
  const [theme, setTheme] = useState(resolvedTheme)
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={() => {
        // back to following the system when the choice matches it
        const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        setThemePref(next === system ? 'system' : next)
        setTheme(next)
      }}
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}
