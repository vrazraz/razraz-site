import { afterEach, describe, expect, it, vi } from 'vitest'
import { bindBadgeDrag } from '../src/badge/drag'

afterEach(() => vi.unstubAllGlobals())

function setup(enabled = true, pointerType = 'touch') {
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('document', new EventTarget())
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const plane = Object.assign(new EventTarget(), {
    setPointerCapture: vi.fn(), hasPointerCapture: () => true, releasePointerCapture: vi.fn(),
    setAttribute: vi.fn(), removeAttribute: vi.fn(),
  })
  const change = vi.fn()
  const dispose = bindBadgeDrag(plane as unknown as HTMLElement, () => enabled, change)
  function pointer(type: string, clientX = 20, clientY = 40, pointerId = 1) {
    const target = type === 'pointerdown' ? plane : window
    target.dispatchEvent(Object.assign(new Event(type), {
      pointerId, pointerType, isPrimary: true, button: 0, clientX, clientY,
    }))
  }
  const click = (detail = 1) => plane.dispatchEvent(Object.assign(new Event('click', { cancelable: true }), { detail }))
  return { plane, change, pointer, click, dispose }
}

describe('Badge drag', () => {
  it('leaves slightly unsteady taps on the original button or link', () => {
    const { plane, change, pointer, click } = setup()
    pointer('pointerdown')
    pointer('pointermove', 23, 44)
    pointer('pointerup', 23, 44)
    expect(plane.setPointerCapture).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    expect(click()).toBe(true)
  })

  it('captures at six pixels and suppresses the release click without swallowing keyboard or later taps', () => {
    const { plane, change, pointer, click } = setup()
    pointer('pointerdown')
    pointer('pointermove', 26, 40)
    expect(plane.setPointerCapture).toHaveBeenCalledWith(1)
    pointer('pointerup', 90, 90, 2)
    pointer('pointermove', 75, 15)
    expect(change).toHaveBeenLastCalledWith({ startX: 20, startY: 40, dx: 55, dy: -25 })
    pointer('pointerup', 75, 15)
    expect(change).toHaveBeenLastCalledWith(null)
    expect(plane.releasePointerCapture).toHaveBeenCalledWith(1)
    expect(click()).toBe(false)
    expect(click(0)).toBe(true)
    pointer('pointerdown')
    pointer('pointerup')
    expect(click()).toBe(true)
  })

  it('ends a cancelled gesture once and stops listening on disposal', () => {
    const { change, pointer, dispose } = setup()
    pointer('pointerdown')
    pointer('pointermove', 50, 90)
    pointer('pointercancel')
    pointer('pointermove', 60, 90)
    dispose()
    pointer('pointerdown')
    pointer('pointermove', 80, 90)
    expect(change).toHaveBeenCalledTimes(2)
    expect(change).toHaveBeenLastCalledWith(null)
  })

  it.each([[false, 'touch'], [true, 'mouse']] as const)('skips drag for enabled=%s and desktop pointer=%s', (enabled, type) => {
    const { change, pointer, click } = setup(enabled, type)
    pointer('pointerdown')
    pointer('pointermove', 80, 90)
    pointer('pointerup', 80, 90)
    expect(change).not.toHaveBeenCalled()
    expect(click()).toBe(true)
  })
})
