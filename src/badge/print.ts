import { encode } from 'uqr'
import { site, telegramUrl } from '../content'
import { BADGE_SECTIONS, routeHash } from '../hooks'
import { STR, type Lang } from '../i18n'
import markSvg from '../assets/razraz-mark.svg?raw'

// The artwork and the live links on the reverse share these print coordinates.
export const WIDTH = 1000
export const HEIGHT = 1450
export const SLOT_Y = 100
const INK = '#171716'
const PAPER = '#f5f4ee'
const BACK_INSET = 115
const ROW_HEIGHT = 136
const MENU_TOP = 198
const CONTACT_TOP = 1000
export const TELEGRAM_BOX = { left: 28, top: 1173, width: 570, height: 264 }
export const LANGUAGE_BUTTONS = (['en', 'ru'] as const).map((id, index) => ({
  id, left: 620 + index * 150, top: 15, width: 150, height: 170,
}))

export function badgeLinks(lang: Lang) {
  const { sections, mentorship } = STR[lang]
  const menu = [
    ...BADGE_SECTIONS.map(id => ({ label: sections[id], href: routeHash(false, id) })),
    { label: mentorship, href: site.mentorshipUrl },
  ]
  const pages = menu.map((link, index) => ({
    ...link, top: MENU_TOP + index * ROW_HEIGHT, height: ROW_HEIGHT,
  }))
  const contacts = site.social.map(({ url, label }, index) => ({
    label: label === 'Gmail' ? 'Email' : label, href: url,
    top: CONTACT_TOP + index * ROW_HEIGHT, height: ROW_HEIGHT,
  }))
  return [...pages, ...contacts]
}

type Context = CanvasRenderingContext2D

// Reuse all SVG outlines so the card, foil and fabric can each use their own ink.
let mark: { paths: Path2D[]; box: DOMRect } | undefined

export function drawMark(c: Context, x: number, y: number, size: number) {
  if (!mark) {
    const svg = new DOMParser().parseFromString(markSvg, 'image/svg+xml').querySelector('svg')!
    mark = {
      paths: Array.from(svg.querySelectorAll('path'), path => new Path2D(path.getAttribute('d')!)),
      box: svg.viewBox.baseVal,
    }
  }
  const { paths, box } = mark
  const scale = size / Math.max(box.width, box.height)
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.translate(-box.x - box.width / 2, -box.y - box.height / 2)
  for (const path of paths) c.fill(path)
  c.restore()
}

function text(c: Context, label: string, x: number, y: number, size: number, weight: number, spacing: number, maxWidth?: number) {
  c.font = weight + ' ' + size + 'px "Onest Variable", sans-serif'
  c.letterSpacing = spacing + 'px'
  c.fillText(label, x, y, maxWidth ?? WIDTH)
}

function code(c: Context, value: string, x: number, y: number, size: number) {
  c.font = 'bold ' + size + 'px Menlo, Consolas, monospace'
  c.letterSpacing = '1px'
  c.fillText(value, x, y)
}

function header(c: Context) {
  c.fillStyle = PAPER
  c.fillRect(0, 0, WIDTH, HEIGHT)
  const contact = c.createRadialGradient(506, 94, 21, 506, 94, 112)
  contact.addColorStop(0, '#190c0260')
  contact.addColorStop(1, '#190c0200')
  c.fillStyle = contact
  c.fillRect(364, 0, 275, 230)
}

function languageSwitch(c: Context, lang: Lang) {
  c.save()
  c.textAlign = 'center'
  for (const { id, left, top, width, height } of LANGUAGE_BUTTONS) {
    const x = left + width / 2, y = top + height / 2
    c.fillStyle = id === lang ? INK : '#686860'
    text(c, id.toUpperCase(), x, y + 18, 52, 690, -2)
  }
  c.fillStyle = '#87877f'
  text(c, '/', LANGUAGE_BUTTONS[1].left, SLOT_Y + 17, 47, 460, 0)
  c.restore()
}

// Silver underprint keeps the small dark marks distinct on the deeper facets.
function smileInk(c: Context) {
  c.fillStyle = c.strokeStyle = '#09090b'
  c.shadowColor = '#faf9f1be'
  c.shadowOffsetY = 0
  c.shadowBlur = 7
}

function sticker(c: Context) {
  c.save()
  c.translate(830, 796)
  c.rotate(.25)
  c.beginPath()
  const points = 26
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? 107 : 135
    const angle = i * Math.PI / points
    c.lineTo(radius * Math.cos(angle), radius * Math.sin(angle))
  }
  c.closePath()
  c.shadowOffsetY = 5
  c.shadowColor = '#18171266'
  c.shadowBlur = 8
  // Transparent areas of the print expose silver foil. Paint the shadow
  // first, then punch just the outline and print the smile on top.
  c.fillStyle = '#a9a9ac'
  c.fill()
  c.shadowColor = 'transparent'
  c.globalCompositeOperation = 'destination-out'
  c.fill()
  c.globalCompositeOperation = 'source-over'
  smileInk(c)
  for (const x of [-26, 26]) {
    c.beginPath()
    c.ellipse(x, -29, 10, 24, 0, 0, Math.PI * 2)
    c.fill()
  }
  c.lineWidth = 10
  c.lineCap = 'round'
  c.beginPath()
  c.arc(0, -6, 67, .29, Math.PI - .29)
  c.stroke()
  c.restore()
}

export function drawTelegramQR(c: Pick<Context, 'fillRect'>) {
  if (!telegramUrl) return
  // Keep the four-module quiet zone and snap every square to whole texture pixels.
  const { data, size } = encode(telegramUrl, { ecc: 'M', border: 4 })
  const { left, top, height } = TELEGRAM_BOX
  const step = Math.floor(height / size)
  const offset = Math.floor((height - size * step) / 2)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y][x]) c.fillRect(left + offset + x * step, top + offset + y * step, step, step)
    }
  }
}

function footer(c: Context) {
  c.fillStyle = INK
  if (telegramUrl) {
    drawTelegramQR(c)
    code(c, '@' + new URL(telegramUrl).pathname.slice(1), 309, 1319, 44)
  }
  c.save()
  c.translate(671, 1255)
  c.rotate(-.14)
  c.lineWidth = 7
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = INK
  c.stroke(new Path2D('M3 43 Q20 18 69 17 C129 17 75 86 42 106 Q53 70 95 13 C138 -39 134 25 63 71 Q102 43 158 24 Q113 74 110 110 C144 73 222 -6 212 33 L176 97 Q227 43 245 49 Q217 109 267 65 M28 126 Q89 110 241 110'))
  c.restore()
}

function front(c: Context, lang: Lang, photo: HTMLImageElement) {
  header(c)
  c.fillStyle = INK
  c.textAlign = 'right'
  code(c, 'RAZRAZ.PRO', WIDTH - 58, 111, 30)
  c.textAlign = 'left'
  // Expose the same holographic layer as the sticker only inside the SVG.
  c.save()
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = INK
  drawMark(c, 110, 101, 104)
  c.restore()
  c.save()
  c.beginPath()
  c.roundRect(57, 186, 886, 693, 19)
  c.clip()
  c.fillStyle = '#c6c5c0'
  c.fillRect(57, 186, 886, 693)
  if (photo.naturalWidth) c.drawImage(photo, 57, 186, 886, 886)
  c.restore()
  sticker(c)
  c.fillStyle = INK
  text(c, STR[lang].siteName, 51, 1027, 116, 680, -6.8, 893)
  text(c, site.tagline, 57, 1106, 52, 450, -1.9, 882)
  c.fillRect(60, 1162, 880, 2)
  footer(c)
}

function back(c: Context, lang: Lang) {
  header(c)
  languageSwitch(c, lang)
  const ru = lang === 'ru'
  const right = WIDTH - BACK_INSET
  c.fillStyle = INK
  code(c, ru ? 'КОНТАКТЫ' : 'CONTACT', BACK_INSET, CONTACT_TOP - 34, 34)
  for (const { label, top, height } of badgeLinks(lang)) {
    text(c, label, BACK_INSET - 5, top + height / 2 + 26, 76, 570, -3.8)
    c.save()
    c.translate(right - 26, top + height / 2)
    c.strokeStyle = INK
    c.lineWidth = 7
    c.stroke(new Path2D('M-22 22 L22 -22 M-18 -22 L22 -22 L22 18'))
    c.restore()
  }
  c.clearRect(0, 1304, WIDTH, HEIGHT - 1304)
  c.save()
  c.fillStyle = '#fff'
  c.shadowColor = '#0c0c1699'
  c.shadowBlur = 9
  c.shadowOffsetY = 2
  text(c, STR[lang].siteName, BACK_INSET - 3, 1399, 57, 690, -2.6)
  drawMark(c, right - 44, 1378, 88)
  c.restore()
}

export async function prepareBadge(face: HTMLCanvasElement, reverse: HTMLCanvasElement) {
  const photo = new Image()
  photo.src = import.meta.env.BASE_URL + 'avatar.webp'
  await Promise.allSettled([
    photo.decode(),
    document.fonts.load('680 116px "Onest Variable"', STR.ru.siteName + STR.en.siteName),
    document.fonts.load('450 52px "Onest Variable"', site.tagline),
  ])
  return (lang: Lang) => {
    front(face.getContext('2d')!, lang, photo)
    back(reverse.getContext('2d')!, lang)
    // Don't expose the foil through a completely empty canvas during loading.
    face.dataset.printed = reverse.dataset.printed = ''
  }
}
