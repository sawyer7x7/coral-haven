import { allFinds, type Log } from './shallows.ts'
import { grown, pearlLimit, yieldRate } from './garden.ts'
import { growingTime, ageAfter } from './genetics.ts'
import { canopy } from './meadow.ts'
import { damp, clamp } from './math.ts'
import type { Tank } from './tank.ts'

// Time away belongs to a particular saved aquarium. Raw imports, previewing
// a backup and undo never call this routine with the backup's old stamp.
export function resumeLife(t: Tank, now: number, live = false) {
  const l = t.keeper.life
  if (!l || !Number.isSafeInteger(now) || now < 0) return false
  const then = l.last
  // A backward clock freezes offline credit until the saved time catches up.
  // Live simulation still works. Do not award the same hours twice.
  if (now <= then) return false
  l.last = now
  if (!then || !l.away || now - then < (live ? 2000 : 1000)) return false
  return growWhileAway(t, (now - then) / 1000)
}

// Age every fish and egg in event order, without running the GPU, movement,
// feeding input, the particle pool, or a loop for each missed video frame.
export function growWhileAway(t: Tank, seconds: number) {
  const k = t.keeper,
    l = k.life,
    e = t.eco
  if (!l || !l.away || !Number.isFinite(seconds) || seconds <= 0) return false
  // Reserve headroom in the save format for an accidentally far-future
  // system clock. The guard is measured in years, never a daily reward cap.
  const dt = Math.min(seconds, 10 * 366 * 86400, 1e12 - e.elapsed - 1, (1e8 - e.day - 1) * 120)
  if (dt <= 0) return false
  const before = {
    fish: t.roster.length,
    shells: k.shells,
    xp: k.xp,
    pearls: k.garden.pearls,
    grown: k.counts.grown,
    finds: allFinds(l),
    gifts: k.memories.filter((m) => m.claimed).length,
    goals: k.claimed.length
  }
  const finish = e.elapsed + dt,
    start = e.elapsed
  const grazers = 0.36 + t.fish.filter((f) => f.kind === 2).length * 0.105
  const leaves = canopy(k.meadow)
  k.passTime(0)
  while (finish - e.elapsed > 0.000001) {
    const left = finish - e.elapsed
    // Most camera breaks cost only a few coarse ecology steps. For multi-day
    // gaps, integrate the quiet middle analytically once eggs and fry settle,
    // then resolve the last weather changes before the player returns.
    const next = l.single && e.elapsed - start > 7 * 86400 ? Infinity : k.nextBrood()
    const skip = left > 2400 && e.elapsed - start >= 2400 && !k.egg && !Number.isFinite(next)
    const step = Math.max(
      0.00001,
      Math.min(left, skip ? left - 1200 : 20, k.egg ? k.egg.due - e.elapsed : Infinity, next)
    )
    if (skip) {
      e.elapsed += step
      e.syncSky()
      if (e.prefs.clock === 'Cycle') {
        const hour = e.hour + (step * 24) / (e.prefs.minutesPerDay * 60)
        e.day += Math.floor(hour / 24)
        e.hour = hour % 24
      } else if (e.prefs.clock === 'Local') e.localTime()
      for (const c of e.colonies) {
        c.age += step
        c.growth = 1 - (1 - c.growth) * Math.exp((-step * e.health) / 1600)
      }
      e.updateLight(step)
    } else e.step(step, t.fish.length / 24, grazers, leaves)
    for (const f of t.roster) {
      const young = f.age < growingTime
      f.age = Math.min(1e12 - 1, ageAfter(f.age, step, l.single))
      if (young && f.age + 1e-7 >= growingTime) {
        f.age = Math.max(f.age, growingTime)
        k.grow(f)
      }
      // Background grazing is enough. Never deplete a stock of supplies.
      const food = f.kind === 2 ? e.algae * 1.8 : e.plankton
      f.energy = damp(f.energy, clamp(0.425 + food * 0.4 - 0.08 * e.waste, 0.28, 0.82), 0.0017, step)
    }
    // A small fraction of planted pearl growth continues even during a
    // very long absence. No need to return when a plot reaches three.
    for (const [i, p] of k.garden.plots.entries()) {
      if (!grown(e, i)) continue
      p.charge += (step * yieldRate(e, i) * k.pearlSpeed) / 4
      if (l.collect && p.charge >= 1) {
        const n = Math.floor(p.charge)
        p.charge -= n
        k.garden.pearls += n
        k.counts.pearls += n
        k.reward(0, n)
      } else p.charge = Math.min(pearlLimit, p.charge)
    }
    k.passTime(step)
  }
  e.flash = 0
  t.water.tide = e.tidalPull
  // The cold open remains quiet. A single durable journal entry replaces
  // a stack of notifications and is available after the next reload.
  const log: Log = {
    duration: Math.round(dt),
    shells: k.shells - before.shells,
    xp: k.xp - before.xp,
    pearls: k.garden.pearls - before.pearls,
    grown: k.counts.grown - before.grown,
    hatched: t.roster.slice(before.fish).map((f) => f.id),
    finds: allFinds(l).filter((i) => !before.finds.includes(i)),
    gifts: k.memories.filter((m) => m.claimed).length - before.gifts,
    goals: k.claimed.length - before.goals
  }
  if (dt >= 60 || log.hatched.length || log.finds.length || log.grown) {
    l.log = log
    k.returned = true
  }
  k.lastEvent = null
  k.version++
  return true
}
