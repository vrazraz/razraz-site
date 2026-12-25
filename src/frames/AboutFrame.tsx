import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Copy } from '@phosphor-icons/react'
import { getFrameDoc, site } from '../content'
import { useI18n } from '../i18n'

export function AboutFrame() {
  const { lang, s } = useI18n()
  const { meta, html } = getFrameDoc(lang, 'about')
  const [copied, setCopied] = useState(false)
  const feedback = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(feedback.current), [])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email)
    } catch {
      // Без доступа к Clipboard API оставляем адрес выделенным для ручного копирования.
      const email = document.querySelector(`.standard__about a[href="mailto:${site.email}"]`)
      if (!email) return
      const selection = window.getSelection()
      selection?.selectAllChildren(email)
      if (!document.execCommand('copy')) return
      selection?.removeAllRanges()
    }
    setCopied(true)
    window.clearTimeout(feedback.current)
    feedback.current = window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <>
      <img
        className="profile-photo"
        src={`${import.meta.env.BASE_URL}avatar.webp`}
        alt={s.siteName}
        width={104}
        height={104}
      />
      <h1>{meta.title ?? s.sections.about}</h1>
      {meta.subtitle && !html.includes(meta.subtitle) && <p>{meta.subtitle}</p>}
      <div className="profile-bio" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="profile-social">
        {site.social.filter(({ url }) => !html.includes(url)).map(({ label, url }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {label} <ArrowUpRight aria-hidden />
          </a>
        ))}
        <button type="button" onClick={copyEmail} aria-live="polite">
          <Copy aria-hidden /> {copied ? s.copied : s.copyEmail}
        </button>
      </div>
    </>
  )
}
