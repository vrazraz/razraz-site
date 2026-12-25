import { useLayoutEffect, useRef } from 'react'
import { IdentificationBadge } from '@phosphor-icons/react'
import { PageLink } from '../frames/PageLink'
import type { Route } from '../hooks'
import { useI18n } from '../i18n'
import { SECTIONS } from '../sections'
import '../styles/standard.css'

interface Props {
  route: Route
  navigate: (section: string, detail?: string) => void
  onExperiment: () => void
}

export function StandardView({ route, navigate, onExperiment }: Props) {
  const { s, lang } = useI18n()
  const previous = useRef<Route | null>(null)
  const sections = useRef<Record<string, HTMLElement | null>>({})

  useLayoutEffect(() => {
    const last = previous.current
    previous.current = route

    // Сохраняем место в длинном списке при открытии и закрытии кейса или поста.
    if (last && (route.postId || route.projectSlug)) return
    if (last?.section === route.section && (last.postId || last.projectSlug)) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior = last && !reduceMotion ? 'smooth' : 'instant'
    if (route.section === 'about') window.scrollTo({ top: 0, behavior })
    else sections.current[route.section]?.scrollIntoView({ behavior })
  }, [route])

  return (
    <main className="standard">
      <PageLink href="#/about" className="standard__experiment" onOpen={onExperiment}>
        <IdentificationBadge size={24} aria-hidden />
        {lang === 'ru' ? 'К бейджу' : 'View badge'}
      </PageLink>
      {SECTIONS.map(({ id, render }) => (
        <section
          key={id}
          ref={(el) => { sections.current[id] = el }}
          className={`standard__section standard__${id}`}
          aria-label={s.sections[id]}
        >
          {render(navigate)}
        </section>
      ))}
    </main>
  )
}
