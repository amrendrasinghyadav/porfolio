import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import fs from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

function environment({ webgl = true } = {}) {
  const canvases = []
  const observers = []
  const frames = new Map()
  const timers = new Map()
  const resources = new Set()
  let nextId = 1
  const gl = new Proxy({}, {
    get(_, key) {
      if (key === 'getExtension') return () => ({ COMPLETION_STATUS_KHR: 1 })
      if (key === 'isContextLost') return () => false
      if (key.startsWith('create') || key === 'fenceSync') return () => { const item = {}; resources.add(item); return item }
      if (key.startsWith('delete')) return (item) => resources.delete(item)
      if (key === 'getProgramParameter') return () => true
      return typeof key === 'string' && key === key.toUpperCase() ? 1 : () => {}
    },
  })
  const window = new EventTarget()
  const document = new EventTarget()
  document.documentElement = new EventTarget()
  document.body = new EventTarget()
  document.hidden = false
  document.getAnimations = () => []
  document.createElement = (tag) => {
    assert.equal(tag, 'canvas')
    const canvas = new EventTarget()
    canvas.width = canvas.height = 1
    canvas.getContext = (kind) => kind === 'webgl2' ? (webgl ? gl : null) : {}
    canvases.push(canvas)
    return canvas
  }
  window.matchMedia = () => Object.assign(new EventTarget(), { matches: false })
  window.setTimeout = (fn) => { const id = nextId++; timers.set(id, fn); return id }
  const clearTimeout = (id) => timers.delete(id)
  const requestAnimationFrame = (fn) => { const id = nextId++; frames.set(id, fn); return id }
  const cancelAnimationFrame = (id) => frames.delete(id)
  class MutationObserver {
    constructor() { this.connected = false; observers.push(this) }
    observe() { this.connected = true }
    disconnect() { this.connected = false }
  }
  const exports = {}
  const source = fs.readFileSync('components/liquid-glass/engine.ts', 'utf8')
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
  vm.runInNewContext(js, { exports, window, document, MutationObserver, AbortController, requestAnimationFrame, cancelAnimationFrame, clearTimeout, queueMicrotask, performance, navigator: {}, console })
  return { exports, window, document, canvases, observers, frames, timers, resources }
}

test('context loss releases engine resources before a replacement is created', () => {
  const env = environment()
  const first = env.exports.getGlassEngine()
  assert.ok(first)
  assert.equal(env.exports.getGlassEngine(), first)
  assert.ok(getEventListeners(env.window, 'pointermove').length > 0)
  assert.equal(env.observers.filter((observer) => observer.connected).length, 2)
  assert.ok(env.resources.size > 0)
  let losses = 0
  let clears = 0
  const view = { canvas: { width: 20, height: 10 }, ctx: { clearRect: () => clears++ }, lost: () => losses++ }
  first.add(view)
  first.wake()
  assert.equal(env.frames.size, 1)
  env.canvases[0].dispatchEvent(new Event('webglcontextlost'))
  assert.equal(getEventListeners(env.window, 'pointermove').length, 0)
  assert.equal(env.observers.filter((observer) => observer.connected).length, 0)
  assert.equal(env.frames.size, 0)
  assert.equal(env.timers.size, 0)
  assert.equal(env.resources.size, 0)
  assert.equal(losses, 1)
  assert.equal(clears, 1)
  first.remove(view)
  first.wake()
  assert.equal(env.frames.size, 0)
  assert.equal(env.timers.size, 0)
  const replacement = env.exports.getGlassEngine()
  assert.notEqual(replacement, first)
  assert.equal(env.exports.getGlassEngine(), replacement)
  env.canvases[0].dispatchEvent(new Event('webglcontextlost'))
  assert.equal(env.exports.getGlassEngine(), replacement)
  env.canvases.find((canvas) => getEventListeners(canvas, 'webglcontextlost').length)?.dispatchEvent(new Event('webglcontextlost'))
  assert.equal(env.resources.size, 0)
  assert.equal(getEventListeners(env.window, 'pointermove').length, 0)
})

test('missing WebGL uses the fallback without creating listeners', () => {
  const env = environment({ webgl: false })
  assert.equal(env.exports.getGlassEngine(), null)
  assert.equal(env.exports.getGlassEngine(), null)
  assert.equal(getEventListeners(env.window, 'pointermove').length, 0)
  assert.equal(env.observers.length, 0)
})
