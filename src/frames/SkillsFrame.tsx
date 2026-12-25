import { getFrameDoc } from '../content'
import { useI18n } from '../i18n'

export function SkillsFrame() {
  const { lang, s } = useI18n()
  const { meta, html } = getFrameDoc(lang, 'skills')
  return (
    <>
      <h2>{meta.title ?? s.sections.skills}</h2>
      {meta.subtitle && <p>{meta.subtitle}</p>}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </>
  )
}
