import { ArrowLeft, ArrowRight, ArrowUpRight } from '@phosphor-icons/react'
import type { ProjectDoc } from '../content'
import { useI18n } from '../i18n'
import { Modal } from './Modal'

export function ProjectPanel({
  project,
  prevSlug,
  nextSlug,
  onOpen,
  onClose,
}: {
  project: ProjectDoc
  prevSlug?: string
  nextSlug?: string
  onOpen: (slug: string) => void
  onClose: () => void
}) {
  const { lang, s } = useI18n()
  const title = project.meta.title ?? project.slug
  const meta = [project.year, ...project.tags].filter(Boolean).join(' · ')

  return (
    <Modal
      variant="project"
      label={title}
      onClose={onClose}
      toolbar={
        <>
          <button
            className="modal__icon"
            disabled={!prevSlug}
            onClick={() => prevSlug && onOpen(prevSlug)}
            aria-label={s.prevCase}
            title={s.prevCase}
          >
            <ArrowLeft size={22} aria-hidden />
          </button>
          <button
            className="modal__icon"
            disabled={!nextSlug}
            onClick={() => nextSlug && onOpen(nextSlug)}
            aria-label={s.nextCase}
            title={s.nextCase}
          >
            <ArrowRight size={22} aria-hidden />
          </button>
        </>
      }
    >
      <article className="modal__body" key={project.slug} tabIndex={0}>
        {meta && <p className="modal__meta">{meta}</p>}
        <h1 className="modal__title" aria-live="polite">{title}</h1>
        <div className="case-copy" dangerouslySetInnerHTML={{ __html: project.html }} />
        {project.link && (
          <a className="modal__source" href={project.link} target="_blank" rel="noreferrer">
            {lang === 'ru' ? 'Открыть проект' : 'Open project'}
            <ArrowUpRight size={20} aria-hidden />
          </a>
        )}
      </article>
    </Modal>
  )
}
