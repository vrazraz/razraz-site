import { useEffect, useRef, useState } from 'react'
import type { BlogPost } from '../content'
import type { Theme } from '../hooks'
import { useI18n } from '../i18n'
import { Modal } from './Modal'

export function TelegramPost({ url, theme }: { url: string; theme: Theme }) {
  const { lang } = useI18n()
  const holder = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')

  useEffect(() => {
    const el = holder.current!
    const script = document.createElement('script')
    script.src = 'https://telegram.org/js/telegram-widget.js?22'
    script.async = true
    script.dataset.telegramPost = url.replace(/^https?:\/\/t\.me\//, '')
    script.dataset.width = '100%'
    if (theme === 'dark') script.dataset.dark = '1'
    script.onload = () => setStatus('loaded')
    script.onerror = () => setStatus('error')
    el.appendChild(script)
    return () => {
      script.onload = script.onerror = null
      el.replaceChildren()
    }
  }, [url, theme])

  return (
    <>
      {status === 'loading' && (
        <p role="status" className="modal__meta">
          {lang === 'ru' ? 'Загружаю пост…' : 'Loading post…'}
        </p>
      )}
      {status === 'error' && (
        <p role="status" className="modal__meta">
          {lang === 'ru' ? 'Не удалось загрузить пост.' : 'Couldn’t load this post.'}
        </p>
      )}
      <div className="telegram-post" ref={holder} />
    </>
  )
}

export function PostPanel({ post, theme, onClose }: { post: BlogPost; theme: Theme; onClose: () => void }) {
  const { s } = useI18n()
  const fmt = new Intl.DateTimeFormat(s.dateLocale, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })

  return (
    <Modal
      variant="post"
      label={post.title}
      onClose={onClose}
      toolbar={<time dateTime={post.date}>{fmt.format(new Date(post.date))}</time>}
    >
      <article className="modal__body" key={post.id} tabIndex={0}>
        <h1 className="modal__title">{post.title}</h1>
        <TelegramPost key={theme} url={post.url} theme={theme} />
        <a className="modal__source" href={post.url} target="_blank" rel="noreferrer">
          {s.openInTelegram}
        </a>
      </article>
    </Modal>
  )
}
