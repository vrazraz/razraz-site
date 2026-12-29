import { describe, expect, it } from 'vitest'
import jsQR from 'jsqr'
import { badgeLinks, drawTelegramQR, HEIGHT, LANGUAGE_BUTTONS, TELEGRAM_BOX, WIDTH } from '../src/badge/print'
import { getPetProjects } from '../src/content'
import { parseHash, routeHash, routeHref } from '../src/hooks'

describe('Badge and portfolio navigation', () => {
  it('keeps the language targets separate and above the first menu link', () => {
    expect(LANGUAGE_BUTTONS.map(button => button.id)).toEqual(['en', 'ru'])
    let edge = WIDTH / 2
    for (const { id, left, top, width, height } of LANGUAGE_BUTTONS) {
      expect(left).toBeGreaterThanOrEqual(edge)
      expect(top + height).toBeLessThanOrEqual(badgeLinks(id)[0].top)
      edge = left + width
      expect(edge).toBeLessThanOrEqual(WIDTH)
    }
  })
  it('prints a scannable QR for the same Telegram profile as the back of the badge', () => {
    const { left, top, height: size } = TELEGRAM_BOX
    const pixels = new Uint8ClampedArray(size * size * 4).fill(255)
    drawTelegramQR({
      fillRect(x, y, width, height) {
        for (let row = y - top; row < y - top + height; row++) {
          const start = row * size + x - left
          for (let i = start; i < start + width; i++) pixels.fill(0, i * 4, i * 4 + 3)
        }
      },
    })
    const decoded = jsQR(pixels, size, size)?.data
    expect(decoded).toBe('https://t.me/nafanyah')
    expect(badgeLinks('ru').find(link => link.label === 'Telegram')?.href).toBe(decoded)
  })
  it.each(['ru', 'en'] as const)('uses non-overlapping native link targets in %s', lang => {
    const links = badgeLinks(lang)
    expect(links.map(row => row.href)).toEqual([
      '#/badge/projects', '#/badge/pet-projects', '#/badge/blog', '#/badge/resume',
      'https://getmentor.dev/mentor/vitaliy-matycin-1647',
      'https://t.me/nafanyah', 'mailto:v.maticyn@gmail.com',
    ])
    expect(links[0].label).toBe(lang === 'ru' ? 'Портфолио' : 'Portfolio')
    expect(links[1].label).toBe(lang === 'ru' ? 'Пет проекты' : 'Side projects')
    expect(links[4].label).toBe(lang === 'ru' ? 'Менторство' : 'Mentorship')
    let end = 0
    for (const row of links) {
      expect(row.top).toBeGreaterThanOrEqual(end)
      expect(row.label.length).toBeGreaterThan(0)
      end = row.top + row.height
      expect(end).toBeLessThan(HEIGHT)
    }
  })
  it('returns to the badge on the home route and keeps the regular page separate', () => {
    expect(parseHash('')).toMatchObject({ page: false, section: 'about' })
    expect(routeHash(false, 'about')).toBe('#/about')
    expect(routeHash(true, 'about')).toBe('#/page')
    expect(parseHash('#/about').page).toBe(false)
    expect(parseHash('#/page').page).toBe(true)
    expect(parseHash(routeHash(false, 'skills'))).toMatchObject({ page: true, section: 'skills' })
  })
  it.each(['projects', 'pet-projects', 'blog', 'resume'])('keeps %s in the selected mode', section => {
    const badge = routeHash(false, section)
    const page = routeHash(true, section)
    expect(badge).toBe(`#/badge/${section}`)
    expect(page).toBe(`#/page/${section}`)
    expect(parseHash(badge)).toEqual({ page: false, section, postId: null, projectSlug: null })
    expect(parseHash(page)).toMatchObject({ page: true, section })
    expect(parseHash(`#/${section}`)).toEqual(parseHash(page))
  })
  it.each([true, false])('preserves the view when opening details (page = %s)', page => {
    const slug = 'case/example 1'
    const url = routeHash(page, 'projects', slug)
    expect(url).toBe(`#/${page ? 'page' : 'badge'}/projects/case%2Fexample%201`)
    expect(parseHash(url)).toEqual({ page, section: 'projects', projectSlug: slug, postId: null })
    const post = parseHash(routeHash(page, 'blog', '827'))
    expect(post).toEqual({ page, section: 'blog', projectSlug: null, postId: '827' })
    expect(parseHash(routeHash(post.page, post.section))).toMatchObject({ page, section: 'blog', postId: null })
    const pet = parseHash(routeHash(page, 'pet-projects', 'skreen2go'))
    expect(pet).toEqual({ page, section: 'pet-projects', projectSlug: 'skreen2go', postId: null })
    expect(parseHash(routeHash(pet.page, pet.section))).toEqual({
      page, section: 'pet-projects', projectSlug: null, postId: null,
    })
  })
  it.each(['ru', 'en'] as const)('keeps the side projects in order with their public links in %s', lang => {
    const projects = getPetProjects(lang)
    expect(projects.map(({ id, title, github, post }) => [id, title, github, post?.id])).toEqual([
      ['forma', 'Forma', undefined, undefined],
      ['skreen2go', 'Skreen2Go', 'https://github.com/vrazraz/skreen2go', '997'],
      ['spicy', 'Spicy', 'https://github.com/vrazraz/Spicy', undefined],
      ['drive2die', 'drive2die', undefined, '1005'],
    ])
  })
  it.each([false, true])('opens Spicy and its old links with the correct return mode (page=%s)', page => {
    const destination = page ? './spicy/?from=page' : './spicy/'
    expect(routeHref(page, 'pet-projects', 'spicy')).toBe(destination)
    expect(routeHref(page, 'pet-projects', 'spaci')).toBe(destination)
    expect(routeHref(page, 'pet-projects', 'forma')).toBe(routeHash(page, 'pet-projects', 'forma'))
    expect(routeHref(page, 'projects', 'spicy')).toBe(routeHash(page, 'projects', 'spicy'))
  })
  it('retains existing case URLs', () => {
    expect(parseHash('#/projects/03-submarine')).toMatchObject({ page: false, projectSlug: '03-submarine' })
  })
  it('ignores malformed detail slugs without leaving the badge', () => {
    expect(parseHash('#/badge/projects/%xx')).toEqual(parseHash('#/badge/projects'))
  })
})
