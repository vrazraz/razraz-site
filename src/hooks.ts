import { useCallback, useEffect, useState } from 'react'

export type Theme = 'dark' | 'light'

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    localStorage.getItem('theme') === 'light' ? 'light' : 'dark',
  )
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])
  const toggleTheme = useCallback(
    () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    [],
  )
  return { theme, toggleTheme }
}

export interface Route {
  page: boolean
  section: string
  postId: string | null
  projectSlug: string | null
}

export const BADGE_SECTIONS = ['projects', 'pet-projects', 'blog', 'resume'] as const
export const SECTION_IDS = ['about', ...BADGE_SECTIONS, 'skills'] as const

export const isBadgeSection = (section: string) => BADGE_SECTIONS.some(id => id === section)

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const page = parts[0] === 'page'
  const badge = parts[0] === 'badge' && isBadgeSection(parts[1])
  if (page || badge) parts.shift()
  const section = SECTION_IDS.find((name) => name === parts[0]) ?? 'about'
  let detail: string | null = null
  if (parts[1]) {
    try { detail = decodeURIComponent(parts[1]) } catch { /* Ignore a malformed detail slug. */ }
  }
  return {
    // Keep legacy standalone section links in the regular portfolio.
    page: page || (!badge && !detail && section !== 'about'),
    section,
    postId: section === 'blog' ? detail : null,
    projectSlug: section === 'projects' || section === 'pet-projects' ? detail : null,
  }
}

export function routeHash(page: boolean, section: string, detail?: string) {
  if (section === 'about') return page ? '#/page' : '#/about'
  const prefix = page ? 'page/' : isBadgeSection(section) ? 'badge/' : ''
  return '#/' + prefix + section + (detail ? '/' + encodeURIComponent(detail) : '')
}

function landingHref(page: boolean, section: string, detail?: string | null) {
  if (section !== 'pet-projects' || (detail !== 'spicy' && detail !== 'spaci')) return null
  return page ? './spicy/?from=page' : './spicy/'
}

export function routeHref(page: boolean, section: string, detail?: string) {
  return landingHref(page, section, detail) ?? routeHash(page, section, detail)
}

const currentRoute = () => parseHash(window.location.hash)

export function useHashRoute() {
  const [route, setRoute] = useState(currentRoute)
  // Old links to the Spaci dialog should open the landing without adding a history entry.
  const redirect = landingHref(route.page, route.section, route.projectSlug)
  useEffect(() => {
    if (redirect) window.location.replace(redirect)
  }, [redirect])
  useEffect(() => {
    const onChange = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const navigate = useCallback((section: string, detail?: string) => {
    const next = routeHref(route.page, section, detail)
    if (next === window.location.hash) setRoute(currentRoute())
    else window.location.assign(next)
  }, [route.page])
  return { route, navigate, redirect }
}
