import type { ReactNode } from 'react'

interface Props {
  href: string
  className?: string
  children: ReactNode
  onOpen: () => void
}

/** Оставляем браузеру переход в новой вкладке и копирование адреса. */
export function PageLink({ href, className, children, onOpen }: Props) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        onOpen()
      }}
    >
      {children}
    </a>
  )
}
