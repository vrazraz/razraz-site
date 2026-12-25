import { ArrowRight, ArrowUpRight, LockSimple } from '@phosphor-icons/react'
import { projectsByLang, site } from '../content'
import { routeHash } from '../hooks'
import { useI18n } from '../i18n'
import { PageLink } from './PageLink'

export function ProjectsFrame({ page, onOpenProject }: { page: boolean; onOpenProject: (slug: string) => void }) {
  const { lang, s } = useI18n()
  return (
    <>
      <h2>{s.sections.projects}</h2>
      <ul className="case-index">
        {projectsByLang[lang].map((project) => (
          <li key={project.slug}>
            <PageLink
              className="case-link"
              href={routeHash(page, 'projects', project.slug)}
              onOpen={() => onOpenProject(project.slug)}
            >
              {project.cover && (
                <div className="case-thumbnail">
                  <img className={project.nda ? 'is-private' : ''} src={project.cover} alt="" loading="lazy" />
                  {!page && project.nda && <LockSimple className="case-lock" size={32} weight="light" aria-hidden />}
                </div>
              )}
              <div className="case-info">
                <span className="case-meta">
                  {project.year}
                  {project.nda && <span>{page && <LockSimple aria-hidden />} NDA</span>}
                </span>
                <h3>{project.meta.title ?? project.slug}</h3>
              </div>
              <ArrowRight className="case-arrow" size={26} aria-hidden />
            </PageLink>
          </li>
        ))}
      </ul>
      {site.projectArchive && (
        <p className="case-archive">
          {s.olderWorks}{' '}
          <a href={site.projectArchive} target="_blank" rel="noreferrer">
            Behance <ArrowUpRight aria-hidden />
          </a>
        </p>
      )}
    </>
  )
}
