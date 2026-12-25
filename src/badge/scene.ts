import {
  DirectionalLight, Group, Mesh, PerspectiveCamera, PMREMGenerator, Scene, Texture,
  WebGLRenderer, type Material, type Matrix4,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildLanyard } from './lanyard'
import { buildPass, CARD_WIDTH, HINGE } from './model'
import { advance, type Spring } from './motion'

// Mirror the Y axis between Three.js and CSS. This keeps native <a> targets
// registered with their printed rows even while the pass swings in perspective.
function cssMatrix(world: Matrix4, scale: number) {
  const m = world.toArray()
  for (const index of [1, 4, 6, 9, 13]) m[index] *= -1
  for (const index of [12, 13, 14]) m[index] *= scale
  return 'translate(-50%, -50%) matrix3d(' + m.join(',') + ')'
}

function release(scene: Scene) {
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  scene.traverse(node => {
    if (!(node instanceof Mesh)) return
    node.geometry.dispose()
    for (const material of [node.material].flat()) materials.add(material)
  })
  materials.forEach(material => {
    for (const item of Object.values(material)) if (item instanceof Texture) textures.add(item)
    material.dispose()
  })
  textures.forEach(texture => texture.dispose())
}

interface Pose {
  showBack: boolean
  docked: boolean
}

export function mountBadge(host: HTMLElement, canvas: HTMLCanvasElement, plane: HTMLElement,
  face: HTMLCanvasElement, reverse: HTMLCanvasElement, initial: Pose) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, .1, 70)
  camera.position.z = 17
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const environment = pmrem.fromScene(room, .01, .1, 100, { size: 128 })
  room.dispose()
  pmrem.dispose()
  scene.environment = environment.texture
  scene.environmentIntensity = .28
  const key = new DirectionalLight(0xfff9f1, 1.89)
  key.position.set(-4, 6, 7)
  const fill = new DirectionalLight(0xd8e7ff, .64)
  fill.position.set(5, 0, 4)
  const rim = new DirectionalLight(0xfff6eb, 1.75)
  rim.position.set(2, 4, -3)
  scene.add(key, fill, rim)

  const { body, axle, front, back } = buildPass(face, reverse)
  const swivel = new Group()
  const hanger = new Group()
  const band = buildLanyard(getComputedStyle(host).getPropertyValue('--signal').trim())
  hanger.position.set(-.3, HINGE - .21, 0)
  axle.position.y = band.mesh.position.y = body.position.y = -HINGE
  scene.add(hanger)
  hanger.add(axle, band.mesh, swivel)
  swivel.add(body)

  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController()
  const { signal } = listeners
  const swing = { value: -.038, speed: 0 }
  const tilt = { value: 0, speed: 0 }
  const turn = { value: initial.showBack ? Math.PI : 0, speed: 0 }
  const pointer = { x: 0, y: 0 }
  let { showBack: isBack, docked } = initial
  let frame = 0
  let last = 0
  let scale = 1

  function draw() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(update)
  }
  function update(now: number) {
    frame = 0
    const dt = Math.min(.05, (now - last) / 1000)
    last = now
    let moving = false
    function approach(s: Spring, target: number, frequency: number, ratio: number) {
      if (media.matches) {
        s.value = target
        s.speed = 0
      } else if (advance(s, target, dt, frequency, ratio)) moving = true
    }
    const x = media.matches ? 0 : pointer.x
    const y = media.matches ? 0 : pointer.y
    approach(swing, (isBack ? .046 : .096) + x * .083, 6.3, .46)
    approach(tilt, -.026 - y * .177, 9, .62)
    approach(turn, (isBack ? Math.PI + .075 : -.205) + x * .37, 10.5, .74)
    hanger.rotation.z = swing.value
    hanger.position.x = -.3 + (swing.value - .096) * 1.35
    swivel.rotation.set(tilt.value, turn.value, 0, 'XYZ')
    renderer.render(scene, camera)
    const surface = isBack ? back : front
    plane.style.transform = cssMatrix(surface.matrixWorld, scale)
    if (moving) draw()
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return
    scale = plane.offsetWidth / CARD_WIDTH
    band.fit(w / h)
    const focal = scale * camera.position.z
    host.style.perspective = focal + 'px'
    camera.aspect = w / h
    camera.fov = 360 / Math.PI * Math.atan(h / (2 * focal))
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(Math.max(1.5, devicePixelRatio), 2.5, 2600 / Math.max(w, h)))
    renderer.setSize(w, h, false)
    draw()
  }

  function reset() {
    pointer.x = pointer.y = 0
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  observer.observe(plane)
  window.addEventListener('pointermove', e => {
    if (docked || e.pointerType === 'touch' || e.buttons || media.matches || document.querySelector('dialog[open]')) return
    const rect = host.getBoundingClientRect()
    const radius = scale * CARD_WIDTH * .78
    pointer.x = Math.tanh((e.clientX - rect.left - rect.width / 2) / radius)
    pointer.y = Math.tanh((e.clientY - rect.top - rect.height / 2) / radius)
    draw()
  }, { signal })
  document.documentElement.addEventListener('pointerleave', reset, { signal })
  window.addEventListener('blur', reset, { signal })
  media.addEventListener('change', reset, { signal })
  resize()
  return {
    setPose(next: Pose) {
      if (next.showBack === isBack && next.docked === docked) return
      docked = next.docked
      isBack = next.showBack
      swing.speed += isBack ? -.85 : .85
      if (docked) reset()
      else draw()
    },
    dispose() {
      listeners.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      release(scene)
      environment.dispose()
      renderer.dispose()
      host.style.removeProperty('perspective')
      plane.style.removeProperty('transform')
    },
  }
}
