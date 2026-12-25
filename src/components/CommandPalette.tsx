import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { blogPosts, getPetProjects, projectsByLang } from '../content'
import { useI18n } from '../i18n'
import { Modal } from './Modal'

type Navigate = (section: string, detail?: string) => void

export function CommandPalette({ navigate }: { navigate: Navigate }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && (event.code === 'KeyK' || event.key.toLowerCase() === 'k')) {
        event.preventDefault()
        if (!event.repeat) setOpen((current) => !current)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!open) return null

  return <SearchDialog navigate={navigate} onClose={() => setOpen(false)} />
}

interface Item {
  label: string
  hint: string
  section: string
  detail?: string
}

function SearchDialog({ navigate, onClose }: { navigate: Navigate; onClose: () => void }) {
  const { lang, s } = useI18n()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()

  const items = useMemo<Item[]>(
    () => [
      ...Object.entries(s.sections).map(([section, label]) => ({
        label,
        section,
        hint: s.hintSection,
      })),
      ...projectsByLang[lang].map((project) => ({
        label: project.meta.title ?? project.slug,
        hint: project.nda ? s.hintCaseNda : s.hintCase,
        section: 'projects',
        detail: project.slug,
      })),
      ...getPetProjects(lang).map(({ id, title }) => ({
        label: title,
        hint: s.sections['pet-projects'],
        section: 'pet-projects',
        detail: id,
      })),
      ...blogPosts.map((post) => ({
        label: post.title,
        hint: s.hintPost,
        section: 'blog',
        detail: post.id,
      })),
    ],
    [lang, s],
  )
  const search = query.trim().toLowerCase()
  const results = search ? items.filter((item) => item.label.toLowerCase().includes(search)) : items

  const select = (item?: Item) => {
    if (!item) return
    onClose()
    navigate(item.section, item.detail)
  }

  const move = (delta: number) => {
    if (!results.length) return
    const next = (index + delta + results.length) % results.length
    setIndex(next)
    listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <Modal
      variant="search"
      label={s.paletteAria}
      onClose={onClose}
      toolbar={
        <>
          <MagnifyingGlass size={24} aria-hidden />
          <input
            className="search-input"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-label={s.paletteAria}
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={results[index] ? `${listId}-${index}` : undefined}
            placeholder={s.palettePlaceholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setIndex(0)
              listRef.current?.scrollTo(0, 0)
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                move(event.key === 'ArrowDown' ? 1 : -1)
              } else if (event.key === 'Enter') {
                event.preventDefault()
                select(results[index])
              }
            }}
          />
        </>
      }
    >
      <ul className="search-results" id={listId} ref={listRef} role="listbox" aria-label={s.paletteAria}>
        {results.map((item, i) => (
          <li
            id={`${listId}-${i}`}
            key={`${item.section}-${item.detail ?? ''}`}
            role="option"
            aria-selected={i === index}
            onMouseMove={() => setIndex(i)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => select(item)}
          >
            <span>{item.label}</span>
            <small>{item.hint}</small>
          </li>
        ))}
      </ul>
      {!results.length && <p className="search-empty" role="status">{s.paletteEmpty}</p>}
      <footer className="search-footer">{s.paletteFoot}</footer>
    </Modal>
  )
}
