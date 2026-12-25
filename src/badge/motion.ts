export type Spring = { value: number; speed: number }

const REST = .0003

/** Exact damped spring step for a fixed target. Time in seconds, frequency in rad/s. */
export function advance(s: Spring, target: number, dt: number, frequency: number, damping: number): boolean {
  if (dt > 0) {
    const offset = s.value - target
    const decay = damping * frequency
    const w = frequency * Math.sqrt(Math.abs(1 - damping * damping))

    // Coefficients of the position and velocity solution. At critical damping
    // sin(w * dt) / w tends to dt, so there is no division by zero.
    let c = 0
    let t = 0
    if (damping > 1 && w > 0) {
      const slow = Math.exp((w - decay) * dt)
      const fast = Math.exp(-(w + decay) * dt)
      c = (slow + fast) / 2
      t = (slow - fast) / (2 * w)
    } else {
      const envelope = Math.exp(-decay * dt)
      if (envelope > 0) {
        c = envelope * Math.cos(w * dt)
        t = envelope * (w === 0 ? dt : Math.sin(w * dt) / w)
      }
    }

    s.value = target + offset * c + (s.speed + decay * offset) * t
    s.speed = s.speed * c - (frequency * frequency * offset + decay * s.speed) * t
  }

  if (Math.abs(s.value - target) > REST || Math.abs(s.speed) > REST) return true
  s.value = target
  s.speed = 0
  return false
}
