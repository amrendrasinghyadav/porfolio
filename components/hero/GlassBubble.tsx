"use client"

import { useEffect, useRef } from "react"
import { clamp, createGlassRenderer } from "./glassRenderer"
import { paintHeroTexture } from "./heroTexture"
import { REVEAL_COMPLETE_EVENT } from "./headlineRevealState"
import styles from "./HeroSection.module.css"

const ENTRANCE_DURATION_MS = 380
const TRACK_SPRING = { stiffness: 0.22, damping: 0.66 }
const RETURN_SPRING = { stiffness: 0.011, damping: 0.82 }

type GlassBubbleProps = {
    sceneId: string
    size?: number
    bend?: number
    fringe?: number
    magnification?: number
    elasticity?: number
}

function connectGlassCursor(
    canvas: HTMLCanvasElement,
    scene: HTMLElement,
    tracking: HTMLElement,
    { size = 180, bend = 60, fringe = 30, magnification = 1.1, elasticity = 0.14 }:
        Omit<GlassBubbleProps, "sceneId">,
) {
    const image = scene.querySelector<HTMLImageElement>("[data-glass-background]")
    const texture = document.createElement("canvas")
    const hover = window.matchMedia("(any-hover: hover) and (any-pointer: fine)")
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const optics = {
        bend: clamp(bend, 0, 100) / 100,
        fringe: clamp(fringe, 0, 40) / 100,
        magnification: clamp(magnification, 1, 1.35),
    }
    const maxStretch = clamp(elasticity, 0, 0.14)
    const spring = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 }
    let pointer: { x: number; y: number } | null = null
    let renderer: ReturnType<typeof createGlassRenderer> = null
    let width = 0
    let height = 0
    let frame = 0
    let previousTime = 0
    let needsTexture = true
    let textureReady = false
    let fontsReady = false
    let disposed = false
    let positioned = false
    let visible = true
    let introduced = false
    let returning = false
    let entranceStarted: number | null = null

    function hide() {
        delete canvas.dataset.glassVisible
        delete tracking.dataset.glassActive
    }

    function leave() {
        if (pointer) returning = true
        pointer = null
        delete tracking.dataset.glassActive
        if (!hover.matches) {
            hide()
            cancelAnimationFrame(frame)
            frame = previousTime = 0
            return
        }
        schedule()
    }

    function settle() {
        spring.x = spring.tx
        spring.y = spring.ty
        spring.vx = 0
        spring.vy = 0
    }

    function setTarget(clientX: number, clientY: number) {
        const area = tracking.getBoundingClientRect()
        const hero = scene.getBoundingClientRect()
        const x = clientX - area.left
        const y = clientY - area.top
        // Convert headline-local pixels to the coordinates used by the scene texture.
        spring.tx = x + (area.left - hero.left)
        spring.ty = y + (area.top - hero.top)
    }

    function setIdleTarget(time: number, animate = true) {
        const bounds = tracking.querySelector("h1")?.getBoundingClientRect() ?? tracking.getBoundingClientRect()
        const hero = scene.getBoundingClientRect()
        const phase = time * Math.PI * 2 / 6000
        spring.tx = bounds.left + bounds.width / 2 - hero.left + (animate && !motion.matches ? 2 * Math.sin(phase) : 0)
        spring.ty = bounds.top + bounds.height / 2 - hero.top + (animate && !motion.matches ? 2 * Math.cos(phase) : 0)
    }

    function refreshTexture() {
        if (!renderer) return
        const bounds = scene.getBoundingClientRect()
        textureReady = false
        try {
            textureReady = paintHeroTexture(texture, scene, bounds, image, renderer.maxSize)
                && renderer.upload(texture)
            if (!textureReady) return
            renderer.setPalette(getComputedStyle(scene))
            canvas.width = texture.width
            canvas.height = texture.height
            width = bounds.width
            height = bounds.height
        } catch {
            textureReady = false
        } finally {
            if (!textureReady) hide()
        }
    }

    function draw(entranceScale = 1) {
        if (!renderer || !textureReady || !hover.matches) return
        const { x, y, vx, vy } = spring
        const speed = Math.hypot(vx, vy)
        const stretch = Math.min(maxStretch, speed * 0.012)
        const radius = Math.min(size, width * 0.36) * 1.2 / 2 * entranceScale
        const rendered = renderer.draw(width, height, {
            x,
            y,
            major: radius * (1 + stretch),
            minor: radius * (1 - stretch * 0.5),
            ax: speed > 0.01 ? vx / speed : 1,
            ay: speed > 0.01 ? vy / speed : 0,
        }, optics)

        if (!rendered) {
            hide()
        } else if (!canvas.dataset.glassVisible) {
            canvas.dataset.glassVisible = "true"
        }
        if (rendered && pointer) tracking.dataset.glassActive = "true"
    }

    function tick(time: number) {
        frame = 0
        if (needsTexture && renderer && fontsReady) {
            needsTexture = false
            refreshTexture()
            if (textureReady && pointer) syncPointer()
        }
        if (!textureReady || !hover.matches || !visible) return
        if (!introduced) {
            setIdleTarget(time, false)
            settle()
            positioned = true
            entranceStarted ??= time
            const progress = motion.matches ? 1 : Math.min(1, (time - entranceStarted) / ENTRANCE_DURATION_MS)
            const eased = 1 - (1 - progress) ** 3
            canvas.style.opacity = String(eased)
            draw(0.94 + 0.06 * eased)
            if (progress < 1) {
                schedule()
                return
            }
            introduced = true
            previousTime = 0
        }
        if (!pointer) setIdleTarget(time, !returning)
        if (!positioned) {
            settle()
            positioned = true
        }

        /* Frames, not milliseconds. Bencho raises damping to dt so
           the spring sheds the same amount of energy on a dropped frame. */
        const dt = previousTime ? clamp((time - previousTime) / 16.67, 0, 2.5) : 1
        const { stiffness, damping: frameDamping } = returning ? RETURN_SPRING : TRACK_SPRING
        const damping = frameDamping ** dt
        spring.vx = (spring.vx + (spring.tx - spring.x) * stiffness * dt) * damping
        spring.vy = (spring.vy + (spring.ty - spring.y) * stiffness * dt) * damping
        spring.x = clamp(spring.x + spring.vx * dt, 0, width)
        spring.y = clamp(spring.y + spring.vy * dt, 0, height)

        const moving = !motion.matches && (
            Math.hypot(spring.tx - spring.x, spring.ty - spring.y) > 0.06
            || Math.hypot(spring.vx, spring.vy) > 0.06
        )
        if (!moving) settle()
        if (returning && !moving) returning = false
        draw()
        // Park the animation once the bubble is stationary.
        previousTime = moving ? time : 0
        if (moving || (!pointer && !motion.matches)) schedule()
    }

    function schedule() {
        if (!frame) frame = requestAnimationFrame(tick)
    }

    function invalidate() {
        needsTexture = true
        if (renderer && fontsReady) schedule()
    }

    function track(event: PointerEvent) {
        if (!introduced || !hover.matches || event.pointerType !== "mouse") return
        returning = false
        pointer = { x: event.clientX, y: event.clientY }
        setTarget(pointer.x, pointer.y)
        if (!renderer || !fontsReady) return
        if (needsTexture || !textureReady) {
            if (needsTexture) schedule()
            return
        }
        if (motion.matches) {
            settle()
            draw()
        } else {
            schedule()
        }
    }

    function syncPointer() {
        if (!textureReady) return
        if (!pointer) {
            schedule()
            return
        }
        const pointedElement = document.elementFromPoint(pointer.x, pointer.y)
        if (!tracking.contains(pointedElement)) {
            leave()
            return
        }
        setTarget(pointer.x, pointer.y)
        if (motion.matches) settle()
        schedule()
    }

    function initialize() {
        if (!hover.matches || renderer) return
        try {
            renderer = createGlassRenderer(canvas)
            invalidate()
        } catch {
            hide()
        }
    }

    function contextLost(event: Event) {
        event.preventDefault()
        cancelAnimationFrame(frame)
        frame = previousTime = 0
        renderer = null
        textureReady = false
        hide()
    }

    function hoverChanged() {
        if (hover.matches) {
            initialize()
            schedule()
        }
        else leave()
    }

    initialize()
    const resize = new ResizeObserver(invalidate)
    resize.observe(scene)
    resize.observe(tracking)
    const intersection = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        if (visible) schedule()
        else {
            cancelAnimationFrame(frame)
            frame = previousTime = 0
        }
    })
    intersection.observe(scene)
    const mutation = new MutationObserver(invalidate)
    mutation.observe(scene, { attributes: true, attributeFilter: ["class", "style"] })
    const headline = tracking.querySelector("h1")
    if (headline) mutation.observe(headline, {
        subtree: true,
        characterData: true,
        childList: true,
        attributes: true,
        attributeFilter: ["class", "style"],
    })

    void document.fonts.ready.then(() => {
        if (disposed) return
        fontsReady = true
        invalidate()
    })
    document.fonts.addEventListener("loadingdone", invalidate)
    image?.addEventListener("load", invalidate)
    scene.addEventListener("hero-reveal-frame", invalidate)
    canvas.addEventListener("webglcontextlost", contextLost)
    canvas.addEventListener("webglcontextrestored", initialize)
    tracking.addEventListener("pointerenter", track)
    tracking.addEventListener("pointermove", track)
    tracking.addEventListener("pointerleave", leave)
    tracking.addEventListener("pointercancel", leave)
    hover.addEventListener("change", hoverChanged)
    motion.addEventListener("change", syncPointer)
    window.addEventListener("resize", invalidate)
    window.addEventListener("scroll", syncPointer, { passive: true })
    window.addEventListener("blur", leave)

    return () => {
        disposed = true
        cancelAnimationFrame(frame)
        hide()
        resize.disconnect()
        intersection.disconnect()
        mutation.disconnect()
        document.fonts.removeEventListener("loadingdone", invalidate)
        image?.removeEventListener("load", invalidate)
        scene.removeEventListener("hero-reveal-frame", invalidate)
        canvas.removeEventListener("webglcontextlost", contextLost)
        canvas.removeEventListener("webglcontextrestored", initialize)
        tracking.removeEventListener("pointerenter", track)
        tracking.removeEventListener("pointermove", track)
        tracking.removeEventListener("pointerleave", leave)
        tracking.removeEventListener("pointercancel", leave)
        hover.removeEventListener("change", hoverChanged)
        motion.removeEventListener("change", syncPointer)
        window.removeEventListener("resize", invalidate)
        window.removeEventListener("scroll", syncPointer)
        window.removeEventListener("blur", leave)

        // StrictMode sets up the same canvas again. Release resources without
        // forcing a context loss, or getContext would return a lost context.
        renderer?.dispose()
    }
}

export default function GlassBubble({ sceneId, size, bend, fringe, magnification, elasticity }: GlassBubbleProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        const scene = document.getElementById(sceneId)
        const tracking = scene?.querySelector<HTMLElement>("[data-glass-track]")
        if (!canvas || !scene || !tracking) return
        let disconnect: (() => void) | undefined
        const begin = () => {
            disconnect ??= connectGlassCursor(canvas, scene, tracking, { size, bend, fringe, magnification, elasticity })
        }
        scene.addEventListener(REVEAL_COMPLETE_EVENT, begin)
        if (!scene.querySelector("h1")?.hasAttribute("data-reveal-pending")) begin()
        return () => {
            scene.removeEventListener(REVEAL_COMPLETE_EVENT, begin)
            disconnect?.()
        }
    }, [sceneId, size, bend, fringe, magnification, elasticity])

    return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
}
