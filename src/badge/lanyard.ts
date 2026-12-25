import { CanvasTexture, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three'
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

// A single continuous band folds through the buckle. The two ends twist in
// opposite directions, with the front end catching the key light.
export function buildLanyard(color: string) {
  const fabric = new MeshStandardMaterial({
    map: webbing(color), roughness: .93, side: DoubleSide,
  })
  const width = .712
  const length = 8
  const geometry = new PlaneGeometry(width, 1, 20, 220)
  const { position, uv } = geometry.attributes
  const grid = uv.clone()
  function fit(aspect: number) {
    // Keep the left strand in view on narrow screens.
    const open = Math.min(1, Math.max(0, (aspect - .53) / .48))
    for (let i = 0; i < position.count; i++) {
      const u = grid.getX(i) - .5
      const s = (grid.getY(i) - .5) * 2
      const side = Math.sign(s)
      const t = Math.max(0, Math.abs(s) - .043) * length
      const fold = Math.min(1, Math.abs(s) / .043) * Math.PI * .5
      const twist = side * Math.min(.85, .54 * t)
      const slope = side > 0 ? -.14 + .77 * open : .61 + .14 * open
      const spread = (t - .4 * (1 - Math.exp(-2.5 * t))) * slope
      const edge = u * width * Math.cos(twist)
      const x = edge - side * spread
      const y = 3.746 - .095 * Math.cos(fold) + t + edge * side * slope * .75 * Math.min(1, t * 2)
      const z = side * (.095 * Math.sin(fold) + .21 * Math.sin(t * 1.2)) + u * width * Math.sin(twist)
      position.setXYZ(i, x, y, z + Math.cos(u * Math.PI) * .022)
      uv.setXY(i, u + .5, (side * t + fold * side * .095) / 2.04 - .21)
    }
    position.needsUpdate = uv.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
  return { mesh: new Mesh(geometry, fabric), fit }
}
