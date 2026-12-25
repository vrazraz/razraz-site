import {
  DirectionalLight, Group, Mesh, PerspectiveCamera, Plane, PMREMGenerator, Ray, Scene, Texture, Vector3,
  WebGLRenderer, type Material, type Matrix4,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { BadgeDrag } from './drag'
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

// Follow the finger directly, with elastic resistance near the end of the strap.
function pull(s: Spring, distance: number, limit: number, dt: number) {
  const edge = limit * .7
  const excess = Math.max(0, Math.abs(distance) - edge)
  const range = limit - edge
  const next = distance - Math.sign(distance) * (excess - range * Math.tanh(excess / range))
  const speed = (next - s.value) / Math.max(.01, dt)
  s.speed = .55 * s.speed + .45 * Math.max(-8, Math.min(8, speed))
  s.value = next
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
  const roll = { value: 0, speed: 0 }
  const pullX = { value: 0, speed: 0 }
  const pullY = { value: 0, speed: 0 }
  const point = new Vector3()
  let grip: ReturnType<typeof grab> | undefined
  let dragging = false
  const pointer = { x: 0, y: 0 }
  let { showBack: isBack, docked } = initial
  let frame = 0
  let last = 0
  let scale = 1

  function grab({ startX, startY }: BadgeDrag) {
    const rect = host.getBoundingClientRect()
    const x = (startX - rect.left - rect.width / 2) / scale
    const y = (rect.top + rect.height / 2 - startY) / scale
    const surface = isBack ? back : front
    const ray = new Ray(camera.position, new Vector3(x, y, -camera.position.z).normalize())
    const facePlane = new Plane(new Vector3(0, 0, 1)).applyMatrix4(surface.matrixWorld)
    const hit = ray.intersectPlane(facePlane, new Vector3())
    const local = hit ? surface.worldToLocal(hit) : new Vector3()
    return { local, x, y, dx: 0, dy: 0, limitX: Math.min(2.7, rect.width * .43 / scale) }
  }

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
    const x = media.matches || grip ? 0 : pointer.x
    const y = media.matches || grip ? 0 : pointer.y
    const dx = grip && !media.matches ? grip.dx : 0
    const dy = grip && !media.matches ? grip.dy : 0
    approach(swing, (isBack ? .046 : .096) + x * .083, 6.3, .46)
    approach(roll, .3 * Math.tanh(dx * .7 + dy * (grip?.local.x ?? 0) * .13), grip ? 16 : 8, grip ? .72 : .43)
    approach(tilt, -.026 - y * .177 + .15 * Math.tanh(dy * .65), grip ? 16 : 9, .62)
    approach(turn, (isBack ? Math.PI + .075 : -.205) + x * .37 + .24 * Math.tanh(dx * .7), grip ? 16 : 10.5, .74)
    hanger.rotation.z = swing.value + roll.value
    hanger.position.set(-.3 + (swing.value - .096) * 1.35, HINGE - .21, 0)
    swivel.rotation.set(tilt.value, turn.value, 0, 'XYZ')
    const surface = isBack ? back : front
    if (grip) {
      // Reproject the grabbed point after rotation so it stays under the finger.
      surface.localToWorld(point.copy(grip.local))
      const depth = 1 - point.z / camera.position.z
      pull(pullX, (grip.x + grip.dx) * depth - point.x, grip.limitX, dt)
      pull(pullY, (grip.y + grip.dy) * depth - point.y, 2.7, dt)
      if (!dragging) grip = undefined
      if (!grip || Math.abs(pullX.speed) + Math.abs(pullY.speed) > .01) moving = true
    } else {
      approach(pullX, 0, 9, .49)
      approach(pullY, 0, 12, .57)
    }
    hanger.position.x += pullX.value
    hanger.position.y += pullY.value
    band.bend(pullX.value, pullY.value, swing.value, roll.value)
    renderer.render(scene, camera)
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
  const narrow = matchMedia('(max-width: 760px)')
  observer.observe(host)
  observer.observe(plane)
  window.addEventListener('pointermove', e => {
    if (docked || grip || narrow.matches || e.pointerType !== 'mouse' || e.buttons || media.matches || document.querySelector('dialog[open]')) return
    const rect = host.getBoundingClientRect()
    const radius = scale * CARD_WIDTH * .78
    pointer.x = Math.tanh((e.clientX - rect.left - rect.width / 2) / radius)
    pointer.y = Math.tanh((e.clientY - rect.top - rect.height / 2) / radius)
    draw()
  }, { signal })
  document.documentElement.addEventListener('pointerleave', reset, { signal })
  window.addEventListener('blur', reset, { signal })
  media.addEventListener('change', reset, { signal })
  narrow.addEventListener('change', reset, { signal })
  resize()
  return {
    refreshPrint() {
      for (const { material } of [front, back]) {
        if (material.map) material.map.needsUpdate = true
      }
      draw()
    },
    setDrag(next: BadgeDrag | null) {
      dragging = !!next && !docked
      if (next && !docked) {
        grip ??= grab(next)
        grip.dx = next.dx / scale
        grip.dy = -next.dy / scale
        pointer.x = pointer.y = 0
      }
      // Render even a quick flick that started and ended between two frames.
      draw()
    },
    setPose(next: Pose) {
      if (next.showBack === isBack && next.docked === docked) return
      grip = undefined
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
