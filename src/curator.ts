import { btn, cost, nameOf, portrait, pushed } from './cards.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import { homeName, works } from './estates.ts'
import { exhibits, exhibitStatus, showcaseTag, suggest, candidates, exhibitCount } from './exhibits.ts'
import { naturalFish } from './naturalist.ts'
import { Bank, specimen } from './waterside.ts'
import { download } from './files.ts'
import type { Tank } from './tank.ts'

export type Studio = {
  home: number
  picks: number[]
  changing: boolean
  page: number
}

export function studio(t: Tank, id: number, changing = false): Studio {
  const active = t.keeper.life?.places[id]?.exhibit
  return { home: id, picks: changing ? [] : (active?.founders.slice() ?? []), changing, page: 0 }
}

export function exhibitPanel(t: Tank, v: Studio) {
  const k = t.keeper,
    l = k.life!,
    h = v.home
  const p = l.places[h],
    spec = exhibits[h]
  const selected = v.picks
  const home = homeName(h)
  const safe = !!p?.exhibit && !v.changing
  const choices = exhibits
    .map((e, i) => {
      const done = l.places[i]?.exhibit
      return btn(
        'curate',
        `<canvas data-model="${i}" width="224" height="126"></canvas><span>${e.name}</span>${done ? motif('tick') : !l.project.includes(i) ? motif('lock') : ''}`,
        i,
        'model-tab',
        false,
        pushed(i === h) + ' aria-label="' + e.name + ' · ' + homeName(i) + '"'
      )
    })
    .join('')
  const price = p?.exhibit ? '' : cost(spec.shells) + ' + ' + spec.pearls + motif('pearl')
  const deals = exhibitCount(l)
  const active = !!p?.exhibit
  const title = active ? 'Exhibit open' : 'Preview'
  const next = !p
    ? btn('tank-next', 'See tank', h, 'game-btn')
    : k.journey!.current !== h
      ? btn('visit-exhibit', 'Visit tank', h, 'game-btn mint')
      : !l.project.includes(h)
        ? btn('hab-zone', 'Restore ' + works[h][0], 0, 'game-btn mint')
        : ''
  const need = next ? '' : exhibitStatus(t, h, selected)
  const hint = !!suggest(t, h).length
  const pitch = !p
    ? 'Unlock ' + home + ' first.'
    : k.journey!.current !== h
      ? 'Visit ' + home + ' to work on this exhibit.'
      : !l.project.includes(h)
        ? 'Restore the ' + works[h][0].toLowerCase() + ' first.'
        : spec.tip
  const card = `<div class="studio-card">
    <div class="studio-proof"><canvas width="448" height="252" data-model="${h}" data-stars="${selected.join(',')}"></canvas><span>${title}</span></div>
    <h3>${spec.name}</h3>
    <p>${home} · ${spec.reward}</p>
    ${
      !safe && !next
        ? `<div class="btn-row">${btn('dedicate', (active ? 'Update exhibit' : 'Open · ') + price, h, 'game-btn gold', !!need)}
      ${active ? btn('curate', 'Cancel', h, 'game-btn') : ''}</div><p role="status">${need || 'Ready to open. Your fish stay with you.'}</p>`
        : ''
    }
    <div class="studio-order">
      <strong>${spec.match}</strong>
      <p>${safe ? 'A permanent dedication. Moving these fish or hiding the scenery keeps your bonus.' : pitch}</p>
    </div>
    ${next && !safe ? '<div class="btn-row">' + price + next + '</div>' : ''}
  </div>`
  let right = ''
  if (safe) {
    const show = p.exhibit!.shown
    right = `<div class="studio-options"><h3>Featured fish</h3>
      ${selected
        .map((i) => {
          const f = t.roster[i]
          return btn(
            'hab-fish',
            portrait(f) +
              '<span><b>' +
              nameOf(f) +
              '</b><small>' +
              showcaseTag(f, h) +
              ' · ' +
              homeName(l.addresses[i]) +
              '</small></span>' +
              icon('ChevronRight', 15),
            i,
            'credited'
          )
        })
        .join('')}
      <div class="btn-row">${btn('print-exhibit', icon('Camera', 15) + ' Save print', h, 'game-btn gold')}
       ${btn('exhibit-shown', show ? 'Hide scenery' : 'Show scenery', h, 'game-btn', false, pushed(show))}</div>
      <div class="btn-row">${next || btn('hab-visit', 'See in tank', h, 'game-btn mint') + btn('recast', 'Change fish', h, 'game-btn')}</div></div>`
  } else if (next) {
    right = `<div class="studio-options"><h3>Aquarium exhibits</h3><p>Each tank has a different display to build. You choose the residents to feature. A finished exhibit keeps earning its bonus wherever those fish go.</p><p>${spec.tip}</p>
    ${btn('hab-zone', 'Tank room', 1, 'game-btn')}</div>`
  } else {
    const list = candidates(t, h),
      page = Math.max(0, Math.min(Math.ceil(list.length / 9) - 1, v.page))
    right = `<div class="studio-options">
      <div class="hab-title"><h3>Choose residents · ${selected.length}/${spec.need}</h3>
        ${btn('exhibit-suggest', selected.length ? 'Clear' : 'Suggest', h, 'game-btn', !hint && !selected.length)}</div>
      <div class="choose-grid">
        ${list
          .slice(page * 9, page * 9 + 9)
          .map((i) => {
            const f = t.roster[i]
            return btn(
              'feature-fish',
              portrait(f) + '<b>' + nameOf(f) + '</b><small>' + showcaseTag(f, h) + '</small>',
              i,
              'choose-resident',
              !selected.includes(i) && selected.length >= spec.need,
              pushed(selected.includes(i))
            )
          })
          .join('')}
      </div>
      ${list.length > 9 ? `<div class="btn-row">${btn('curator-page', 'Previous', page - 1, 'game-btn', !page)}${page + 1}/${Math.ceil(list.length / 9)}${btn('curator-page', 'More', page + 1, 'game-btn', (page + 1) * 9 >= list.length)}</div>` : ''}
      <p>${hint ? 'This tank has a match. Select the fish you want or use Suggest.' : 'There’s no match here yet. Bring in other residents or raise a new family.'}</p>
      <div class="btn-row">${btn('hab-zone', 'Tank room', 1, 'game-btn')}${btn('jump', 'Nursery', 'nursery', 'game-btn')}${btn('jump', 'Shop', 'shop', 'game-btn')}</div>
    </div>`
  }
  return `<div class="studio">
    <div class="record-head">${btn('hab-zone', icon('ArrowLeft', 16) + ' Habitat', 0, 'game-btn')}
     <h3>${deals === exhibits.length ? 'Grand aquarium' : 'Exhibits'}</h3><b>${deals}/6 open</b></div>
    <div class="model-tabs">${choices}</div><div class="studio-grid">${card}${right}</div></div>`
}

function stars(c: CanvasRenderingContext2D, t: Tank, ids: number[]) {
  const w = c.canvas.width
  const parts =
    ids.length === 3
      ? [
          [0.254, 0.502, 0.232],
          [0.502, 0.407, 0.195],
          [0.746, 0.52, 0.238]
        ]
      : ids.length === 2
        ? [
            [0.309, 0.496, 0.248],
            [0.682, 0.473, 0.242]
          ]
        : [[0.483, 0.47, 0.252]]
  c.imageSmoothingEnabled = false
  ids.forEach((id, i) => {
    const fish = t.roster[id]
    if (!fish || !parts[i]) return
    const [x, y, size] = parts[i],
      b = Math.round(w * size),
      h = Math.round((b * 78) / 96)
    const frame = naturalFish(fish.kind, fish.profile.genes).normal.canvas()
    c.save()
    c.translate(Math.round(x * w), Math.round((y * w * 9) / 16))
    if (x < 0.5) c.scale(-1, 1)
    c.drawImage(frame, -Math.floor(b / 2), -Math.floor(h / 2), b, h)
    c.restore()
  })
}
export function paintStudio(root: HTMLElement, t: Tank) {
  for (const canvas of root.querySelectorAll<HTMLCanvasElement>('canvas[data-model]')) {
    if (canvas.dataset.ready) continue
    const c = canvas.getContext('2d')!,
      i = Number(canvas.dataset.model)
    const plate = specimen(i, true, true)
    const ids = canvas.dataset.stars
    if (ids !== undefined) {
      c.drawImage(plate, 0, 0, canvas.width, canvas.height)
      if (ids) stars(c, t, ids.split(',').map(Number))
    } else c.drawImage(plate, 85, 68, 278, 156, 0, 0, canvas.width, canvas.height)
    canvas.dataset.ready = 'true'
  }
}

// A local keepsake with the real inherited coats. No photos, account
// information, user-written notes or other tank data leave the computer.
export async function savePrint(t: Tank, h: number) {
  const k = t.keeper,
    l = k.life!,
    p = l.places[h],
    e = p?.exhibit
  if (!e) return false
  const out = document.createElement('canvas')
  out.width = 1920
  out.height = 1320
  const c = out.getContext('2d', { alpha: false })!
  const water = new Bank(16 / 9, h, true, false, true)
  const img = water.draw(k.time, p, k)
  c.imageSmoothingEnabled = false
  c.fillStyle = '#152735'
  c.fillRect(0, 0, out.width, out.height)
  c.fillStyle = '#cfb383'
  c.fillRect(14, 14, 1892, 1292)
  c.fillStyle = '#203e42'
  c.fillRect(18, 18, 1884, 1284)
  c.fillStyle = '#eddfbc'
  c.fillRect(26, 26, 1868, 1268)
  c.drawImage(img, 48, 48, 1824, 1026)
  c.save()
  c.translate(48, 48)
  c.scale(0.95, 0.95)
  stars(c, t, e.founders)
  c.restore()
  c.fillStyle = '#163538'
  c.font = '400 86px Jersey,monospace'
  c.fillText(exhibits[h].name, 65, 1168, 880)
  c.font = '400 53px Jersey,monospace'
  c.fillStyle = '#546444'
  c.fillText(e.founders.map((i) => t.roster[i].profile.name).join('   ·   '), 67, 1241, 1130)
  c.fillStyle = '#204747'
  c.textAlign = 'right'
  c.font = '400 64px Jersey,monospace'
  c.fillText(homeName(h), 1852, 1165)
  c.font = '400 40px Jersey,monospace'
  c.fillStyle = '#945e37'
  c.fillText('CORAL HAVEN     /     EXHIBIT   0' + (h + 1), 1850, 1239)
  const file = await new Promise<Blob | null>((done) => out.toBlob(done, 'image/png'))
  if (!file) return false
  download(file, 'Coral-Haven-' + exhibits[h].name.replaceAll(' ', '-') + '.png')
  return true
}
