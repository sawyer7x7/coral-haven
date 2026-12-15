import * as T from 'three'
import { H, W } from './water.ts'
import type { Tank } from './tank.ts'

export function optics(tank: Tank) {
  const water = new T.DataTexture(tank.water.pixels, W, H, T.RGBAFormat, T.UnsignedByteType)
  water.magFilter = water.minFilter = T.LinearFilter
  water.needsUpdate = true
  const shared = {
    uField: { value: 0 },
    uTime: { value: 0 },
    uDay: { value: 1 },
    uDusk: { value: 0 },
    uNight: { value: 0 },
    uMoon: { value: 1 },
    uWind: { value: 0 },
    uCloud: { value: 0 },
    uFlash: { value: 0 },
    uClarity: { value: 1 },
    uAlgae: { value: 0.29 },
    uSun: { value: 0 },
    uWater: { value: water },
    uZoom: { value: 1 },
    uHeight: { value: 800 }
  }
  let revision = -1
  function update(height: number, zoom: number) {
    const e = tank.eco
    if (tank.water.revision !== revision) {
      tank.water.encode()
      water.needsUpdate = true
      revision = tank.water.revision
    }
    shared.uField.value = Number(tank.keeper.natural)
    shared.uTime.value = tank.frameTime
    shared.uDay.value = e.daylight
    shared.uNight.value = e.night
    shared.uMoon.value = e.lunarLight
    shared.uDusk.value = e.sunset
    shared.uWind.value = e.wind
    shared.uCloud.value = e.cloud
    shared.uAlgae.value = e.algae
    shared.uFlash.value = e.flash
    shared.uClarity.value = e.clarity
    shared.uSun.value = Math.sin(((e.hour - 12) * Math.PI) / 12)
    shared.uZoom.value = zoom
    shared.uHeight.value = height
  }
  return { shared, update, water }
}

export type Uniforms = ReturnType<typeof optics>['shared']
export const lighting = /* glsl */ `
uniform sampler2D uWater;
uniform float uField,uTime,uDay,uNight,uMoon,uDusk,uWind,uCloud,uAlgae,uFlash,uClarity,uSun,uZoom,uHeight;
vec4 wave(vec2 p) {
  return texture2D(uWater, vec2(.5,.75)+p*vec2(.025,.03125))-.50196;
}
float focusLight(vec3 p) {
  vec2 uv=p.xz*vec2(1.,.75)+vec2(p.y*.53,-p.y*.76);
  vec4 sw=wave(uv);
  vec4 cap=wave(uv*.76-sw.rg*1.55+vec2(-1.7,1.1));
  float c=dot(vec2(sw.a,cap.a),vec2(1.8,1.6));
  return clamp(c*.64+smoothstep(.14,.5,c)*.78,-.46,1.35);
}
vec3 ambientLight(vec3 color) {
  vec3 brightness=mix(vec3(.19,.35,.6),vec3(1.),uDay);
  brightness+=vec3(.32,.07,-.072)*uDusk;
  brightness*=mix(vec3(1.),vec3(.46,.62,.73),uCloud);
  return color*(brightness+uFlash*vec3(.49,.51,.54));
}
vec3 waterFog(vec3 col, vec3 wp) {
  float d=max(0.,distance(wp,cameraPosition)-9.);
  float w=clamp(1.-exp(-(.038+.115*(1.-uClarity))*d),0.,.86);
  vec3 haze=mix(vec3(.024,.22,.84),vec3(.06,.67,1.),clamp(wp.y*.098+.47,0.,1.));
  return mix(col,ambientLight(haze),w);
}
`
