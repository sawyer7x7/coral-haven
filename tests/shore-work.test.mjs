import { test } from 'node:test'
import a from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { starters, allFinds } from '../src/shallows.ts'
import { catalog } from '../src/catalog.ts'
import { frameInfo, takePhoto, photograph, shotCount } from '../src/study.ts'
import { viewHeight } from '../src/math.ts'
import { buildProject } from '../src/estates.ts'
import { isSave } from '../src/saves.ts'
import { useToy } from '../src/toywater.ts'
import { suggest, openExhibit } from '../src/exhibits.ts'

for (const [i, name] of ['Miso', 'Pip', 'Maple'].entries()) {
  test('a hands-on first session for ' + name + ' can fund restoration, an exhibit and a second tank', () => {
    const t = new Tank([16 / 9, 21 / 9, 0.55][i])
    a.ok(t.establish(starters[i], 0, name))
    const k = t.keeper,
      l = k.life,
      p = l.places[0],
      founder = t.roster[0]
    const offer = catalog.find((item) => item.fish?.kind === founder.kind)
    const times = []
    const mark = (label) => times.push([label, Math.floor(k.time), k.shells, k.level])
    a.equal(k.shells, 0)
    a.equal(takePhoto(t, frameInfo(t, 0, 960), 0), null)
    a.ok(t.feed())
    a.ok(k.plant())
    t.advance(3)
    mark('coral')
    a.ok(k.shells < offer.price)
    a.equal(k.level, 1)
    a.equal(k.purchase(offer.id), null)
    for (const site of [0, 1, 2]) {
      a.ok(t.investigate(founder, site))
      for (let j = 0; j < 340 && t.guide; j++) t.advance(0.1)
      a.equal(p.friend[site], 0)
      a.ok(!t.guide)
    }
    mark('guide')
    // Fish first, then choose their partner from the shop. The default
    // second name never duplicates the name suggested in the opening.
    a.equal(k.purchase(offer.id), null, 'exploration alone cannot pay for a companion')
    while (k.shells < offer.price && k.time < 1800) t.advance(20)
    a.ok(k.time > 180, 'a fish takes a few minutes of savings')
    a.ok(k.purchase(offer.id)?.adopted)
    a.notEqual(t.roster[1].profile.name, founder.profile.name)
    if (i === 1) {
      a.ok(k.start(founder, t.roster[1]))
      mark('egg')
    } else mark('natural pair')
    a.ok(k.tend(0))
    for (let j = 1; j <= 7200; j++) {
      t.advance(1)
      if (j === 5 && k.egg) a.equal(k.cuddle(), false)
      if (j > 1 && t.roster.length === 3 && !times.some(([label]) => label === 'family')) mark('family')
      for (const site of allFinds(l))
        if (site < 4 && !photograph(p, site)) {
          const f = frameInfo(t, 0, 960)
          a.ok(takePhoto(t, f, site)?.earned)
          a.equal(takePhoto(t, f, site)?.earned, 0)
          mark('photo ' + site)
        }
      if (!l.project.length && buildProject(t, 0)) mark('pier')
      if (l.project.length && !p.exhibit && openExhibit(t, 0, suggest(t, 0))) mark('exhibit')
      if (j === 92) p.focus = 2
      if (j === 182) p.focus = 3
      if (j % 105 === 0) {
        t.feed()
        k.pat(founder)
      }
      if (k.canUpgrade && p.exhibit) {
        a.ok(k.openTank(1, true, 2))
        mark('second tank')
        break
      }
    }
    console.log(name, JSON.stringify(times))
    a.equal(t.roster.length, 3)
    a.ok(p.exhibit)
    a.ok(shotCount(l) >= 1)
    a.equal(k.tier, 1)
    a.ok(k.time >= 1800 && k.time < 8000)
    a.equal(t.roster[2].profile.nestStory.natural, i !== 1)
    a.ok(isSave(t.save()))
    const old = JSON.parse(t.serialize())
    const restore = new Tank()
    a.ok(restore.restore(old))
    a.deepEqual(restore.keeper.life, l)
  })
}
test('the lake keeps toys and stars in reach, even when a player taps the sky', () => {
  for (const [i, kind] of starters.entries()) {
    for (const aspect of [0.58, 1.78, 3.56]) {
      const t = new Tank(aspect)
      t.establish(kind, i + 1, 'Fin')
      const f = t.fish[0]
      a.ok(t.playWith(f))
      const round = t.play
      for (const [u, v] of [
        [0.98, 0],
        [0, 0.687],
        [0.5, 0]
      ]) {
        a.ok(round.toss(u, v))
        a.ok(round.star.v >= 0.33)
        for (let j = 0; j < 400 && round.star; j++) t.advance(0.1)
        a.ok(!round.star, 'star in reach at ' + aspect + ' for ' + kind)
        t.advance(0.6)
      }
      a.ok(round.finished)
      t.advance(4)
      a.ok(useToy(t, 0))
      const ball = t.toy
      a.ok(ball.grab(t, ball, 0))
      ball.move(t, { x: 15, y: 45, z: 1 }, 150)
      a.ok(ball.y / viewHeight(ball.z) < 0.254)
      ball.release(t, 390, true)
      for (let j = 0; j < 240; j++) {
        t.advance(0.25)
        a.ok(ball.y / viewHeight(ball.z) < 0.254)
      }
      a.ok(ball.serial >= 2)
      a.ok(isSave(t.save()))
    }
  }
})
test('photos preserve observations and reject invalid frames in an imported save', () => {
  const t = new Tank()
  t.establish(0, 1, 'June')
  t.advance(70)
  const p = t.keeper.localLife
  a.ok(takePhoto(t, frameInfo(t, 0, 960), 0))
  const old = JSON.parse(t.serialize())
  a.ok(isSave(old))
  for (const changed of [
    (album) => album.push(album[0]),
    (album) => (album[0].width = 98000),
    (album) => (album[0].site = 2),
    (album) => (album[0].age[1] = 9e8),
    (album) => (album[0].light[3] = Infinity),
    (album) => (album[0].home = 2),
    (album) => (album[0].focus = 18),
    (album) => (album[0].size = -1)
  ]) {
    const fresh = structuredClone(old)
    changed(fresh.keeper.life.places[0].album)
    a.equal(isSave(fresh), false)
  }
  a.equal(photograph(p, 1), undefined)
  a.equal(takePhoto(t, frameInfo(t, 0, 11111), 0), null)
  a.equal(shotCount(t.keeper.life), 1)
})
