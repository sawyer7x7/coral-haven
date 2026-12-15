import { screenPalette } from './glass.ts'
import * as T from 'three'
import { clamp, EYE_Z, mix, RATIO, smooth } from './math.ts'
import { lighting } from './optics.ts'
import type { Uniforms } from './optics.ts'

// Project the reef onto a continuous bathymetric mesh. These contours follow
// the major rock shelves. The middle channel descends to the sandy seabed.
// The upper edge meets the horizontal water surface rather than a skybox.
function bathymetry(u: number, v: number) {
  const waterDepth = v < 0.5 ? 7.35 / (0.5 - v) : 80
  const floorDepth = v > 0.5 ? 7.14 / (v - 0.5) : 80
  const back = Math.min(waterDepth, floorDepth, 44)
  const left = smooth(0.24, 0.125, u) * smooth(0.23 + 1.26 * u, 0.5 + 1.25 * u, v)
  const right = smooth(0.77, 0.965, u) * smooth(1.28 - 0.89 * u, 1.47 - 0.91 * u, v)
  const bank =
    smooth(0.43, 0.2, u) * smooth(0.62 + 0.2 * u, 0.97, v) +
    smooth(0.54, 0.78, u) * smooth(0.98 - 0.42 * u, 0.95, v)
  const ledge = clamp(left + right + bank)
  const d =
    10.9 +
    (1 - v) * 4.2 +
    Math.min(u, 1 - u) * 6.4 +
    0.27 * Math.sin(34 * u + 5 * v) * Math.cos(18 * v) +
    0.14 * Math.cos(62 * u + 27 * v)
  return mix(back, Math.min(back, d), ledge)
}
function reefGeometry() {
  const cols = 69,
    rows = 48
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const p = g.getAttribute('position'),
    uv = g.getAttribute('uv')
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const a = j * (cols + 1) + i,
        u = i / cols,
        v = j / rows
      const d = bathymetry(u, v)
      p.setXYZ(a, ((u - 0.5) * 10 * RATIO * d) / EYE_Z, ((0.5 - v) * 10 * d) / EYE_Z, EYE_Z - d)
      uv.setXY(a, u, 1 - v)
    }
  g.computeVertexNormals()
  return g
}

const vertex = /*glsl*/ `
${lighting}
varying vec2 vUV;
varying vec4 vLighting,vReflection,vLens;
void main() {
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  vUV=uv;
  vec2 q=vec2(uv.x,1.-uv.y);
  float surface=uField>.5?1.-smoothstep(.0,.067,abs(.238-q.y)):smoothstep(.8,.941,uv.y);
  float sunX=.333+uSun*.052;
  float sunMask=exp(-3.42*length((q-vec2(sunX,-.115))*vec2(1.35,1.)));
  // Vertex-lit wave crests. The grid spacing at the surface is similar to
  // the solver's cell size, so interpolation also smooths fine capillary chop.
  vec4 waveA=wave(p.xz);
  p.y+=waveA.b*.168*surface;
  vec4 waveB=wave(p.xz*.73+waveA.xy*1.72+vec2(-1.4,.8));
  float inclination=dot(waveA.rg+waveB.rg,vec2(.68,.89));
  float spec=smoothstep(.095,.34,inclination+.08*waveA.a+.18*sunMask);
  vec3 reflection=mix(vec3(.01,.14,.31),vec3(.3,.89,.98),.42+.47*waveB.z);
  reflection+=vec3(.58,.66,.7)*spec*(1.-uCloud*.63);
  float refl=surface*(.12+uCloud*.54);
  vReflection=vec4(reflection*refl+surface*(waveA.b+waveB.g)*vec3(.24,.38,.43),1.-refl);
  // Project a moving fan of rays from the surface.
  float a=(q.x-sunX)/(q.y+.235);
  vec4 ray=wave(vec2(a*8.2, -4.5));
  float lobe=sin(56.*a+1.6*sin(a*15.+uTime*.15)+uTime*.28)*.42
           +.33*sin(92.*a+uTime*.17)+.25*cos(136.*a-uTime*.2);
  float shaft=(lobe*.23+ray.z*2.4+.22);
  float patches=sin(p.x*.84+uTime*.39+1.8*sin(p.z*.7+uTime*.2))*.5+.5;
  vLighting=vec4(surface,sunMask,shaft,spec);
  vLens=vec4(focusLight(p)*.47+.48*waveB.a,patches,pow(max(0.,1.-2.9*abs(a-.18)),2.),smoothstep(.47,.71,q.y));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`

const fragment = /*glsl*/ `
${screenPalette}
${lighting}
uniform sampler2D reef;
varying vec2 vUV;
varying vec4 vLighting,vReflection,vLens;
void main(){
  vec2 q=vec2(vUV.x,1.-vUV.y);
  vec3 tex=texture2D(reef,vUV).rgb;
  if(uField>.5){
    float f=smoothstep(.235,.37,q.y);
    float caustic=clamp(vLens.x*.112*f+vLighting.x*(vReflection.b-.04),-.069,.126);
    vec3 water=mix(tex,tex*vec3(.78,.91,.96),f*(1.-uClarity));
    gl_FragColor=vec4(pocket(water*(1.+caustic)),1.);
    return;
  }
  vec3 c=tex;
  float water=smoothstep(.13,.38,c.b-c.r)*smoothstep(.08,.3,c.g-c.r);
  float substrate=vLens.w;
  float clarity=(1.-uClarity);
  float vSurface=vLighting.x, sunMask=vLighting.y, shaft=vLighting.z, spec=vLighting.w;
  float direct=(1.-uCloud*.94)*uDay;
  float blue=clamp(1.-water*.18,0.,1.);
  float glow=sunMask*(.76+water*.52)*(1.-substrate*.76);
  vec3 raylight=vec3(.62,.9,1.)*shaft*glow*.57;
  // A few broad shafts of light, broken into crisp bands in texel space.
  vec2 uv=floor(q*vec2(480.,270.))/vec2(480.,270.);
  float sx=uv.x+uv.y*.23+sin(uTime*.21)*.012-uSun*.03;
  float ribbons=.61*step(abs(sx-.38),.038)+.33*step(abs(sx-.45),.014)+.21*step(abs(sx-.292),.017)+.30*step(abs(sx-.72),.034);
  c+=ribbons*vec3(.19,.27,.19)*direct*(1.-smoothstep(.03,.61,uv.y));
  c+=raylight*(.1+.57*direct);
  c+=sunMask*direct*vec3(.054,.055,.036);
  c=c*vReflection.a+vReflection.rgb;
  c+=direct*sunMask*sunMask*vSurface*vec3(.61,.51,.36);
  float focus=(.17+.37*substrate)*(1.-water*.92)+.17*substrate;
  c+=direct*focus*vLens.x*vec3(.91,1.,.98)*(.22+c*.78);
  c*=1.-substrate*(.006+.05*vLens.y);
  c=mix(c,c*vec3(.79,.95,1.06),water*.31);
  c*=1.-.042*water*(1.-vSurface)*(1.-sunMask);
  // A film of algae spreads first on the lower, green-grey rock shelves.
  float ledge=(1.-water)*smoothstep(.34,.78,q.y)*smoothstep(.18,.44,abs(q.x-.5));
  float fleck=smoothstep(-.08,.24,tex.g-tex.r+.51*(uAlgae-.29));
  float algae=ledge*fleck*smoothstep(.15,.67,uAlgae);
  c=mix(c,c*vec3(.59,1.26,.57)+vec3(.025,.052,.006),algae*.85);
  // Storms scatter the light and suppress sharp caustic highlights.
  float gray=dot(c,vec3(.22,.62,.16));
  c=mix(c,vec3(gray)*vec3(.43,.91,1.08),uCloud*(.18+.4*water));
  c=mix(c,vec3(.11,.44,.52),clamp(clarity*1.27,0.,.65)*(.38+.62*water));
  c*=1.-.22*smoothstep(.85,.99,tex.r)*substrate*(1.-direct);
  vec3 day=ambientLight(c);
  if (uNight>.001) {
    vec3 night=c*vec3(.102,.253,.473)+vec3(.01,.012,.046);
    float strength=.42+.58*uMoon;
    float moonbeam=vLens.z*glow;
    night+=strength*glow*vec3(.072,.17,.24)+vec3(.024,.045,.049)*water;
    night+=strength*(.55+shaft)*moonbeam*vec3(.12,.32,.41);
    night+=strength*vSurface*(spec+.64*tex.r)*vec3(.22,.34,.39);
    night+=strength*raylight*vec3(.11,.46,.71);
    night+=ribbons*vec3(.092,.137,.179)*uMoon*uMoon*(1.-smoothstep(.03,.70,uv.y));
    night*=1.-uCloud*.45;
    // Fluorescence is strongest in the uppermost living tissue.
    night+=max(vec3(0.),tex-.52)*vec3(.32,.27,.33)*substrate*(1.-water);
    night+=uFlash*vec3(.29,.47,.63)*(.25+.75*tex);
    // Three reserved lamp shades keep windows, lanterns and the moon
    // warm. Use the same exact texels in the software rasterizer.
    ivec3 rgb=ivec3(floor(tex*255.+.5));
    if(rgb.r==255 && ((rgb.g==222 && rgb.b==128) ||
       (rgb.g==239 && rgb.b==176) || (rgb.g==172 && rgb.b==95))) {
      night=mix(night,tex,0.74);
    }
    c=mix(day,night,uNight);
  } else { c=day; }
  if (uDusk>.001) {
    // At a low sun altitude the sky turns apricot. The transmitted shafts
    // cross the violet water, fading towards the unlit channel.
    float twilight=uDusk*(1.-.72*uCloud);
    vec3 violet=mix(vec3(.096,.117,.42),vec3(.68,.42,.74),smoothstep(.1,.9,tex.g));
    float horizon=clamp(vSurface*.51+.76*glow+.38*sunMask,0.,1.);
    vec3 sky=mix(violet,vec3(1.,.61,.35),horizon);
    sky+=vec3(1.,.87,.45)*(.51*tex.r+spec*.3*vSurface+.29*shaft*glow);
    c=mix(c,sky,twilight*max(vSurface,water*(1.-.7*substrate)));
    c+=vec3(.26,.058,.09)*twilight*(.18+.84*sunMask);
  }
  c+=vec3(.09,.12,.16)*uFlash*(1.-q.y);
  vec2 center=(q-.5)*2.;
  float vig=1.-.04*dot(center,center)*(.54+.46*blue);
  c*=vig;
  c=mix(c,c*vec3(.97,.961,1.02),water*.65);
  c*=vec3(1.,1.,1.02);
  // A 16-bit style dither, stable in raster space.
  vec2 pat=mod(floor(gl_FragCoord.xy),2.);
  float noise=fract(.5*pat.x+.75*pat.y)-.375;
  c=floor(clamp(c,0.,1.)*vec3(44.,64.,48.)+.5+noise*.87)/vec3(44.,64.,48.);
  gl_FragColor=vec4(pocket(c),1.);
}
`
export function habitat(scene: T.Scene, reef: T.Texture, uniforms: Uniforms) {
  const mat = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: { ...uniforms, reef: { value: reef } },
    side: T.DoubleSide
  })
  const mesh = new T.Mesh(reefGeometry(), mat)
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  scene.add(mesh)
  return (aspect: number) => {
    // Preserve the channel and the surface on ultrawide and portrait screens.
    mesh.scale.set((aspect / RATIO) * 1.03, 1.022, 1)
  }
}
