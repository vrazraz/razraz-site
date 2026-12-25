import { describe, expect, it } from 'vitest'
import { advance, type Spring } from '../src/badge/motion'

describe('Badge spring', () => {
  it.each([.55, 1, 1.2])('follows the same trajectory at 30, 60 and 120 Hz for damping %s', damping => {
    const rates = [30, 60, 120]
    const states = rates.map(() => ({ value: -.4, speed: .7 }))
    for (let frame = 0; frame < 30; frame++) {
      const target = frame < 12 ? .85 : -.15
      rates.forEach((rate, index) => {
        for (let i = 0; i < rate / 30; i++) advance(states[index], target, 1 / rate, 9, damping)
      })
      for (const state of states.slice(1)) {
        expect(state.value).toBeCloseTo(states[0].value, 10)
        expect(state.speed).toBeCloseTo(states[0].speed, 10)
      }
    }
  })

  it('leaves motion unchanged when no time passes', () => {
    const s = { value: .5, speed: -2 }
    expect(advance(s, 0, 0, 7, .55)).toBe(true)
    expect(s).toEqual({ value: .5, speed: -2 })
  })

  it.each([.5, 1, 1.25])('settles after a long pause for damping %s', damping => {
    const s = { value: 0, speed: 5 }
    expect(advance(s, Math.PI, 1e9, 12, damping)).toBe(false)
    expect(s).toEqual({ value: Math.PI, speed: 0 })
  })

  it('requires both velocity and displacement to settle, and wakes up for a new target', () => {
    const s: Spring = { value: .0004, speed: 0 }
    expect(advance(s, 0, 0, 9, .7)).toBe(true)
    s.value = .0002
    s.speed = -.0004
    expect(advance(s, 0, 0, 9, .7)).toBe(true)
    s.speed = -.0002
    expect(advance(s, 0, 0, 9, .7)).toBe(false)
    expect(s).toEqual({ value: 0, speed: 0 })
    expect(advance(s, .5, 1 / 60, 9, .7)).toBe(true)
    expect(s.speed).toBeGreaterThan(0)
  })

  it('reaches the critically damped response without overshoot', () => {
    const s = { value: 0, speed: 0 }
    advance(s, 1, .1, 10, 1)
    expect(s.value).toBeCloseTo(1 - 2 / Math.E, 10)
    expect(s.speed).toBeCloseTo(10 / Math.E, 10)
  })

  it('flips through π with a small overshoot and stops exactly on the back face', () => {
    const s = { value: 0, speed: 0 }
    let peak = 0
    let moving = true
    for (let i = 0; moving && i < 180; i++) {
      moving = advance(s, Math.PI, 1 / 60, 11, .68)
      peak = Math.max(peak, s.value)
    }
    expect(peak).toBeGreaterThan(Math.PI * 1.04)
    expect(peak).toBeLessThan(Math.PI * 1.07)
    expect(moving).toBe(false)
    expect(s).toEqual({ value: Math.PI, speed: 0 })
  })
})
