import { ArrowUpRight } from '@phosphor-icons/react'
import { getPetProjects } from '../content'
import { routeHash } from '../hooks'
import { useI18n } from '../i18n'
import { PageLink } from './PageLink'

export function PetProjectsFrame({ page, onOpenProject }: { page: boolean; onOpenProject: (id: string) => void }) {
  const { lang, s } = useI18n()
  return (
    <>
      <h2>{s.sections['pet-projects']}</h2>
      <ul className="post-index">
        {getPetProjects(lang).map(({ id, title, kind }) => (
          <li key={id}>
            <PageLink className="pet-project-link" href={routeHash(page, 'pet-projects', id)} onOpen={() => onOpenProject(id)}>
              <small>{kind}</small>
              <h3 className="pet-project-title">
                {title}
                <ArrowUpRight size="1em" aria-hidden />
              </h3>
            </PageLink>
          </li>
        ))}
      </ul>
    </>
  )
}
