import { CanvasTexture, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three'
import { HINGE } from './model'
import { drawMark } from './print'

function webbing(color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 920
  const c = canvas.getContext('2d')!
  c.fillStyle = color
  c.fillRect(0, 0, 320, 920)
  c.translate(160, 920)
  c.rotate(-Math.PI / 2)
  c.fillStyle = '#181b14'
  drawMark(c, 128, 0, 188)
  c.font = '820 220px "Onest Variable", sans-serif'
  c.letterSpacing = '-15px'
  c.fillText('razraz', 287, 70, 580)
  c.resetTransform()

  // Interlaced polyester threads and a pair of tight woven selvedges.
  for (let y = 0; y < canvas.height; y += 4) {
    c.fillStyle = '#23370838'
    c.fillRect(0, y, 320, 1.8)
    c.fillStyle = '#f6ffdb25'
    c.fillRect(0, y + 2, 320, .95)
  }
  for (let x = 0; x < 320; x += 4) {
    c.fillStyle = x < 16 || x > 302 ? '#3b581088' : '#243b072d'
    c.fillRect(x, 0, 1.5, 920)
    c.fillStyle = '#f3ffd725'
    for (let y = 0; y < 920; y += 8) c.fillRect(x + 2, y + x % 8, 1.8, 3)
  }
  const map = new CanvasTexture(canvas)
  map.wrapT = RepeatWrapping
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return map
}

export function buildLanyard(color: string) {
  const fabric = new MeshStandardMaterial({
    map: webbing(color), roughness: .93, side: DoubleSide,
  })
  const { geometry, fit, bend } = lanyardGeometry()
  return { mesh: new Mesh(geometry, fabric), fit, bend }
}

// A single continuous band folds through the buckle. The two ends twist in
// opposite directions, with the front end catching the key light.
export function lanyardGeometry() {
  const width = .712
  const length = 8
  const loop = .043
  const geometry = new PlaneGeometry(width, 1, 20, 220)
  const { position, uv } = geometry.attributes
  const grid = uv.clone()
  const rest = position.clone()
  const pin = new Float32Array(position.count)
  const bow = new Float32Array(position.count)
  let bent = false

  function fit(aspect: number) {
    // Keep the left strand in view on narrow screens.
    const open = Math.min(1, Math.max(0, (aspect - .53) / .48))
    for (let i = 0; i < position.count; i++) {
      const u = grid.getX(i) - .5
      const s = (grid.getY(i) - .5) * 2
      const side = Math.sign(s)
      const t = Math.max(0, Math.abs(s) - loop) * length
      const fold = Math.min(1, Math.abs(s) / loop) * Math.PI * .5
      const twist = side * Math.min(.85, .54 * t)
      const slope = side > 0 ? -.14 + .77 * open : .61 + .14 * open
      const spread = (t - .4 * (1 - Math.exp(-2.5 * t))) * slope
      const edge = u * width * Math.cos(twist)
      const x = edge - side * spread
      const y = 3.746 - .095 * Math.cos(fold) + t + edge * side * slope * .75 * Math.min(1, t * 2)
      const z = side * (.095 * Math.sin(fold) + .21 * Math.sin(t * 1.2)) + u * width * Math.sin(twist)
      position.setXYZ(i, x, y, z + Math.cos(u * Math.PI) * .022)
      uv.setXY(i, u + .5, (side * t + fold * side * .095) / 2.04 - .21)

      // The fold follows the clasp rigidly. Smoothly pin each end in space.
      const a = t / (length * (1 - loop))
      const w = a * a * (3 - 2 * a)
      pin[i] = w
      bow[i] = side * w * (1 - w) * (.8 + u * .4)
    }
    rest.array.set(position.array)
    bent = false
    position.needsUpdate = uv.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }

  function bend(pullX: number, pullY: number, baseSwing: number, pullAngle: number) {
    const active = pullX !== 0 || pullY !== 0 || pullAngle !== 0
    if (!active && !bent) return
    bent = active

    // Undo the hanger's extra movement in its own coordinates at the pinned
    // ends. When lifted, the slack strands bow away from one another.
    const c = Math.cos(baseSwing + pullAngle), s = Math.sin(baseSwing + pullAngle)
    const dx = -c * pullX - s * pullY, dy = s * pullX - c * pullY
    const dc = Math.cos(pullAngle) - 1, ds = Math.sin(pullAngle)
    const lift = Math.max(0, pullY)
    for (let i = 0; i < position.count; i++) {
      const x = rest.getX(i), y = rest.getY(i) - HINGE
      const w = pin[i]
      position.setXYZ(i,
        x + w * (dc * x + ds * y + dx),
        rest.getY(i) + w * (dc * y - ds * x + dy),
        rest.getZ(i) + bow[i] * lift,
      )
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  return { geometry, fit, bend }
}
