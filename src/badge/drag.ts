export type BadgeDrag = { startX: number; startY: number; dx: number; dy: number }

export function bindBadgeDrag(plane: HTMLElement, enabled: () => boolean,
  onChange: (drag: BadgeDrag | null) => void) {
  const listeners = new AbortController()
  const { signal } = listeners
  const narrow = matchMedia('(max-width: 760px)')
  let press: { id: number; startX: number; startY: number } | undefined
  let dragging = false
  let suppressClick = false

  function finish() {
    if (!press) return
    const { id } = press
    press = undefined
    if (!dragging) return
    dragging = false
    if (plane.hasPointerCapture(id)) plane.releasePointerCapture(id)
    plane.removeAttribute('data-dragging')
    onChange(null)
  }

  plane.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || press) return
    suppressClick = false
    if (!enabled() || (e.pointerType === 'mouse' && !narrow.matches)) return
    press = { id: e.pointerId, startX: e.clientX, startY: e.clientY }
  }, { signal })

  window.addEventListener('pointermove', e => {
    if (press?.id !== e.pointerId) return
    if (!enabled()) return finish()
    const { startX, startY } = press
    const dx = e.clientX - startX, dy = e.clientY - startY
    if (!dragging) {
      // Leave taps with the child button or link that received pointerdown.
      if (Math.hypot(dx, dy) < 6) return
      plane.setPointerCapture(e.pointerId)
      plane.setAttribute('data-dragging', '')
      dragging = suppressClick = true
    }
    onChange({ startX, startY, dx, dy })
  }, { signal })

  function endPointer(e: PointerEvent) {
    if (press?.id === e.pointerId) finish()
  }
  window.addEventListener('pointerup', endPointer, { signal })
  window.addEventListener('pointercancel', endPointer, { signal })
  plane.addEventListener('lostpointercapture', e => {
    // Touch transfers implicit capture from a child to the whole print.
    if (e.target === plane) endPointer(e)
  }, { signal })
  window.addEventListener('blur', finish, { signal })
  window.addEventListener('resize', finish, { signal })
  document.addEventListener('visibilitychange', finish, { signal })
  plane.addEventListener('dragstart', e => {
    if (press) e.preventDefault()
  }, { signal })
  plane.addEventListener('click', e => {
    if (!suppressClick || !e.detail) return
    e.preventDefault()
    e.stopPropagation()
  }, { capture: true, signal })
  return () => {
    listeners.abort()
    finish()
  }
}
