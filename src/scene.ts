import { Understory } from './understory.ts'
import { kelp } from './kelp.ts'
import { Corals } from './coral.ts'
import { Particles } from './particles.ts'
import * as T from 'three'
import type { Tank } from './tank.ts'
import { School } from './fish.ts'
import { optics } from './optics.ts'
import { habitat } from './habitat.ts'
import { trinkets } from './trinkets.ts'
import { Tide } from './tide.ts'
import { backdrop } from './landscape.ts'
import { View } from './camera.ts'
import { Software } from './software.ts'

export function textures() {
  return [backdrop(0), trinkets().canvas()].map((image) => {
    const map = new T.CanvasTexture(image)
    map.magFilter = map.minFilter = T.NearestFilter
    map.generateMipmaps = false
    return map
  })
}

export class Aquarium {
  view: View
  scene = new T.Scene()
  gl?: T.WebGLRenderer
  software?: Software
  private readonly canvas: HTMLCanvasElement
  private readonly maps: T.Texture[]
  private spare?: HTMLCanvasElement
  private host: Window = window
  get frame() {
    return this.spare ?? this.canvas
  }
  tank: Tank
  optics: ReturnType<typeof optics>
  school: School
  particles: Particles
  private reef: T.Texture
  private tide = new Tide()
  coral: Corals
  understory: Understory
  resizeHabitat: (aspect: number) => void
  resizeKelp: (aspect: number) => void

  constructor(canvas: HTMLCanvasElement, tank: Tank, maps: T.Texture[]) {
    this.tank = tank
    this.reef = maps[0]
    this.view = new View(tank)
    this.canvas = canvas
    this.maps = maps
    let context: WebGL2RenderingContext | null = null
    try {
      context = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        powerPreference: 'low-power'
      })
      if (context) {
        const renderer = new T.WebGLRenderer({ canvas, context })
        renderer.setClearColor(0x022c54)
        this.gl = renderer
      }
    } catch {
      // Some drivers expose WebGL but fail to initialise a renderer.
    }
    if (this.gl) {
      // Three registers its own listeners first and recreates the GL resources
      // on restore. Keep the real canvas in the DOM so that can still happen.
      canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault()
        if (this.software) return
        this.fallback(true)
        this.repaint()
      })
      canvas.addEventListener('webglcontextrestored', () => {
        if (!this.spare || this.gl?.getContext().isContextLost()) return
        this.software = undefined
        this.repaint()
        this.spare.remove()
        this.spare.width = this.spare.height = 0
        this.spare = undefined
      })
    } else this.fallback(!!context)
    this.optics = optics(tank)
    this.resizeHabitat = habitat(this.scene, maps[0], this.optics.shared)
    this.resizeKelp = kelp(this.scene, this.optics.shared)
    this.school = new School(this.scene, this.optics.shared)
    this.particles = new Particles(this.scene, this.optics.shared, maps[1])
    this.understory = new Understory(this.scene)
    this.coral = new Corals(this.scene, this.optics.shared)
    this.resize()
  }
  private fallback(occupied: boolean) {
    // A WebGL surface cannot also provide a 2D context. A temporary layer
    // keeps pointer capture, layout and the entire simulation intact.
    if (occupied) {
      const layer = document.createElement('canvas')
      layer.className = 'backup-water'
      layer.setAttribute('aria-hidden', 'true')
      this.canvas.after(layer)
      this.spare = layer
    }
    this.software = new Software(this.frame, this.tank, this.scene, this.maps)
  }
  private repaint() {
    this.resize(this.host.closed ? window : this.host)
    this.render(0)
  }
  resize(host: Window = window) {
    this.host = host
    const w = Math.max(host.innerWidth, 1),
      h = Math.max(host.innerHeight, 1)
    const ratio = w / h
    const mode = this.tank.eco.prefs.quality
    if (this.gl && !this.software) {
      // Sample one fine texel per 2x2 screen pixels on 1080p and 1440p
      // displays. Keep a full 540 lines on smaller desktop windows.
      const physical = h * host.devicePixelRatio
      const fine = this.tank.keeper.life?.natural
        ? physical >= 1440
          ? 900
          : 720
        : physical >= 1440
          ? 720
          : 540
      const maxHeight = { Auto: fine, High: 1080, Eco: 288 }[mode]
      const scale = Math.min(host.devicePixelRatio, maxHeight / h, 2)
      this.gl.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), false)
    }
    if (this.software) {
      const maxHeight = {
        Auto: this.tank.keeper.life?.natural ? 540 : 450,
        High: this.tank.keeper.life?.natural ? 810 : 675,
        Eco: 270
      }[mode]
      const scale = Math.min(host.devicePixelRatio, maxHeight / h, 1800 / w)
      this.software.resize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)))
    }
    this.tank.resize(ratio)
    this.resizeHabitat(ratio)
    this.resizeKelp(ratio)
  }
  render(dt: number) {
    const image = this.tide.image(this.tank.keeper, this.tank.aspect, this.tank.eco.prefs.quality === 'Eco')
    if (image) {
      this.reef.image = image
      this.reef.needsUpdate = true
      this.software?.replaceReef(this.reef)
    }
    if (this.tank.change && !this.tank.change.pose(this.tank)) this.tank.change = null
    this.view.update(dt)
    if (this.gl && !this.software) this.optics.update(this.gl.domElement.height, this.view.zoom)
    for (const o of this.scene.children) if (o.userData.kelp) o.visible = !this.tank.keeper.natural
    this.school.update(this.tank)
    this.understory.update(this.tank)
    this.particles.update(this.tank)
    this.coral.update(this.tank)
    if (this.software) this.software.render(this.view.camera)
    else this.gl?.render(this.scene, this.view.camera)
  }
}
