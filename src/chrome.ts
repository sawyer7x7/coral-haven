import { art, logo, wordmark } from './art.ts'
import { motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import type { IconName } from './icons.ts'
import type { Weather } from './ecology.ts'

export function clockText(hour: number) {
  const time = Math.floor(hour * 60 + 0.000001) % 1440,
    hh = Math.floor(time / 60)
  return `${hh % 12 || 12}:${String(time % 60).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`
}
export const weatherIcon: Record<Weather, IconName> = {
  Clear: 'Sun',
  Cloudy: 'Cloudy',
  Rain: 'CloudRain',
  Storm: 'CloudLightning'
}

export function markup() {
  return `
    <div class="scrim"></div>
    <header class="topbar">
      <button type="button" class="brand" data-open="home" aria-label="Coral Haven, open reef menu" aria-keyshortcuts="O" data-tip="Reef menu  ·  O">
        ${logo}
        <span class="identity">
          <span id="place-heading"></span><span class="reef-name">${wordmark}</span>
          <span class="subtitle"><span id="day">Day 01</span>${art('heart')}<span id="health">Thriving</span></span>
        </span>
      </button>
      <button type="button" class="hud tank-hud" data-open="tanks" aria-label="Tanks and upgrades" aria-keyshortcuts="K" data-tip="Tanks and upgrades  ·  K">
        ${motif('bowl')}<span class="tank-label">Tanks</span><span class="tank-number">2/4</span>${icon('ChevronRight', 15)}<b class="ping" id="upgrade-dot" hidden>!</b>
      </button>
      <button type="button" id="first-steps" class="hud" data-first-task="nursery" hidden>
        ${motif('egg')}${motif('level')}<span>Hatch your first egg</span>${icon('ChevronRight', 14)}
      </button>
      <div class="instruments">
        <div class="hud purse">
          <button type="button" data-open="progress" aria-label="Keeper level and goals" aria-keyshortcuts="P" data-tip="Keeper goals  ·  P">${motif('level')}<span class="rank">Lv. 1</span><b class="exp" aria-hidden="true"><em></em></b><b class="ping" id="goals-ready" hidden></b></button>
          <i></i>
          <button type="button" data-open="shop" aria-label="Shell balance and shop" data-tip="Shop  ·  S">${motif('shell')}<span class="wallet">55</span></button>
        </div>
        <div class="hud readings">
          <button type="button" data-open="light" aria-label="Adjust time of day"><span id="sun">${art('sun')}</span><span class="now">10:30 AM</span></button>
          <i></i>
          <button type="button" data-open="ecosystem" aria-label="Water conditions">${icon('Thermometer', 19)}<span class="temp">26.1°C</span></button>
        </div>
        <button type="button" class="hud round" data-open="settings" aria-label="Settings" data-tip="Settings">${icon('Settings', 21)}<b class="ping save-alert" aria-hidden="true">!</b></button>
      </div>
    </header>
    <div id="announcer" class="reader" role="status" aria-live="polite" aria-atomic="true"></div>
    <aside id="panel" class="glass" role="dialog" aria-labelledby="panel-title" hidden></aside>
    <div id="toast" class="glass" role="status" aria-live="polite"></div>
    <div class="camera-bar glass" hidden>
      <button type="button" data-do="out" aria-label="Zoom out">${icon('Minus', 18)}</button>
      <button type="button" data-do="reset" aria-label="Reset view" data-tip="Reset view">1.0×</button>
      <button type="button" data-do="in" aria-label="Zoom in">${icon('Plus', 18)}</button>
    </div>
    <nav aria-label="Aquarium controls" class="dock hud">
      <button type="button" data-open="shop" aria-keyshortcuts="S">${motif('shop')}<span>Shop</span></button>
      <button type="button" data-open="myfish" aria-keyshortcuts="B">${motif('album')}<span>My fish</span></button>
      <button type="button" data-open="nursery" aria-keyshortcuts="N">${motif('egg')}<span>Nursery</span><b class="ping" id="nursery-dot" hidden></b></button>
      <button type="button" class="feed" data-do="feed" aria-label="Feed fish" aria-keyshortcuts="F">${art('feed')}<span>Feed</span></button>
      <button type="button" id="habitat-key" data-open="habitats" aria-keyshortcuts="E" hidden>${motif('sprig')}<span>Habitats</span></button>
      <button type="button" data-open="light">${art('light')}<span>Lighting</span></button>
      <button type="button" data-open="weather">${art('weather')}<span>Weather</span></button>
      <button type="button" data-open="ecosystem">${art('life')}<span>Ecosystem</span></button>
      <i></i>
      <button type="button" class="round" data-do="sound" aria-label="Enable sound" aria-keyshortcuts="M" data-tip="Enable sound  ·  M">${icon('VolumeX', 21)}</button>
      <button type="button" class="round" data-do="fullscreen" aria-label="Full screen" aria-keyshortcuts="Enter" data-tip="Full screen  ·  Enter">${icon('Maximize', 20)}</button>
    </nav>
    <div id="viewing" class="glass" hidden><span></span><button type="button" data-do="return-shop">${icon('ArrowLeft', 16)}Back to shop</button></div>
    <div id="playing" class="glass" tabindex="-1" role="group" aria-label="Star toss" hidden>
      <span class="play-for"></span><span class="play-score" role="status">${motif('level').repeat(3)}</span>
      <button type="button" data-do="stop-play">Done</button></div>
    <div id="play-hint" role="status" class="glass" hidden></div>
    <div id="aim" aria-hidden="true" hidden>${icon('Focus', 30)}</div>
    <div id="room" role="dialog" aria-label="Arrange reef" hidden></div>
    <div id="placing" class="glass" hidden><span></span><button type="button" data-do="cancel-place">Cancel</button></div>
    <div id="ghost" hidden></div>
    <div id="hover" class="glass" hidden></div>
  `
}
