import { useEffect, useState } from 'react'
import { blogPosts, getPetProjects, projectsByLang, site } from './content'
import { useI18n } from './i18n'
import { useHashRoute, useTheme } from './hooks'
import { Header } from './components/Header'
import { Experiment } from './components/Experiment'
import { StandardView } from './components/StandardView'
import { PostPanel } from './components/PostPanel'
import { PetProjectPanel } from './components/PetProjectPanel'
import { ProjectPanel } from './components/ProjectPanel'
import { PasswordGate } from './components/PasswordGate'
import { CommandPalette } from './components/CommandPalette'

/* Яндекс.Метрика подключается, только если в site.json задан metrikaId */
declare global {
  interface Window {
    ym?: { (...args: unknown[]): void; a?: unknown[]; l?: number }
  }
}

function useMetrika(id: string | undefined) {
  useEffect(() => {
    if (!id) return
    const w = window
    w.ym =
      w.ym ||
      function (...args: unknown[]) {
        ;(w.ym!.a = w.ym!.a || []).push(args)
      }
    w.ym.l = new Date().getTime()
    const s = document.createElement('script')
    s.async = true
    s.src = 'https://mc.yandex.ru/metrika/tag.js'
    document.head.appendChild(s)
    w.ym(Number(id), 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true })
  }, [id])
}

export default function App() {
  const { lang } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const { route, navigate, redirect } = useHashRoute()
  const [unlocked, setUnlocked] = useState<ReadonlySet<string>>(new Set())
  useMetrika(site.metrikaId || undefined)

  if (redirect) return null

  const post = route.postId ? blogPosts.find((p) => p.id === route.postId) : undefined
  // Older side project links used the Telegram post ID.
  const petProject = route.section === 'pet-projects' && route.projectSlug
    ? getPetProjects(lang).find(p => p.id === route.projectSlug || p.post?.id === route.projectSlug)
    : undefined
  const projects = projectsByLang[lang]
  const projectIndex = route.section === 'projects' && route.projectSlug
    ? projects.findIndex((p) => p.slug === route.projectSlug)
    : -1
  const project = projectIndex >= 0 ? projects[projectIndex] : null
  const locked = !!project && project.nda && !unlocked.has(project.slug)

  return (
    <div className={route.page ? 'site site--page' : 'site site--badge'}>
      {route.page ? (
        <>
          <Header route={route} navigate={navigate} theme={theme} onToggleTheme={toggleTheme} />
          <StandardView route={route} navigate={navigate}
            onExperiment={() => { window.location.hash = '/about' }} />
        </>
      ) : (
        <Experiment route={route} navigate={navigate} />
      )}
      {post && <PostPanel post={post} theme={theme} onClose={() => navigate(route.section)} />}
      {petProject && <PetProjectPanel project={petProject} theme={theme} onClose={() => navigate('pet-projects')} />}
      {project && !locked && (
        <ProjectPanel
          project={project}
          prevSlug={projectIndex > 0 ? projects[projectIndex - 1].slug : undefined}
          nextSlug={projectIndex < projects.length - 1 ? projects[projectIndex + 1].slug : undefined}
          onOpen={(slug) => navigate('projects', slug)}
          onClose={() => navigate('projects')}
        />
      )}
      {project && locked && (
        <PasswordGate
          title={project.meta.title ?? project.slug}
          onSuccess={() => {
            setUnlocked((prev) => new Set(prev).add(project.slug))
          }}
          onClose={() => navigate('projects')}
        />
      )}
      <CommandPalette navigate={navigate} />
    </div>
  )
}
