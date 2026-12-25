import type { PetProject } from '../content'
import type { Theme } from '../hooks'
import { useI18n } from '../i18n'
import { Modal } from './Modal'
import { TelegramPost } from './PostPanel'

interface Props {
  project: PetProject
  theme: Theme
  onClose: () => void
}

export function PetProjectPanel({ project, theme, onClose }: Props) {
  const { s } = useI18n()
  const { title, kind, description, github, post } = project
  return (
    <Modal variant="post" label={title} onClose={onClose} toolbar={<span>{kind}</span>}>
      <article className="modal__body" key={project.id} tabIndex={0}>
        <h1 className="modal__title">{title}</h1>
        <p>{description}</p>
        {post && <TelegramPost key={theme} url={post.url} theme={theme} />}
        {(github || post) && (
          <div className="pet-project-sources">
            {github && <a className="modal__source" href={github} target="_blank" rel="noreferrer">{s.openOnGitHub}</a>}
            {post && <a className="modal__source" href={post.url} target="_blank" rel="noreferrer">{s.openInTelegram}</a>}
          </div>
        )}
      </article>
    </Modal>
  )
}
