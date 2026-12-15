// Grow a line all the way from the first fish to Moon Palace. No money,
// age or level injections. The keeper manages the tank, but never chooses
// parents, uses a charm or starts a scripted repeating nest.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { vessels, tankGoals } from '../src/journey.ts'
import { projectNeeds, buildProject, residents, occupancy, completeSanctuary } from '../src/estates.ts'
import { growWhileAway } from '../src/whileaway.ts'
import { affinities } from '../src/courtship.ts'
import { catalog } from '../src/catalog.ts'
import { related } from '../src/genetics.ts'
import { isSave } from '../src/saves.ts'
import { allFinds } from '../src/shallows.ts'

test('a family can settle every home in six generations without ever starting a nest', () => {
  let t = new Tank()
  assert(t.establish(14, 0, 'Juniper'))
  const partner = catalog.find((p) => p.fish?.kind === 14)
  const seated = []
  function check() {
    const l = t.keeper.life
    l.places.forEach((home, i) => {
      const used = occupancy(l, i) + Number(l.berth === i)
      assert(used >= 1 && used < vessels[i].capacity, 'space for a keeper at ' + vessels[i].name)
      assert(home.court.on)
    })
    assert(!l.nest)
  }
  function returnAfter(seconds) {
    assert(growWhileAway(t, seconds))
    check()
  }
  function reopen() {
    const s = JSON.parse(t.serialize())
    assert(isSave(s))
    const replacement = new Tank()
    assert(replacement.restore(s))
    t = replacement
    check()
  }
  for (let i = 0; i < vessels.length; i++) {
    const k = t.keeper
    const h = k.localLife
    assert.equal(k.journey.current, i)
    assert.equal(occupancy(k.life, i), 1)
    const founder = t.fish[0]
    assert.equal(founder.profile.generation, i + 1)
    seated.push(Math.floor(k.time / 60))
    assert(t.feed())
    if (i < 3) assert(k.plant())
    t.advance(2)
    for (let site = 0; site < 3; site++) {
      assert(t.investigate(founder, site))
      t.advance(26)
      assert.equal(h.friend[site], founder.id)
    }
    let friend = false
    const entered = k.time
    const childHere = () =>
      residents(k.life, i)
        .map((id) => t.roster[id])
        .find((f) => f.profile.parents?.includes(founder.id))
    for (let n = 0; n <= 96 * 4; n++) {
      if (!friend && k.shells >= partner.price) {
        friend = k.purchase(partner.id)?.adopted
        assert(friend)
        assert.equal(k.life.addresses[friend.id], i)
      }
      if (friend && projectNeeds(t, i)?.ready) assert(buildProject(t, i))
      if (k.life.project.includes(i)) {
        for (const id of [0, 2, 1]) while (k.buyGear(id, k.journey.gear[id])) {}
      }
      if (childHere() && (i < 5 ? k.canUpgrade : k.life.project.includes(i))) break
      returnAfter(n < 12 ? 300 : 900)
    }
    const heir = childHere()
    assert(friend)
    assert(heir, 'first natural hatch at ' + vessels[i].name)
    assert.deepEqual(heir.profile.nestStory, { natural: true, sky: 'Rain', home: i })
    assert.equal(heir.profile.generation, i + 2)
    assert(k.life.project.includes(i))
    if (i < 5) {
      assert(k.canUpgrade, JSON.stringify(tankGoals(k, t.roster.length, i + 1)))
      assert(k.time - entered >= 1800, 'each new shore requires time')
      assert(k.openTank(i + 1, true, heir.id))
    }
    reopen()
  }
  // Return with every pond having had time to finish its nature journal.
  returnAfter(7 * 86400)
  reopen()
  const l = t.keeper.life
  assert.equal(allFinds(l).length, 24)
  assert(completeSanctuary(l))
  assert(t.roster.some((f) => f.profile.generation === 7))
  const hatches = t.roster.filter((f) => f.profile.parents)
  assert(hatches.length >= 24)
  for (const f of hatches) {
    const [a, b] = f.profile.parents.map((i) => t.roster[i])
    assert(!related(a, b, t.roster))
    assert.equal(f.profile.nestStory.sky, affinities[f.kind].weather)
    assert(f.profile.nestStory.natural)
  }
  console.log(
    'Minutes to each home with care between offline visits',
    seated,
    'Natural hatches',
    hatches.length
  )
})
