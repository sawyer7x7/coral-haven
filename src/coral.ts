import { screenPalette } from './glass.ts'
import { stalks } from './coralshape.ts'
import type { Ring } from './coralshape.ts'
import { coralColors } from './garden.ts'
import { initialGrowth } from './ecology.ts'
import * as T from 'three'
import { clamp, fromScreen, TAU } from './math.ts'
import type { Tank } from './tank.ts'
import { lighting } from './optics.ts'
import type { Uniforms } from './optics.ts'

import { beds } from './beds.ts'
export { beds }

const { sin, cos } = Math
function colony(id: number) {
  const p: number[] = [],
    n: number[] = [],
    info: number[] = [],
    idx: number[] = [],
    base: number[] = []
  const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  // Share each ring of vertices between adjacent segments. The previous
  // ring centre and the growth interval tell the shader how to open a bud.
  function stem(rings: Ring[], seed: number, sides = 5) {
    const end = rings.length - 1
    for (let j = 0; j <= end; j++) {
      const [center, radius, hi, tip] = rings[j]
      const [a, r0, lo] = rings[Math.max(j - 1, 0)]
      const [b, r1] = rings[Math.min(j + 1, end)]
      const axis = b.clone().sub(a).normalize()
      const side = axis
          .clone()
          .cross(vec(0.11, 0, 1))
          .normalize(),
        up = axis.clone().cross(side)
      const start = p.length / 3
      for (let k = 0; k < sides; k++) {
        const angle = (k * TAU) / sides
        const normal = side.clone().multiplyScalar(cos(angle)).addScaledVector(up, sin(angle))
        const v = center.clone().addScaledVector(normal, radius)
        const normalTip =
          radius === 0
            ? axis
            : normal.addScaledVector(axis, (r0 - r1) / Math.max(0.025, a.distanceTo(b))).normalize()
        p.push(v.x, v.y, v.z)
        n.push(normalTip.x, normalTip.y, normalTip.z)
        base.push(a.x, a.y, a.z)
        info.push(lo, Math.max(lo + 0.005, hi), seed, tip)
        if (j < end) {
          const x = start + k,
            y = start + ((k + 1) % sides)
          idx.push(x, y, x + sides)
          if (r1 !== 0) idx.push(y, y + sides, x + sides)
        }
      }
    }
  }
  stalks(id, stem)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('origin', new T.Float32BufferAttribute(base, 3))
  g.setAttribute('traits', new T.Float32BufferAttribute(info, 4))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}

const vert = /*glsl*/ `
${lighting}
attribute vec4 traits;
attribute vec3 origin;
uniform float growth,softness,outline;
varying vec3 vNormal,vWorld,vLocal;
varying vec4 vTraits;
void main(){
  float growing=smoothstep(traits.x,traits.y,growth);
  vec3 p=mix(origin,position,growing);
  float h=max(p.y,0.);
  vec4 s=wave((modelMatrix*vec4(p,1.)).xz);
  float motion=.026+softness*.123;
  float bend=sin(uTime*(1.25+.39*uWind)+.64*p.x+2.6*p.z+traits.z*softness*1.24-1.62*h);
  p.x+=h*h*motion*(bend+.6*s.r+uWind*.41);
  p.z+=h*h*motion*cos(uTime*1.4+traits.z*2.);
  vLocal=position;
  vWorld=(modelMatrix*vec4(p,1.)).xyz;
  vNormal=normal;
  vTraits=traits;
  vec4 clip=projectionMatrix*viewMatrix*vec4(vWorld,1.);
  // A slightly expanded back-face pass inks the outside of the living
  // branches. Set the stroke in screen units so the outline stays legible.
  vec2 stroke=(normalMatrix*normal).xy;
  stroke/=max(.28,length(stroke));
  stroke.x*=projectionMatrix[0][0]/projectionMatrix[1][1];
  clip.xy+=stroke*clip.w*outline*mix(.0059,.0026,uField)*min(uZoom,1.7)*growing;
  clip.z+=clip.w*outline*.00021;
  gl_Position=clip;
}
`
const frag = /*glsl*/ `
${screenPalette}
${lighting}
varying vec3 vNormal,vWorld,vLocal;
varying vec4 vTraits;
uniform vec3 rootColor,tipColor;
uniform float growth,outline;
void main(){
  if (vTraits.x>growth) discard;
  vec3 ink=mix(vec3(.113,.094,.32),vec3(.093,.162,.172),uField);
  vec3 N=normalize(vNormal+vec3(0.,0.,.001)),V=normalize(cameraPosition-vWorld);
  if(dot(N,V)<0.)N=-N;
  // Five paint bands, a top-left highlight and a violet shadow.
  float nl=dot(N,vec3(-.53,.76,.38));
  float t=smoothstep(-.12,.89,vLocal.y+vLocal.z*.15);
  float value=clamp(t*.45+vTraits.w*.32+vTraits.z*.12+nl*.31+.043*focusLight(vWorld),0.,1.);
  float steps=floor(value*5.99);
  vec3 c=steps<.5 ? mix(ink,rootColor,.32) : steps<1.5 ? mix(ink,rootColor,.68) :
     steps<2.5 ? rootColor : steps<3.5 ? mix(rootColor,tipColor,.45) :
     steps<4.5 ? mix(rootColor,tipColor,.78) : tipColor;
  if(value>.92)c=mix(tipColor,vec3(1.,1.,.89),.54);
  if(uField>.5){
    c=mix(c,vec3(dot(c,vec3(.33,.54,.13))),.31);
    c=mix(c,vec3(.23,.375,.365),.14);
  }
  if(outline>.5)c=ink;
  c*=mix(vec3(1.+uDusk*.18,1.-.05*uDusk,1.-.12*uDusk),vec3(.4,.4,.87),uNight);
  c*=1.-vec3(.42,.28,.17)*uCloud;
  c+=uFlash*.46;
  if(outline<.5 && steps>3.5)c+=uNight*vec3(.073,.205,.26);
  float rooted=smoothstep(-.09,.061,vLocal.y+vLocal.z*.09);
  gl_FragColor=vec4(pocket(c),rooted);
}
`

export class Corals {
  meshes: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = []
  constructor(scene: T.Scene, shared: Uniforms) {
    const rgb = (hex: number) => new T.Color(hex).convertLinearToSRGB()
    beds.forEach((bed, i) => {
      const uniforms = {
        ...shared,
        rootColor: { value: rgb(bed[5]) },
        tipColor: { value: rgb(bed[6]) },
        softness: { value: bed[4] === 'soft' ? 1 : 0 },
        growth: { value: 0 },
        outline: { value: 0 }
      }
      const mat = new T.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms,
        transparent: true,
        side: T.FrontSide
      })
      const mesh = new T.Mesh(colony(i), mat)
      mesh.renderOrder = 1
      const rim = new T.Mesh(
        mesh.geometry,
        new T.ShaderMaterial({
          vertexShader: vert,
          fragmentShader: frag,
          side: T.BackSide,
          transparent: true,
          uniforms: { ...uniforms, outline: { value: 1 } }
        })
      )
      rim.renderOrder = 2
      mesh.add(rim)
      mesh.userData.bed = i
      scene.add(mesh)
      this.meshes.push(mesh)
    })
  }
  update(tank: Tank) {
    this.meshes.forEach((m, i) => {
      const c = tank.eco.colonies[i]
      m.visible = !!c && (!tank.keeper.natural || i >= initialGrowth.length)
      if (!c) return
      const plot = tank.keeper.garden.plots[i - initialGrowth.length]
      if (plot && plot.shade !== m.userData.shade) {
        const [, base, tip] = coralColors[plot.shade]
        m.material.uniforms.rootColor.value.setHex(base).convertLinearToSRGB()
        m.material.uniforms.tipColor.value.setHex(tip).convertLinearToSRGB()
        m.userData.shade = plot.shade
      }
      const [u, v, z, size] = beds[i],
        p = fromScreen(u, v, z, tank.aspect)
      m.position.set(p.x, p.y, p.z)
      const scale = size * (0.41 + c.growth * 0.66) * (tank.keeper.natural ? 0.68 : 1)
      m.scale.set(scale * clamp(tank.aspect / 1.45, 0.48, 1.3), scale, scale)
      m.material.uniforms.growth.value = 0.17 + c.growth * 0.88
    })
  }
}
