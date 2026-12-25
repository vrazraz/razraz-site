import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { lanyardGeometry } from '../src/badge/lanyard'
import { HINGE } from '../src/badge/model'

describe('Badge lanyard', () => {
  it.each([.46, 1.42])('keeps both ends anchored and the fold on the clasp at aspect %s', aspect => {
    const { geometry, fit, bend } = lanyardGeometry()
    fit(aspect)
    const { position } = geometry.attributes
    const swing = .096
    const axis = new Vector3(0, 0, 1)
    const local = (i: number) => new Vector3().fromBufferAttribute(position, i)
    const world = (i: number, x = 0, y = 0, angle = 0) =>
      local(i).sub(new Vector3(0, HINGE, 0)).applyAxisAngle(axis, swing + angle).add(new Vector3(x, y, 0))
    const ends = [0, position.count - 1]
    const anchors = ends.map(i => world(i))
    const middle = Math.floor(position.count / 2)
    const clasp = local(middle)
    const rest = position.array.slice()
    for (const [x, y, angle] of [[2.4, -2, .35], [-1.8, 2.6, -.4]]) {
      bend(x, y, swing, angle)
      ends.forEach((i, n) => expect(world(i, x, y, angle).distanceTo(anchors[n])).toBeLessThan(1e-5))
      expect(local(middle)).toEqual(clasp)
    }
    bend(0, 0, swing, 0)
    expect(position.array).toEqual(rest)
    const buffer = 'version' in position ? position : position.data
    const version = buffer.version
    bend(0, 0, swing + .05, 0)
    expect(buffer.version).toBe(version)
  })
})
