import { List, Moon, Sun, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { BADGE_SECTIONS, routeHash, type Route, type Theme } from '../hooks'
import { useI18n } from '../i18n'

interface Props {
  route: Route
  navigate: (section: string) => void
  theme: Theme
  onToggleTheme: () => void
}

export function Header({ route, navigate, theme, onToggleTheme }: Props) {
  const { lang, setLang, s } = useI18n()
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const burger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const onClick = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        burger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function linkProps(id: string) {
    return {
      href: routeHash(route.page, id),
      onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        setOpen(false)
        navigate(id)
      },
    }
  }

  return (
    <header ref={header} className="masthead">
      <a {...linkProps('about')} className="wordmark" aria-label={s.siteName}>
        <img src="./badge.svg" width="39" height="39" alt="" />
        {s.siteName}
      </a>
      <nav id="sections" aria-label={s.navAria} className={'menu' + (open ? ' is-open' : '')}>
        {['about', ...BADGE_SECTIONS].map((id) => (
          <a key={id} {...linkProps(id)}>{s.sections[id]}</a>
        ))}
      </nav>
      <div className="preferences">
        <div className="language" role="group" aria-label={s.language}>
          <button aria-pressed={lang === 'ru'} onClick={() => setLang('ru')}>RU</button>
          <span>/</span>
          <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
        </div>
        <button className="theme" onClick={onToggleTheme}
          aria-label={s.theme + ' · ' + (theme === 'dark' ? s.themeLight : s.themeDark)}>
          {theme === 'dark' ? <Sun size={23} /> : <Moon size={21} />}
        </button>
        <button className="burger" ref={burger} aria-label={open ? s.close : s.navAria}
          aria-controls="sections" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={24} /> : <List size={24} />}
        </button>
      </div>
    </header>
  )
}
