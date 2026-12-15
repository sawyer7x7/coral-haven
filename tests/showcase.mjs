import a from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { sanctuary } from './sanctuary.mjs'
import { rehouse, completeSanctuary } from '../src/estates.ts'
import { exhibits, exhibitCount, openExhibit, suggest, qualifies } from '../src/exhibits.ts'
import { growWhileAway } from '../src/whileaway.ts'
import { freshGlows } from '../src/genetics.ts'

export function showcase() {
  const t = new Tank()
  a.ok(t.restore(sanctuary().at(-1)))
  const k = t.keeper,
    l = k.life,
    chapters = []
  for (let i = 0; i < 6; i++) {
    a.ok(k.openTank(i))
    if (i === 0) a.ok(rehouse(t, 2, 1, 0))
    if (i === 1) a.ok(k.purchase('fish9'))
    if (i === 3) {
      // Use a wish, without having to roll for rare luck.
      const f = k.purchase('fish0').adopted
      const b = k.purchase('fish0').adopted
      const desired = freshGlows(f.profile.genes, b.profile.genes)[0]
      a.ok(k.start(f, b, true, desired))
      growWhileAway(t, 2400)
      a.equal(t.roster.at(-1).profile.genes.glow[0], desired)
    }
    if (i === 5) {
      a.ok(rehouse(t, 2, 0, 5))
      a.ok(rehouse(t, 0, 0, 5))
      const partner = k.purchase('fish1').adopted
      a.ok(k.start(t.roster[2], partner))
      growWhileAway(t, 2400)
    }
    const pick = suggest(t, i),
      spec = exhibits[i]
    a.equal(pick.length, spec.need)
    a.ok(qualifies(t.roster, i, pick.slice().reverse()))
    a.equal(
      qualifies(
        t.roster,
        i,
        pick.map(() => pick[0])
      ),
      false
    )
    const price = k.shells,
      pearls = k.garden.pearls
    a.equal(openExhibit(t, i, pick.slice(1)), false)
    a.equal(k.shells, price)
    a.equal(k.garden.pearls, pearls)
    chapters.push(JSON.parse(t.serialize()))
    a.ok(openExhibit(t, i, pick))
    a.equal(k.shells, price - spec.shells)
    a.equal(k.garden.pearls, pearls - spec.pearls)
    // Changing the people credited does not spend or reward twice.
    const xp = k.xp
    a.ok(openExhibit(t, i, pick.slice().reverse()))
    a.equal(k.xp, xp)
    a.equal(k.shells, price - spec.shells)
    a.equal(k.garden.pearls, pearls - spec.pearls)
    a.equal(exhibitCount(l), i + 1)
    a.ok(isSave(t.save()))
  }
  a.ok(completeSanctuary(l))
  chapters.push(JSON.parse(t.serialize()))
  return chapters
}
