import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowsClockwise } from '@phosphor-icons/react'
import { bindBadgeDrag } from '../badge/drag'
import { badgeLinks, HEIGHT, LANGUAGE_BUTTONS, prepareBadge, TELEGRAM_BOX, WIDTH } from '../badge/print'
import type { mountBadge } from '../badge/scene'
import { telegramUrl } from '../content'
import { isBadgeSection, routeHash, type Route } from '../hooks'
import { useI18n, type Lang } from '../i18n'
import { SECTIONS } from '../sections'
import '../styles/standard.css'
import '../styles/experiment.css'

interface Props {
  route: Route
  navigate: (section: string, detail?: string) => void
}

const inkLoop = 'M31 98 Q-6 52 45 30 C85 12 184 13 261 10 S406 13 494 10 Q601 5 681 10 C755 14 844 1 874 37 Q899 70 872 98 C845 126 744 119 675 123 S512 119 423 124 Q317 130 224 124 C147 120 55 136 24 87'

function BadgeLinkOutline() {
  return (
    <svg className="badge-outline" viewBox="0 0 900 136" preserveAspectRatio="none"
      aria-hidden="true" fill="none" strokeLinecap="round">
      <path d={inkLoop} stroke="currentColor" strokeWidth="5.5"
        strokeDasharray="30 15 22 14 34 16 27 13 20 15 31 17 25 13" />
    </svg>
  )
}

export function Experiment({ route, navigate }: Props) {
  const { lang, setLang, s } = useI18n()
  const ru = lang === 'ru'
  const section = isBadgeSection(route.section) ? SECTIONS.find(item => item.id === route.section) : undefined
  const docked = !!section
  const [lastSection, setLastSection] = useState(section)
  const panel = section ?? lastSection
  const [reverse, setReverse] = useState(docked)
  const showBack = reverse && !docked
  const reader = useRef<HTMLElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLCanvasElement>(null)
  const plane = useRef<HTMLDivElement>(null)
  const front = useRef<HTMLCanvasElement>(null)
  const back = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof mountBadge>>(undefined)
  const pose = useRef({ showBack, docked })
  const locale = useRef(lang)
  const print = useRef<(lang: Lang) => void>(undefined)
  const flip = () => setReverse(value => !value)

  useLayoutEffect(() => {
    if (section) {
      // Keep the section mounted during its exit and when viewing a detail.
      setLastSection(section)
      setReverse(true)
      reader.current?.focus({ preventScroll: true })
    } else if (lastSection) {
      const href = routeHash(false, lastSection.id)
      plane.current?.querySelector<HTMLAnchorElement>(`nav a[href="${href}"]`)?.focus({ preventScroll: true })
    }
  }, [section, lastSection])

  useEffect(() => {
    if (!docked) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat && !document.querySelector('dialog[open]')) navigate('about')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [docked, navigate])

  useEffect(() => {
    pose.current = { showBack, docked }
    engine.current?.setPose(pose.current)
  }, [showBack, docked])

  useEffect(() => {
    locale.current = lang
    print.current?.(lang)
    engine.current?.refreshPrint()
  }, [lang])

  useEffect(() => {
    const holder = host.current!
    const viewport = scene.current!
    const surface = plane.current!
    const recto = front.current!
    const verso = back.current!
    const unbind = bindBadgeDrag(surface, () => !pose.current.docked, drag => {
      if (engine.current) engine.current.setDrag(drag)
      else surface.style.translate = drag ? `${drag.dx}px ${drag.dy}px` : ''
    })
    let cancelled = false
    function fallback() {
      holder.classList.remove('is-3d')
      engine.current?.dispose()
      engine.current = undefined
    }
    // The printed canvases double as a working pass when WebGL is unavailable.
    const printed = prepareBadge(recto, verso).then(paint => {
      if (cancelled) return
      print.current = paint
      paint(locale.current)
    })
    Promise.all([import('../badge/scene'), printed]).then(([module]) => {
      if (cancelled) return
      engine.current = module.mountBadge(holder, viewport, surface, recto, verso, pose.current)
      if (engine.current) {
        surface.style.removeProperty('translate')
        holder.classList.add('is-3d')
      }
    }).catch(() => { if (!cancelled) fallback() })
    viewport.addEventListener('webglcontextlost', fallback)
    return () => {
      cancelled = true
      print.current = undefined
      unbind()
      viewport.removeEventListener('webglcontextlost', fallback)
      fallback()
    }
  }, [])

  const action = reverse ? (ru ? 'На лицевую сторону' : 'Show front') : (ru ? 'Перевернуть бейдж' : 'Flip badge')
  const returnLabel = ru ? 'Вернуть бейдж в центр' : 'Return badge to center'
  return (
    <main className={'stage' + (docked ? ' is-docked' : '')}>
      <button type="button" className="badge-flip" onClick={flip} inert={docked}
        aria-expanded={reverse} aria-controls="badge-menu">
        <ArrowsClockwise aria-hidden size="1.36em" />
        {action}
      </button>
      <div ref={host} className="badge-stage">
        <canvas ref={scene} className="badge-scene" aria-hidden />
        <div ref={plane} className="badge-print">
          <canvas ref={front} width={WIDTH} height={HEIGHT} hidden={showBack} aria-hidden />
          <canvas ref={back} width={WIDTH} height={HEIGHT} hidden={!showBack} aria-hidden />
          <button type="button" className="badge-face" aria-label={docked ? returnLabel : s.siteName + ' · ' + action}
            title={docked ? returnLabel : undefined}
            tabIndex={docked ? 0 : -1} onClick={docked ? () => navigate('about') : flip}>
            {docked && <span className="badge-pull"><ArrowRight size="55%" weight="bold" aria-hidden /></span>}
          </button>
          {!docked && !showBack && telegramUrl && (
            <a className="badge-telegram" href={telegramUrl} target="_blank" rel="noreferrer"
              aria-label={ru ? 'Написать Виталию в Telegram' : 'Message Vitaly on Telegram'}
              style={{
                left: TELEGRAM_BOX.left / WIDTH * 100 + '%',
                top: TELEGRAM_BOX.top / HEIGHT * 100 + '%',
                width: TELEGRAM_BOX.width / WIDTH * 100 + '%',
                height: TELEGRAM_BOX.height / HEIGHT * 100 + '%',
              }}
            />
          )}
          {showBack && (
            <div role="group" aria-label={s.language} className="badge-language">
              {LANGUAGE_BUTTONS.map(({ id, left, top, width, height }) => (
                <button key={id} type="button" lang={id} aria-label={id === 'en' ? 'English' : 'Русский'}
                  aria-pressed={lang === id} onClick={() => setLang(id)}
                  style={{
                    left: left / WIDTH * 100 + '%', top: top / HEIGHT * 100 + '%',
                    width: width / WIDTH * 100 + '%', height: height / HEIGHT * 100 + '%',
                  }}>
                  <svg aria-hidden="true" viewBox="0 0 150 170" preserveAspectRatio="none">
                    <path d="M25 122C23 120 29 117 36 116Q51 112 75 111C89 110 112 109 124 112Q130 115 122 116C102 115 90 116 73 117Q48 119 33 123Q27 125 25 122Z" />
                    <path d="M123 113C103 115 69 120 49 128Q46 131 52 130C73 124 94 120 121 116Q127 115 123 113Z" />
                  </svg>
                </button>
              ))}
            </div>
          )}
          <nav id="badge-menu" className="badge-links" aria-label={s.navAria} hidden={!showBack}>
            {badgeLinks(lang).map(({ label, href, top, height }) => (
              <a key={href} href={href} target={href.startsWith('https:') ? '_blank' : undefined}
                rel="noreferrer" style={{ top: top / HEIGHT * 100 + '%', height: height / HEIGHT * 100 + '%' }}>
                <span>{label}</span>
                <BadgeLinkOutline />
              </a>
            ))}
          </nav>
        </div>
      </div>
      {panel && (
        <section key={panel.id} ref={reader} tabIndex={-1} inert={!docked}
          className="badge-reader" aria-label={s.sections[panel.id]}
          onAnimationEnd={event => {
            if (!docked && event.target === event.currentTarget) setLastSection(undefined)
          }}>
          <div className="standard badge-content">
            {panel.render(navigate, false)}
          </div>
        </section>
      )}
    </main>
  )
}
