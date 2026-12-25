import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from '@phosphor-icons/react'
import { useI18n } from '../i18n'

interface ModalProps {
  variant: 'project' | 'post' | 'gate' | 'search'
  label: string
  toolbar?: ReactNode
  children: ReactNode
  onClose: () => void
}

export function Modal({ variant, label, toolbar, children, onClose }: ModalProps) {
  const { s } = useI18n()
  const ref = useRef<HTMLDialogElement>(null)
  const startedOutside = useRef(false)

  // Native modal focus containment and restoration also work with nested search.
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector('input')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={`modal modal--${variant}`}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onPointerDown={(event) => {
        startedOutside.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (startedOutside.current && event.target === event.currentTarget) onClose()
      }}
    >
      <header className="modal__toolbar">
        {toolbar}
        <button className="modal__icon modal__close" aria-label={s.close} onClick={onClose}>
          <X size={23} aria-hidden />
        </button>
      </header>
      {children}
    </dialog>
  )
}
