import {
  CanvasTexture, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, SRGBColorSpace,
  TorusGeometry, TubeGeometry, Vector3,
} from 'three'
import laminate from './laminate.glsl?raw'
import { HEIGHT, SLOT_Y, WIDTH } from './print'

export const CARD_WIDTH = 4
export const CARD_HEIGHT = CARD_WIDTH * HEIGHT / WIDTH
export const HINGE = 3.29
const HOLE = CARD_HEIGHT / 2 - SLOT_Y * CARD_WIDTH / WIDTH

function rounded(path: Path, w: number, h: number, r: number, y = 0) {
  const l = -w / 2, b = y - h / 2, t = y + h / 2
  path.moveTo(l + r, b)
  path.lineTo(-l - r, b)
  path.absarc(-l - r, b + r, r, -Math.PI / 2, 0)
  path.lineTo(-l, t - r)
  path.absarc(-l - r, t - r, r, 0, Math.PI / 2)
  path.lineTo(l + r, t)
  path.absarc(l + r, t - r, r, Math.PI / 2, Math.PI)
  path.lineTo(l, b + r)
  path.absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5)
  path.closePath()
}

function blank(margin: number) {
  const outline = new Shape()
  rounded(outline, CARD_WIDTH + margin * 2, CARD_HEIGHT + margin * 2, .22 + margin)
  const slot = new Path()
  rounded(slot, .96, .198, .098, HOLE)
  outline.holes.push(slot)
  return outline
}

function printGeometry() {
  const geometry = new ShapeGeometry(blank(0), 16)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / CARD_WIDTH + .5, position.getY(i) / CARD_HEIGHT + .5)
  }
  return geometry
}

function foilPrint(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  const material = new MeshPhysicalMaterial({
    map: texture, roughness: .67, clearcoat: .2, clearcoatRoughness: .34,
    specularIntensity: .18,
  })
  // The mesh stays opaque. Canvas alpha is the coverage of the print over
  // the foil, including the fine edges of the lettering and the smile.
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + laminate)
      .replace('#include <lights_physical_fragment>', `
        float foil = 1.0 - diffuseColor.a;
        vec2 sheet = (vMapUv - 0.5) * vec2(1.0, ${HEIGHT / WIDTH});
        FoilSurface surface;
        if (foil > 0.0) {
          // A finer diffraction pattern keeps several facets visible on the small top emblem.
          if (vMapUv.y > 0.85 && vMapUv.x < 0.25) sheet *= 2.4;
          surface = etchedMetal(sheet);
          vec2 slope = 0.11 * surface.facet + 0.012 * surface.grain + 0.021 * surface.warp;
          normal = normalize(normal + vec3(slope * foil, 0.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.51, 0.49, 0.48), foil);
          metalnessFactor = mix(metalnessFactor, 0.97, foil);
          roughnessFactor = mix(roughnessFactor, 0.69 + 0.11 * surface.grain.y, foil);
        }
        #include <lights_physical_fragment>
        material.clearcoat *= 1.0 - foil;
      `)
      .replace('#include <opaque_fragment>', `
        if (foil > 0.0) {
          vec3 ray = reflect(-geometryViewDir, normal);
          outgoingLight = mix(outgoingLight, foilLight(surface, sheet, ray, outgoingLight), foil);
        }
        #include <opaque_fragment>
      `)
  }
  return material
}

// Bent wire runs through the real cut-out. The axle keeps the fabric
// stationary while the pass turns over below it.
function wire(points: number[][], radius: number, metal: MeshStandardMaterial) {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)), true)
  return new Mesh(new TubeGeometry(curve, 96, radius, 12, true), metal)
}

export function buildPass(face: HTMLCanvasElement, reverse: HTMLCanvasElement) {
  const body = new Group()
  const geometry = printGeometry()
  const front = new Mesh(geometry, foilPrint(face))
  const back = new Mesh(geometry, foilPrint(reverse))
  front.position.z = .078
  back.position.z = -.078
  back.rotation.y = Math.PI
  const edge = new MeshPhysicalMaterial({
    color: 0xb9b8b4, metalness: .32, roughness: .21, clearcoat: 1, clearcoatRoughness: .14,
  })
  const core = new Mesh(new ExtrudeGeometry(blank(.02), {
    depth: .104, bevelSegments: 6, bevelThickness: .025, bevelSize: .025, curveSegments: 16,
  }), edge)
  core.position.z = -.052
  body.add(core, front, back)

  const polished = new MeshStandardMaterial({ color: 0xe4e6e8, metalness: 1, roughness: .15 })
  const steel = new MeshStandardMaterial({ color: 0x929395, metalness: 1, roughness: .28 })
  const axle = new Group()
  const hook = wire([
    [0, 3.18, .057], [0, 3.08, .119], [0, 2.77, .184],
    [0, 2.57, .173], [0, 2.5, 0], [0, 2.56, -.176],
    [0, 2.76, -.188], [0, 3.07, -.113], [0, 3.18, -.05],
  ], .059, polished)
  hook.rotation.y = -.34
  body.add(hook)

  function collar(parent: Group, y: number, r1: number, r2: number, h: number, material = polished) {
    const mesh = new Mesh(new CylinderGeometry(r1, r2, h, 40), material)
    mesh.position.y = y
    parent.add(mesh)
  }
  collar(body, 3.177, .127, .107, .094, steel)
  collar(body, 3.222, .146, .14, .046)
  collar(body, 3.267, .086, .085, .08, steel)
  collar(axle, 3.34, .12, .141, .069)
  const joint = new Mesh(new TorusGeometry(.128, .018, 10, 36), polished)
  joint.rotation.x = Math.PI / 2
  joint.position.y = 3.32
  axle.add(joint)
  axle.add(wire([
    [-.38, 3.746, 0], [0, 3.746, 0], [.38, 3.746, 0], [.441, 3.685, 0],
    [.403, 3.534, 0], [.17, 3.407, 0], [0, 3.386, 0],
    [-.17, 3.407, 0], [-.403, 3.534, 0], [-.441, 3.685, 0],
  ], .05, polished))
  return { body, axle, front, back }
}
