import { useId, useRef, useState } from 'react'
import { LockSimple } from '@phosphor-icons/react'
import { telegramUrl } from '../content'
import { useI18n } from '../i18n'
import { Modal } from './Modal'

const NDA_PASSWORD = '1234'

export function PasswordGate({
  title,
  onSuccess,
  onClose,
}: {
  title: string
  onSuccess: () => void
  onClose: () => void
}) {
  const { s } = useI18n()
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const errorId = useId()

  const submit = () => {
    if (value === NDA_PASSWORD) {
      onSuccess()
    } else {
      setError(true)
      setValue('')
      inputRef.current?.focus()
    }
  }

  return (
    <Modal
      variant="gate"
      label={s.ndaTitle}
      onClose={onClose}
      toolbar={<LockSimple size={25} aria-hidden />}
    >
      <div className="modal__body">
        <h2 className="modal__title">{s.ndaTitle}</h2>
        <p>
          {s.ndaText(title)}{' '}
          <a href={telegramUrl} target="_blank" rel="noreferrer">{s.ndaRequest}</a>.
        </p>
        <form
          className="gate-form"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <input
            ref={inputRef}
            type="password"
            autoComplete="current-password"
            inputMode="numeric"
            placeholder={s.password}
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setError(false)
            }}
            aria-label={s.password}
            aria-invalid={error}
            aria-describedby={error ? errorId : undefined}
          />
          <button type="submit">{s.open}</button>
        </form>
        {error && <p className="gate-error" id={errorId} role="alert">{s.wrongPassword}</p>}
      </div>
    </Modal>
  )
}
