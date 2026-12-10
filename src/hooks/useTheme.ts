import { useCallback, useState } from 'react'

export type Theme = 'light' | 'dark'

export const THEME_KEY = 'theme'

// The inline script in index.html sets the `dark` class before first paint,
// so the class on <html> is the source of truth for the initial state.
function readTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(readTheme)

  const toggle = useCallback(() => {
    const next: Theme = readTheme() === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', next === 'dark')
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      // Storage can be unavailable (private mode); the theme still switches.
    }
    setTheme(next)
  }, [])

  return { theme, toggle }
}
