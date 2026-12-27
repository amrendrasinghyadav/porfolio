"use client"

/**
 * Nimbus UI · Liquid Navbar — "Waterline"
 * Original liquid glass shader and physics by Guglielmo Giannattasio,
 * https://guglielmogiannattasio.it. MIT licensed. Adapted for this portfolio.
 */
import * as React from "react"
import { GlassLayer } from "@/components/liquid-glass/glass-layer"
import { CASE_STUDY_GLASS_BACKDROP, CASE_STUDY_GLASS_SURFACE } from "@/components/liquid-glass/case-study-glass"

const PAD = 14 // canvas bleed around the pill, for shadows and ripples

/* ---------- styles ---------- */
const NIMBUS_CSS = `
.nimbus-nav{--n-tint:rgba(255,255,255,.14);--n-fg:#0B132B;--n-fg-soft:rgba(11,19,43,.6);--n-rim:rgba(255,255,255,.7);
  position:relative;display:inline-flex;align-items:center;gap:2px;padding:6px;border-radius:999px;isolation:isolate;
  font-family:ui-sans-serif,-apple-system,"SF Pro Text","Segoe UI",system-ui,sans-serif;-webkit-font-smoothing:antialiased;user-select:none;-webkit-tap-highlight-color:transparent}
.nimbus-nav[data-tone="dark"]{--n-tint:rgba(10,18,40,.26);--n-fg:#F1F7FF;--n-fg-soft:rgba(241,247,255,.66);--n-rim:rgba(255,255,255,.34)}
.nimbus-glass{position:absolute;inset:0;border-radius:inherit;z-index:-2;overflow:hidden;background:var(--n-tint);
  -webkit-backdrop-filter:blur(10px) saturate(1.2) brightness(1.08);backdrop-filter:blur(10px) saturate(1.2) brightness(1.08);
  box-shadow:inset 0 1px 1px var(--n-rim),inset 0 0 0 1px rgba(255,255,255,.2),0 12px 32px -14px rgba(0,40,90,.5),0 2px 6px rgba(0,40,90,.1)}
.nimbus-nav[data-refract="on"] .nimbus-glass{-webkit-backdrop-filter:url(#nimbus-refract) blur(2px) saturate(1.2) brightness(1.08);backdrop-filter:url(#nimbus-refract) blur(2px) saturate(1.2) brightness(1.08)}
.nimbus-water{position:absolute;left:${-PAD}px;top:${-PAD}px;z-index:-1;pointer-events:none;max-width:none}
.nimbus-selection-glass{position:absolute;top:0;left:0;z-index:-1;isolation:isolate;visibility:hidden;pointer-events:none;border:1px solid rgb(0 0 0 / 10%);border-radius:9999px;background:rgb(255 255 255 / 60%);box-shadow:0 1px 2px rgb(0 0 0 / 5%);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.nimbus-nav[data-gl="off"] .nimbus-water{display:none}
.nimbus-drop{display:none;position:absolute;top:6px;bottom:6px;left:0;border-radius:999px;z-index:-1;pointer-events:none;will-change:transform,width;
  background:radial-gradient(120% 140% at 30% 0%,rgba(255,255,255,.75),rgba(255,255,255,0) 55%),rgba(255,255,255,.38);
  box-shadow:inset 0 1px 1px rgba(255,255,255,.95),inset 0 -2px 6px rgba(0,162,255,.22),inset 0 0 0 1px rgba(255,255,255,.55),0 6px 16px -6px rgba(0,70,140,.45)}
.nimbus-nav[data-gl="off"] .nimbus-drop{display:block}
.nimbus-item{position:relative;z-index:1;display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 16px;border:0;border-radius:999px;background:none;color:var(--n-fg-soft);
  font-family:inherit;font-weight:500;font-size:14px;line-height:1;letter-spacing:-.01em;text-decoration:none;cursor:pointer;transition:color .25s}
.nimbus-item:hover,.nimbus-item[aria-current="page"]{color:var(--n-fg)}
.nimbus-item:focus-visible{outline:2px solid #00A2FF;outline-offset:2px}
.nv-ico{position:relative;display:inline-flex;flex:none}
.nv-ico svg{transition:transform .45s cubic-bezier(.3,1.6,.5,1)}
.nimbus-item[aria-current="page"] .nv-ico svg{transform:translateY(-1px) scale(1.08)}
.nv-door{fill:transparent}
.nv-ico[data-fx="pop"] svg{animation:nvPop .5s cubic-bezier(.3,1.6,.5,1) both}
@keyframes nvPop{0%{transform:scale(.72)}60%{transform:scale(1.2)}100%{transform:translateY(-1px) scale(1.08)}}
.nv-ico[data-fx="plane"] svg{animation:nvPlane 1.15s cubic-bezier(.55,0,.3,1) both}
@keyframes nvPlane{0%{transform:none}12%{transform:translate(-3px,2px) rotate(7deg)}42%{transform:translate(64px,-26px) rotate(-24deg) scale(.9);opacity:0}43%{transform:translate(-60px,16px) rotate(-12deg) scale(.9);opacity:0}58%{opacity:1}80%{transform:translate(3px,-1px) rotate(2deg)}100%{transform:translateY(-1px) scale(1.08)}}
.nv-ico[data-fx="plane"]::after{content:"";position:absolute;left:55%;top:48%;height:2px;width:46px;border-radius:2px;transform-origin:0 50%;
  background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.95));animation:nvTrail 1.15s ease-out both;pointer-events:none}
@keyframes nvTrail{0%,8%{opacity:0;transform:rotate(-22deg) scaleX(0)}30%{opacity:.9;transform:rotate(-22deg) scaleX(1)}55%,100%{opacity:0;transform:rotate(-22deg) translateX(30px) scaleX(.2)}}
.nv-ico[data-fx="drop"] svg{animation:nvDrop .95s cubic-bezier(.4,0,.3,1) both;transform-origin:50% 100%}
@keyframes nvDrop{0%{transform:translateY(-1px)}26%{transform:translateY(-13px) scale(.88,1.12)}46%{transform:translateY(3px) scale(1.3,.68)}62%{transform:translateY(-3px) scale(.92,1.08)}80%{transform:translateY(0) scale(1.04,.97)}100%{transform:translateY(-1px) scale(1.08)}}
.nv-ico[data-fx="drop"]::before,.nv-ico[data-fx="drop"]::after{content:"";position:absolute;bottom:0;left:50%;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:currentColor;opacity:0;pointer-events:none}
.nv-ico[data-fx="drop"]::before{animation:nvSplashL .95s ease-out both}
.nv-ico[data-fx="drop"]::after{animation:nvSplashR .95s ease-out both}
@keyframes nvSplashL{0%,44%{opacity:0;transform:none}50%{opacity:.9;transform:translate(-5px,-6px)}75%,100%{opacity:0;transform:translate(-11px,1px) scale(.4)}}
@keyframes nvSplashR{0%,44%{opacity:0;transform:none}50%{opacity:.9;transform:translate(5px,-7px)}75%,100%{opacity:0;transform:translate(12px,1px) scale(.4)}}
.nv-ico[data-fx="spin"] svg{animation:nvSpin 1s cubic-bezier(.2,.75,.25,1) both}
@keyframes nvSpin{0%{transform:perspective(80px) rotateY(0)}100%{transform:perspective(80px) rotateY(360deg) translateY(-1px) scale(1.08)}}
.nv-ico[data-fx="glow"] svg{animation:nvHop .8s cubic-bezier(.3,1.4,.5,1) both;transform-origin:50% 100%}
@keyframes nvHop{0%{transform:none}30%{transform:translateY(-5px) scale(1.04,.96)}55%{transform:translateY(0) scale(1.12,.88)}75%{transform:translateY(-2px) scale(.98,1.04)}100%{transform:translateY(-1px) scale(1.08)}}
.nv-ico[data-fx="glow"] .nv-door{animation:nvDoor 1.3s ease both}
@keyframes nvDoor{0%{fill:transparent}30%{fill:#FFF3A8}100%{fill:rgba(126,232,255,.6)}}
.nv-ico[data-fx="wave"] svg{animation:nvWave .9s ease-in-out both;transform-origin:50% 92%}
@keyframes nvWave{0%{transform:none}20%{transform:rotate(-15deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}80%{transform:rotate(4deg)}100%{transform:translateY(-1px) scale(1.08)}}
.nimbus-nav[data-compact="true"] .nimbus-item{padding:0 13px}
.nimbus-nav[data-compact="true"] .nimbus-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (max-width:520px){.nimbus-nav:not([data-compact="false"]) .nimbus-item{padding:0 13px}.nimbus-nav:not([data-compact="false"]) .nimbus-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}
@media (prefers-reduced-motion:reduce){.nv-ico svg,.nv-ico::before,.nv-ico::after,.nv-door{animation:none!important;transition:none}}
`

/* ---------- the water shader ---------- */
const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`
const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform vec4 uPill;
uniform vec4 uBlob[6];uniform float uSy[6];uniform vec4 uRip[6];uniform float uDark;uniform float uAmb;uniform float uSidebar;uniform float uIndicatorOnly;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sdCap(vec2 p,vec4 B,float sy){p-=B.xy;p.y/=sy;p.x=max(abs(p.x)-B.z,0.);return(length(p)-B.w)*min(1.,sy);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){float d=1e4;for(int i=0;i<6;i++){if(uBlob[i].w>.5){d=smin(d,sdCap(p,uBlob[i],uSy[i]),13.);}}return d;}
// A standalone indicator needs the same unclipped edges as one inside the rail.
float pillD(vec2 p){vec2 h=uPill.zw*.5;return mix(sdRB(p-uPill.xy-h,h,min(h.x,h.y)),-100.,uIndicatorOnly);}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return sqrt(1.-(1.-t)*(1.-t));}
float waves(vec2 p){float w=0.;
 for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}
 w+=uAmb*(sin(p.x*.05+uTime*1.2)*.45+sin(p.x*.13-uTime*.85+p.y*.2)*.25);return w;}
float H(vec2 p){float dp=pillD(p);return lens(dp,uPill.w*.36)*2.4+lens(dropD(p),11.)*7.5+waves(p)*smoothstep(0.,7.,-dp);}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
 float dp=pillD(p);float dd=dropD(p);
 float h0=H(p);vec3 n=normalize(vec3(h0-H(p+vec2(1.,0.)),h0-H(p+vec2(0.,1.)),1.));
 vec3 V=vec3(0.,0.,1.);
 float spec=pow(max(dot(reflect(-normalize(vec3(-.45,-.8,.85)),n),V),0.),70.);
 float spec2=pow(max(dot(reflect(-normalize(vec3(.6,.75,.7)),n),V),0.),22.)*.3;
 float fres=clamp((1.-n.z)*4.,0.,1.);
 vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+fres*.85+p.x*.0028+uTime*.035));
 float pm=smoothstep(1.,-1.,dp);float dm=smoothstep(1.,-1.,dd)*smoothstep(1.,-2.,dp);
 float sh=smoothstep(9.,-9.,dropD(p-vec2(0.,5.)))*(1.-dm)*pm*(.11+.07*uDark);
 vec3 c=vec3(.16,.16,.16)*sh;float a=sh;
 float pa=clamp(pm*(fres*.5+spec*.9+spec2),0.,1.);
 c=mix(vec3(1.),mix(irid,vec3(.70,.76,.92),uSidebar*dm),.12*fres)*pa+c*(1.-pa);a=pa+a*(1.-pa);
 float th=lens(dd,11.);
 float cs=caus((p+n.xy*th*18.)*.085,uTime*.9);
 vec3 tint=mix(vec3(.96,.95,.92),vec3(.82,.84,.85),uDark);
 float rim=dm*(1.-smoothstep(0.,8.,-dd));
 float cres=dm*smoothstep(.12,.55,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,3.,-dd);
 float body=.5+.5*clamp(-n.y*3.,-1.,1.);
 float da=dm*(.26+.14*body)*(1.-.35*uDark);vec3 dc=mix(tint,vec3(1.),body*.6);
 float la=rim*.22;vec3 lc=mix(vec3(.37,.39,.40),vec3(.50,.52,.53),uDark);lc=mix(lc,vec3(.39,.42,.47),uSidebar);dc=lc*la+dc*da*(1.-la);da=la+da*(1.-la);
 la=clamp(cres*.7+smoothstep(.6,1.,cs)*.28*th*dm,0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=clamp(dm*(spec*1.2+spec2*.5),0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=dm*smoothstep(-2.,0.,dd)*.4;vec3 edgeColor=mix(irid,vec3(.45,.56,.95),uSidebar);dc=mix(vec3(1.),edgeColor,.10)*la+dc*(1.-la);da=la+da*(1.-la);
 c=dc+c*(1.-da);a=da+a*(1.-da);
 gl_FragColor=vec4(c,a);
}`

type Body = { x: number; v: number }
type Sat = { x: number; y: number; vx: number; vy: number; r: number; k: number }
type Rip = { x: number; y: number; age: number; amp: number }

function makeState() {
  return {
    a: { x: 0, v: 0 } as Body,
    b: { x: 0, v: 0 } as Body,
    sy: { s: 1, v: 0 },
    lead: 0 as 0 | 1,
    lagFrom: 0,
    sats: [] as Sat[],
    rips: [] as Rip[],
    t: { x: 0, cy: 0, q: 0, r: 21 },
    q: 0,
    moving: false,
    split: false,
    ready: false,
    active: false,
    vertical: false,
    w: 0,
    h: 0,
    pillX: PAD,
    pillY: PAD,
    canvasLeft: -PAD,
    canvasTop: -PAD,
    visible: true,
    reduce: false,
    raf: 0,
    last: 0,
    time: 0,
    glc: null as null | { gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null>; program: WebGLProgram; buffer: WebGLBuffer | null; shaders: WebGLShader[] },
  }
}

function initGL(canvas: HTMLCanvasElement, sidebar: boolean) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false }) as WebGLRenderingContext | null
  if (!gl) return null
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }
  const vs = sh(gl.VERTEX_SHADER, VERT)
  const fs = sh(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) { if (vs) gl.deleteShader(vs); if (fs) gl.deleteShader(fs); return null }
  const p = gl.createProgram()!
  gl.attachShader(p, vs)
  gl.attachShader(p, fs)
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); gl.deleteShader(vs); gl.deleteShader(fs); return null }
  gl.useProgram(p)
  gl.uniform1f(gl.getUniformLocation(p, "uSidebar"), sidebar ? 1 : 0)
  gl.uniform1f(gl.getUniformLocation(p, "uIndicatorOnly"), 0)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(p, "a")
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const u: Record<string, WebGLUniformLocation | null> = {}
  for (const n of ["uRes", "uDpr", "uTime", "uPill", "uBlob", "uSy", "uRip", "uDark", "uAmb"]) u[n] = gl.getUniformLocation(p, n)
  return { gl, u, program: p, buffer: buf, shaders: [vs, fs] }
}

function supportsRefraction() {
  if (typeof window === "undefined" || typeof CSS === "undefined") return false
  const ua = navigator.userAgent
  return /Chrome\/|Chromium\/|Edg\//.test(ua) && !/Firefox\//.test(ua) && CSS.supports("backdrop-filter", "url(#a)")
}

type Props = { active: number; paused?: boolean; open?: boolean; variant?: "header" | "sidebar" | "action"; children?: React.ReactNode }

export default function LiquidNavGlass({ active, paused = false, open = false, variant = "header", children }: Props) {
  const navRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const dropRef = React.useRef<HTMLSpanElement>(null)
  const selectionRef = React.useRef<HTMLSpanElement>(null)
  const st = React.useRef(makeState())
  const pausedRef = React.useRef(paused)
  React.useLayoutEffect(() => { pausedRef.current = paused }, [paused])
  const darkRef = React.useRef(0)
  /* ---- drawing ---- */
  const draw = React.useCallback(() => {
    const s = st.current
    const T = s.t
    const sep = Math.abs(s.a.x - s.b.x)
    const thin = Math.min(sep / (2 * (s.vertical ? T.r : s.q + T.r) || 1), 1)
    const r = T.r * (1 - 0.3 * thin)
    const selection = selectionRef.current
    if (selection) {
      selection.style.visibility = s.active ? "visible" : "hidden"
      if (s.active) {
        const center = (s.a.x + s.b.x) / 2
        const width = `${(2 * (s.q + T.r)).toFixed(2)}px`
        const height = `${(2 * T.r).toFixed(2)}px`
        const x = s.vertical ? s.canvasLeft + T.cy - s.q - T.r : s.canvasLeft + center - s.q - T.r
        const y = s.vertical ? s.canvasTop + center - T.r : s.canvasTop + T.cy - T.r
        const transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) ${s.vertical ? 'scaleX' : 'scaleY'}(${s.sy.s.toFixed(4)})`
        if (selection.style.width !== width || selection.style.height !== height || selection.style.transform !== transform) {
          selection.style.width = width
          selection.style.height = height
          selection.style.transform = transform
          selection.dispatchEvent(new Event("glass-measure"))
        }
      }
    }
    if (s.glc) {
      const { gl: g, u } = s.glc
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight)
      g.uniform2f(u.uRes, s.w + PAD * 2, s.h + PAD * 2)
      g.uniform1f(u.uDpr, dpr)
      g.uniform1f(u.uTime, s.time)
      g.uniform4f(u.uPill, s.pillX, s.pillY, s.w, s.h)
      const blobs = new Float32Array(24)
      const sy = new Float32Array(6).fill(1)
      const head = s.lead === 0 ? s.a : s.b, tail = s.lead === 0 ? s.b : s.a
      if (s.active && !selection) {
        if (s.vertical) {
          blobs.set([T.cy, head.x, s.q * (1 - 0.25 * thin), T.r * (1 - 0.12 * thin), T.cy, tail.x, s.q * (1 - 0.8 * thin), T.r * (1 - 0.5 * thin)], 0)
        } else {
          blobs.set([head.x, T.cy, s.q * (1 - 0.25 * thin), T.r * (1 - 0.12 * thin), tail.x, T.cy, s.q * (1 - 0.8 * thin), T.r * (1 - 0.5 * thin)], 0)
        }
      }
      sy[0] = sy[1] = s.sy.s
      if (s.active && !selection) s.sats.slice(0, 4).forEach((d, i) => blobs.set(s.vertical ? [d.y, d.x, 0, d.r] : [d.x, d.y, 0, d.r], 8 + i * 4))
      g.uniform4fv(u.uBlob, blobs)
      g.uniform1fv(u.uSy, sy)
      const rips = new Float32Array(24)
      s.rips.slice(-6).forEach((p, i) => rips.set(s.vertical ? [p.y, p.x, p.age, p.amp] : [p.x, p.y, p.age, p.amp], i * 4))
      g.uniform4fv(u.uRip, rips)
      g.uniform1f(u.uDark, darkRef.current)
      g.uniform1f(u.uAmb, s.reduce ? 0 : 0.3)
      g.clearColor(0, 0, 0, 0)
      g.clear(g.COLOR_BUFFER_BIT)
      g.drawArrays(g.TRIANGLES, 0, 3)
    } else if (dropRef.current && !selection) {
      if (s.vertical) {
        dropRef.current.style.width = `${2 * (s.q + T.r)}px`
        dropRef.current.style.top = `${s.canvasTop + Math.min(s.a.x, s.b.x) - r}px`
        dropRef.current.style.height = `${sep + 2 * r}px`
        dropRef.current.style.transform = `translateX(${s.canvasLeft + T.cy - s.q - T.r}px) scaleX(${s.sy.s})`
      } else {
        const left = s.canvasLeft + Math.min(s.a.x, s.b.x) - s.q - r
        dropRef.current.style.width = `${sep + 2 * (s.q + r)}px`
        dropRef.current.style.top = `${s.canvasTop + T.cy - T.r}px`
        dropRef.current.style.height = `${2 * T.r}px`
        dropRef.current.style.transform = `translateX(${left}px) scaleY(${s.sy.s})`
      }
      dropRef.current.style.bottom = "auto"
    }
  }, [])

  /* ---- physics ---- */
  const step = React.useCallback((dt: number, now: number) => {
    const s = st.current
    const T = s.t
    s.time += dt
    const anchored = s.reduce
    s.q = anchored ? T.q : s.q + (T.q - s.q) * Math.min(1, dt * 12)
    const bodies = [s.a, s.b]
    let still = Math.abs(T.q - s.q) < 0.1
    if (anchored) {
      s.a.x = s.b.x = T.x; s.a.v = s.b.v = 0; s.sy.s = 1; s.sy.v = 0; s.sats = []
    } else {
      bodies.forEach((B, i) => {
        const lead = i === s.lead
        const k = lead ? 210 : 72
        const c = lead ? 25 : 13
        const f = !lead && now < s.lagFrom ? 0.08 : 1
        B.v += (k * (T.x - B.x) - c * B.v) * dt * f
        B.x += B.v * dt
        const extent = s.vertical ? T.r : s.q + T.r
        const axisSize = s.vertical ? s.h : s.w
        const lo = PAD + 6 + extent - 3, hi = PAD + axisSize - 6 - extent + 3
        if (B.x < lo || B.x > hi) {
          s.sy.v -= Math.min(Math.abs(B.v), 900) * 0.0016
          B.x = Math.max(lo, Math.min(hi, B.x))
          B.v *= -0.25
        }
        if (Math.abs(T.x - B.x) > 0.3 || Math.abs(B.v) > 3) still = false
      })
      const L = bodies[s.lead]
      const syT = 1 - 0.2 * Math.min(Math.abs(L.v) / 1500, 1)
      s.sy.v += (280 * (syT - s.sy.s) - 9 * s.sy.v) * dt
      s.sy.s += s.sy.v * dt
      if (Math.abs(s.sy.s - 1) > 0.002 || Math.abs(s.sy.v) > 0.02) still = false
      // break the neck: spawn droplets between head and tail
      const sep = Math.abs(s.a.x - s.b.x)
      const r = T.r * (1 - 0.3 * Math.min(sep / (2 * (s.vertical ? T.r : T.q + T.r) || 1), 1))
      if (!s.split && s.moving && sep - (s.vertical ? 0 : 2 * T.q) - 2 * r > -6) {
        s.split = true
        const lo = bodies[1 - s.lead], hi = bodies[s.lead]
        ;[0.3, 0.5, 0.72].forEach((t, j) => {
          s.sats.push({
            x: lo.x + (hi.x - lo.x) * t + (Math.random() - 0.5) * 6,
            y: T.cy + (Math.random() - 0.5) * 10,
            vx: (lo.v + hi.v) * 0.45,
            vy: (Math.random() - 0.5) * 60,
            r: 5 + Math.random() * 3 - j * 0.5,
            k: 70 + Math.random() * 90,
          })
        })
      }
      s.sats = s.sats.filter((d) => {
        d.vx += (d.k * (T.x - d.x) - 9 * d.vx) * dt
        d.vy += (90 * (T.cy - d.y) - 7 * d.vy) * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.x = Math.max(PAD + 8 + d.r, Math.min(PAD + (s.vertical ? s.h : s.w) - 8 - d.r, d.x))
        const across = s.vertical ? T.q + T.r : T.r
        d.y = Math.max(T.cy - across + d.r, Math.min(T.cy + across - d.r, d.y))
        if (Math.abs(T.x - d.x) < (s.vertical ? T.r * 0.5 : T.q + T.r * 0.5)) d.r -= dt * 26
        return d.r > 0.6
      })
      if (s.sats.length) still = false
    }
    if (s.moving && still) {
      s.moving = false
      if (s.split || !s.reduce) s.rips.push({ x: T.x, y: T.cy, age: 0, amp: s.split ? 1.2 : 0.7 })
    }
    s.rips.forEach((p) => (p.age += dt))
    s.rips = s.rips.filter((p) => p.age < 2.4)
  }, [])

  const loop = React.useCallback(() => {
    const s = st.current
    if (s.raf || !s.visible || pausedRef.current) return
    s.last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - s.last) / 1000, 1 / 30)
      s.last = now
      step(dt, now)
      draw()
      const busy = s.moving || s.rips.length || s.sats.length
      // ambient water keeps moving while visible; reduced-motion only animates on change
      if (s.visible && !pausedRef.current && busy) s.raf = requestAnimationFrame(tick)
      else s.raf = 0
    }
    s.raf = requestAnimationFrame(tick)
  }, [draw, step])

  /* Measure actual link rectangles: links have variable widths and the logo
     occupies the left side. Mobile dropdown links sit outside the glass. */
  const measure = React.useCallback(() => {
    const nav = navRef.current
    if (!nav) return
    const s = st.current
    const rect = nav.getBoundingClientRect()
    s.w = rect.width
    s.h = rect.height
    const vertical = variant === "sidebar" && window.matchMedia("(min-width: 981px)").matches
    if (s.vertical !== vertical) { s.vertical = vertical; s.ready = false; s.sats = []; s.rips = [] }
    const cv = canvasRef.current
    if (cv) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const W = s.w + PAD * 2, Hh = s.h + PAD * 2
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) {
        cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr)
      }
      cv.style.width = `${W}px`; cv.style.height = `${Hh}px`
    }
    if (!cv) return
    const canvasRect = cv.getBoundingClientRect()
    s.pillX = rect.left - canvasRect.left
    s.pillY = rect.top - canvasRect.top
    s.canvasLeft = canvasRect.left - rect.left - nav.clientLeft
    s.canvasTop = canvasRect.top - rect.top - nav.clientTop
    const el = active < 0 ? null : Array.from(
      nav.querySelectorAll<HTMLElement>(`[data-liquid-index="${active}"]`),
    ).find((item) => item.closest(".nimbus-nav") === nav)
    const box = el?.getBoundingClientRect()
    const visible = !!box && box.width > 0 && box.top >= rect.top - 1 && box.bottom <= rect.bottom + 1
    s.active = visible
    nav.dataset.indicator = visible ? "on" : "off"
    if (box && visible) {
      const T = s.t
      T.r = box.height / 2
      T.q = Math.max(0, box.width / 2 - T.r)
      T.cy = vertical ? box.left + box.width / 2 - canvasRect.left : box.top + box.height / 2 - canvasRect.top
      const nx = vertical ? box.top + box.height / 2 - canvasRect.top : box.left + box.width / 2 - canvasRect.left
      if (!s.ready) { s.a.x = s.b.x = nx; s.q = T.q; s.ready = true }
      else if (Math.abs(nx - T.x) > 0.5) {
        s.lead = Math.abs(nx - s.a.x) <= Math.abs(nx - s.b.x) ? 0 : 1
        s.lagFrom = performance.now() + 70; s.moving = true; s.split = false
      }
      if (Math.abs(s.q - T.q) > 0.1) s.moving = true
      T.x = nx
    } else { s.ready = false; s.sats = []; s.moving = false }
    draw(); loop()
  }, [active, draw, loop, variant])

  const measureRef = React.useRef(measure)
  React.useLayoutEffect(() => { measureRef.current = measure; measure() }, [measure, open])

  React.useEffect(() => {
    if (navRef.current) navRef.current.dataset.refract = supportsRefraction() ? "on" : "off"
    const s = st.current
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updateMotion = () => { s.reduce = media.matches; if (s.reduce) { step(0, performance.now()); draw() } }
    updateMotion(); media.addEventListener("change", updateMotion)
    const cv = canvasRef.current
    try { s.glc = cv ? initGL(cv, variant === "sidebar") : null } catch { s.glc = null }
    if (!s.glc && navRef.current) navRef.current.dataset.gl = "off"
    const lost = (e: Event) => { e.preventDefault(); s.glc = null; if (navRef.current) navRef.current.dataset.gl = "off" }
    cv?.addEventListener("webglcontextlost", lost)
    let intersecting = true
    const updateVisibility = () => { s.visible = intersecting && document.visibilityState === "visible"; if (s.visible) loop() }
    const io = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; updateVisibility() })
    if (navRef.current) io.observe(navRef.current)
    document.addEventListener("visibilitychange", updateVisibility)
    measureRef.current()
    return () => {
      media.removeEventListener("change", updateMotion); cv?.removeEventListener("webglcontextlost", lost)
      io.disconnect(); document.removeEventListener("visibilitychange", updateVisibility)
      cancelAnimationFrame(s.raf); s.raf = 0
      if (s.glc) {
        const { gl: context, program, buffer, shaders } = s.glc
        if (buffer) context.deleteBuffer(buffer)
        context.deleteProgram(program)
        shaders.forEach((shader) => context.deleteShader(shader))
        s.glc = null
      }
    }
  }, [draw, loop, step, variant])

  React.useEffect(() => {
    const handler = () => measureRef.current()
    const ro = new ResizeObserver(handler)
    const sectionNav = navRef.current?.querySelector(".case-study-nav")
    if (navRef.current) {
      ro.observe(navRef.current)
      navRef.current.querySelectorAll("[data-liquid-index]").forEach((el) => ro.observe(el))
    }
    window.addEventListener("resize", handler)
    sectionNav?.addEventListener("scroll", handler, { passive: true })
    document.fonts.addEventListener("loadingdone", handler)
    document.fonts.ready.then(handler)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", handler)
      sectionNav?.removeEventListener("scroll", handler)
      document.fonts.removeEventListener("loadingdone", handler)
    }
  }, [])
  React.useEffect(() => { if (!paused) { measure(); loop() } }, [paused, measure, loop])

  const local = (clientX: number, clientY: number) => {
    const r = canvasRef.current!.getBoundingClientRect()
    return st.current.vertical ? { x: clientY - r.top, y: clientX - r.left } : { x: clientX - r.left, y: clientY - r.top }
  }
  const ripple = (x: number, y: number, amp: number) => {
    const s = st.current
    if (s.reduce) return
    s.rips.push({ x, y, age: 0, amp }); loop()
  }

  return (
    <div ref={navRef} role={variant === "sidebar" ? "complementary" : undefined} className={variant === "sidebar" ? "project-detail__rail nimbus-nav" : variant === "action" ? "slide-next-glass nimbus-nav" : "nav-bar nimbus-nav"} data-open={open} data-tone="light" data-gl="on"
      data-refract="off" data-indicator="off"
      onPointerDown={(e) => { const p = local(e.clientX, e.clientY); ripple(p.x, p.y, 0.8) }}>
      <style dangerouslySetInnerHTML={{ __html: NIMBUS_CSS }} />
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id="nimbus-refract" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.02" numOctaves="2" seed="7" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="60" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <span className="nimbus-glass" aria-hidden="true" />
      <canvas className="nimbus-water" ref={canvasRef} aria-hidden="true" />
      {variant === "sidebar" ? (
        <span ref={selectionRef} className="nimbus-selection-glass" data-glass-host="" data-glass-skip="" aria-hidden="true">
          <GlassLayer surface={CASE_STUDY_GLASS_SURFACE} backdropColorFilters={CASE_STUDY_GLASS_BACKDROP} except=".case-study-nav" swell={false} pull={false} />
        </span>
      ) : <span className="nimbus-drop" ref={dropRef} aria-hidden="true" />}
      {children}
    </div>
  )
}
