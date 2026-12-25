import { useMemo, useState } from 'react'
import { CaretDown } from '@phosphor-icons/react'
import { blogPosts, type BlogPost } from '../content'
import { routeHash } from '../hooks'
import { useI18n } from '../i18n'
import { PageLink } from './PageLink'

const VISIBLE_POSTS = 7

export function BlogFrame({ page, onOpenPost }: { page: boolean; onOpenPost: (id: string) => void }) {
  const { lang, s } = useI18n()
  const [expanded, setExpanded] = useState(() => window.location.hash === routeHash(page, 'blog'))
  const fmt = useMemo(
    () => new Intl.DateTimeFormat(s.dateLocale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
    [s.dateLocale],
  )

  const renderPost = (post: BlogPost) => (
    <li key={post.id}>
      <PageLink href={routeHash(page, 'blog', post.id)} onOpen={() => onOpenPost(post.id)}>
        <time dateTime={post.date}>{fmt.format(new Date(post.date))}</time>
        <span lang="ru">
          {post.title}
          {post.tags?.length ? <small>{post.tags.join(' · ')}</small> : null}
        </span>
      </PageLink>
    </li>
  )

  return (
    <>
      <h2>{s.sections.blog}</h2>
      {blogPosts.length === 0 && <p>{s.blogEmpty}</p>}
      {blogPosts.length > 0 && lang !== 'ru' && <p>{s.blogNote}</p>}
      <ul className="post-index">{(page ? blogPosts.slice(0, VISIBLE_POSTS) : blogPosts).map(renderPost)}</ul>
      {page && blogPosts.length > VISIBLE_POSTS && (
        <>
          <button
            className="post-toggle"
            type="button"
            aria-expanded={expanded}
            aria-controls="post-archive"
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? s.collapse : s.seeAll(blogPosts.length)}
            <CaretDown aria-hidden />
          </button>
          <ul id="post-archive" className="post-index" hidden={!expanded}>
            {expanded && blogPosts.slice(VISIBLE_POSTS).map(renderPost)}
          </ul>
        </>
      )}
    </>
  )
}
