export type ThemePref = 'light' | 'dark' | 'system'

const KEY = 'pack.theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

export function themePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

export function resolvedTheme(pref = themePref()): 'light' | 'dark' {
  return pref === 'system' ? (media().matches ? 'dark' : 'light') : pref
}

export function applyTheme() {
  document.documentElement.dataset.theme = resolvedTheme()
}

export function setThemePref(pref: ThemePref) {
  try {
    if (pref === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, pref)
  } catch {
    /* ignore */
  }
  applyTheme()
}

export function watchSystemTheme() {
  media().addEventListener('change', applyTheme)
}
