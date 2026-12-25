import { getFrameDoc, resumeTimelines } from '../content'
import { useI18n } from '../i18n'

export function ResumeFrame({ page = true }: { page?: boolean }) {
  const { lang, s } = useI18n()
  const { meta, html } = getFrameDoc(lang, 'resume')
  return (
    <>
      <h2>{page ? meta.title ?? s.sections.resume : s.sections.resume}</h2>
      {meta.subtitle && <p>{meta.subtitle}</p>}
      <ol className="career">
        {resumeTimelines[lang].map(({ period, role, company, details }) => (
          <li key={period}>
            <span>{period}</span>
            <div>
              <h3>{company}</h3>
              <p className="career-role">{role}</p>
              <p>{details}</p>
            </div>
          </li>
        ))}
      </ol>
      {html && <div dangerouslySetInnerHTML={{ __html: html }} />}
    </>
  )
}
