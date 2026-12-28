"use client"

import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import gsap from "gsap"
import * as THREE from "three"
import { PROJECTS } from "../app/work/projects"
import { buildFolderAtlas, THUMBNAILS } from "./viscose/buildFolderAtlas"
import { RippleButtonShader } from "./ui/ripple-button-shader"
import { RIPPLE_SURFACE } from "./viscose/rippleSurface"
import { fragmentShader, MAX_LINKS, MAX_PLANES, vertexShader } from "./viscose/planeShaders"
import { createSplitText } from "./viscose/splitText"
import { clamp01, easeInOutCubic, easeOutCubic, signedOffset, smoothstep, TAU } from "./viscose/utils"
import styles from "./SelectedWorkCarousel.module.css"

const names: Record<number, string> = {
    1: "B2B Customer Onboarding",
    2: "E2E Call Center",
    3: "Unit Turns",
    4: "Process Development",
}

const Phase = {
    PREPARED: "prepared",
    INTRO: "intro",
    BROWSING: "browsing",
    EXIT: "exit",
    FALLBACK: "fallback",
} as const
type PhaseValue = (typeof Phase)[keyof typeof Phase]

// Visual tuning for the three stages and the optical edges, in CSS pixels
// except for the fractions and angular steps.
const CAROUSEL = {
    seedSize: 1,
    orbitSize: 1.5 * 1.25,
    orbitRadius: 1,
    browsingSize: 1,
    orbitStep: TAU / PROJECTS.length,
    browseStep: TAU / 10,
    topBand: 0.09,
    bottomBand: 0.09,
    refraction: 32,
    squeeze: 0.025,
    ripple: 2,
    rippleFrequency: 0.02,
    fringe: 0.65,
    sheen: 0.025,
} as const
const STEP = CAROUSEL.orbitStep
const BROWSE_STEP = CAROUSEL.browseStep
const FAN_START = 0.06
// Original signed fan order, with the actual projects dealt around the ring
// in browsing order: seed, preceding card, next card, opposite card.
const FAN_PROJECT = [0, 3, 1, 2]
const BROWSE_ANGLE = [0, TAU - 3 * BROWSE_STEP, -BROWSE_STEP, TAU - 2 * BROWSE_STEP]
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
let introEntered = false
const RETURN_POSITION_KEY = "selectedWorkReturnPosition"
const TAG_WIDTH = 104
const TAG_HEIGHT = 38
// Keep in sync with the compact layout breakpoint in SelectedWorkCarousel.module.css.
const COMPACT_LAYOUT_WIDTH = 1100
const WHEEL_GESTURE_GAP_MS = 180
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End", " "])

function savePosition(stage: HTMLElement | null) {
    const section = stage?.closest<HTMLElement>(".selected-work")
    if (!stage || !section) return
    const intro = stage.dataset.introSeen === "true" ? 0 : stage.clientHeight
    const distance = Math.max(1, section.offsetHeight - stage.clientHeight - intro)
    const progress = clamp01((window.scrollY - (section.getBoundingClientRect().top + window.scrollY) - intro) / distance)
    try { sessionStorage.setItem(RETURN_POSITION_KEY, String(progress)) } catch { /* Browser scroll restoration remains available. */ }
}

export default function SelectedWorkCarousel() {
    const router = useRouter()
    const stageRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLDivElement>(null)
    const cardsRef = useRef<Array<HTMLLIElement | null>>([])
    const tagRef = useRef<HTMLButtonElement>(null)
    const hoveredProjectRef = useRef(-1)
    const scrollLockedRef = useRef(false)
    const [active, setActive] = useState(0)

    useEffect(() => {
        const stage = stageRef.current
        const canvasHost = canvasRef.current
        const section = stage?.closest<HTMLElement>(".selected-work")
        if (!stage || !canvasHost || !section) return
        const contentPanel = section.closest<HTMLElement>(".work-content-panel")

        const introSeen = introEntered
        stage.dataset.introSeen = String(introSeen)
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
        const state = { progress: 0, launch: 0, spread: 0, spin: 0, shift: 0, opacity: 0 }
        let phase: PhaseValue = Phase.PREPARED
        let ready = false
        let visible = false
        let disposed = false
        let entered = false
        let entranceComplete = introSeen
        let frame = 0
        let visual = 0
        let target = 0
        let lastTime = performance.now()
        let lastInput = performance.now()
        let previousTarget = 0
        let activeValue = 0
        let timeline: gsap.core.Timeline | null = null
        let sectionTween: gsap.core.Tween | null = null
        let transition: "hero" | "transitioning" | "intro" | "browsing" = "hero"
        let lockedScrollY = 0
        let lastSuppressedWheel = -Infinity
        let discardWheelGesture = false
        let discardTouchGesture = false
        const heldScrollKeys = new Set<string>()
        let touchStartY: number | null = null
        let touchStartX = 0
        let wheelDistance = 0
        let lastWheel = 0
        let renderer: THREE.WebGLRenderer | null = null
        let mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null
        let heading: ReturnType<typeof createSplitText> | null = null
        let headingGroup: THREE.Group | null = null
        let scene: THREE.Scene | null = null
        let camera: THREE.OrthographicCamera | null = null
        let atlas: Awaited<ReturnType<typeof buildFolderAtlas>> | null = null
        let tagTexture: THREE.Texture | null = null
        let uniforms: Record<string, THREE.IUniform> | null = null
        let atlasPixels: ImageData | null = null
        let hoveredProject = -1
        const pointer = { x: 0, y: 0, inside: false, seeded: false }
        const hover = { x: 0, y: 0, leanX: 0, leanY: 0, amount: 0 }

        const lockScroll = () => {
            if (scrollLockedRef.current) return
            lockedScrollY = window.scrollY
            scrollLockedRef.current = true
        }

        const unlockScroll = () => {
            if (!scrollLockedRef.current) return
            scrollLockedRef.current = false
            discardWheelGesture = performance.now() - lastSuppressedWheel < WHEEL_GESTURE_GAP_MS
        }

        const setPhase = (next: PhaseValue) => {
            phase = next
            stage.dataset.phase = next
            if (next === Phase.INTRO) transition = "intro"
            if (next === Phase.BROWSING || next === Phase.FALLBACK || next === Phase.EXIT) transition = "browsing"
        }

        const sectionStart = () => section.getBoundingClientRect().top + window.scrollY
        const introDistance = () => introSeen ? 0 : stage.clientHeight
        const browsingDistance = () => Math.max(1, section.offsetHeight - stage.clientHeight - introDistance())
        const readTarget = () => {
            const next = clamp(
                ((window.scrollY - sectionStart() - introDistance()) / browsingDistance()) * (PROJECTS.length - 1),
                0,
                PROJECTS.length - 1,
            )
            if (Math.abs(next - previousTarget) > 0.002) lastInput = performance.now()
            previousTarget = next
            target = next
        }

        const canInteract = (now: number) => {
            if (phase === Phase.FALLBACK) return true
            if (phase !== Phase.BROWSING) return false
            const nearest = Math.round(target)
            const settledTarget = now - lastInput > 130 && Math.abs(target - nearest) < 0.16 ? nearest : target
            return Math.abs(visual - Math.round(visual)) * 12 + Math.abs(settledTarget - visual) * 4 <= 0.02
        }

        const hideTag = () => {
            hoveredProject = -1
            hoveredProjectRef.current = -1
            hover.amount = 0
            stage.style.cursor = ""
            if (tagRef.current) {
                tagRef.current.style.opacity = "0"
                tagRef.current.style.transform = "scale(0)"
            }
        }

        const showDOM = (amount: number) => {
            const centered = clamp(Math.round(visual), 0, PROJECTS.length - 1)
            if (centered !== activeValue) {
                activeValue = centered
                setActive(centered)
            }
            cardsRef.current.forEach((card, index) => {
                if (!card) return
                const on = index === centered
                card.style.opacity = on ? "1" : "0"
                const interactive = canInteract(performance.now()) && on && amount > 0.98
                card.style.pointerEvents = phase === Phase.FALLBACK && interactive ? "auto" : "none"
                card.querySelector("a")?.setAttribute("tabindex", interactive ? "0" : "-1")
                const video = card.querySelector("video")
                if (video) {
                    if (on && visible && video.paused) void video.play().catch(() => {})
                    else if ((!on || !visible) && !video.paused) video.pause()
                }
            })
        }

        // Mirror the shader's screen-to-texture mapping so only visible image
        // pixels can be targeted, including where the glass lip refracts them.
        const hitProject = (clientX: number, clientY: number) => {
            if (!entranceComplete) return -1
            const rect = stage.getBoundingClientRect()
            if (clientX < Math.max(rect.left, 0) || clientX >= Math.min(rect.right, window.innerWidth) ||
                clientY < Math.max(rect.top, 0) || clientY >= Math.min(rect.bottom, window.innerHeight)) return -1

            if (phase === Phase.FALLBACK) {
                const element = document.elementFromPoint(clientX, clientY)?.closest(".project-card")
                return element ? cardsRef.current.findIndex((card) => !!card && card.contains(element)) : -1
            }
            if (!uniforms || !atlasPixels) return -1

            let x = clientX - rect.left - rect.width / 2
            let y = rect.top + rect.height / 2 - clientY
            const band = rect.height * (y > 0 ? CAROUSEL.topBand : CAROUSEL.bottomBand)
            const depth = Math.abs(y) - (rect.height / 2 - band)
            if (band > 0.5 && depth > 0) {
                const t = clamp01(depth / band)
                const bend = 1 - Math.sqrt(Math.max(0, 1 - t * t))
                y -= Math.sign(y) * bend * (CAROUSEL.refraction + Math.sin(x * CAROUSEL.rippleFrequency) * CAROUSEL.ripple)
                x *= 1 - bend * CAROUSEL.squeeze
            }

            const positions = uniforms.uPos.value as THREE.Vector2[]
            const scales = uniforms.uScale.value as THREE.Vector4[]
            const size = uniforms.uSize.value as THREE.Vector2
            let nearest = -1
            let nearestDistance = Infinity
            let nearestU = 0
            let nearestV = 0
            for (let i = 0; i < PROJECTS.length; i++) {
                const halfWidth = size.x * scales[i].x / 2
                const halfHeight = size.y * scales[i].y / 2
                if (halfWidth <= 0.0001 || halfHeight <= 0.0001) continue
                const dx = x - positions[i].x
                const dy = y - positions[i].y
                const distance = Math.hypot(Math.max(Math.abs(dx) - halfWidth, 0), Math.max(Math.abs(dy) - halfHeight, 0)) + Math.min(Math.max(Math.abs(dx) - halfWidth, Math.abs(dy) - halfHeight), 0)
                if (distance < nearestDistance) {
                    nearestDistance = distance
                    nearest = i
                    nearestU = dx / (2 * halfWidth) + 0.5
                    nearestV = 0.5 - dy / (2 * halfHeight)
                }
            }
            if (nearest < 0 || nearestDistance > 0) return -1
            const project = FAN_PROJECT[nearest]
            const px = Math.min(atlasPixels.width - 1, Math.floor((project % 2) * 1016 + 4 + clamp01(nearestU) * 1008))
            const py = Math.min(atlasPixels.height - 1, Math.floor(Math.floor(project / 2) * 680 + 4 + clamp01(nearestV) * 672))
            return atlasPixels.data[(py * atlasPixels.width + px) * 4 + 3] > 32 ? project : -1
        }

        const fallback = () => {
            unlockScroll()
            entranceComplete = true
            introEntered = true
            setPhase(Phase.FALLBACK)
            readTarget()
            visual = target
            showDOM(1)
            if (renderer) renderer.domElement.style.display = "none"
        }

        const paintTag = (rect: DOMRect) => {
            const tagX = clamp(hover.x + 14, -rect.width / 2 + TAG_WIDTH / 2, rect.width / 2 - TAG_WIDTH / 2)
            const tagY = clamp(hover.y - 20, -rect.height / 2 + TAG_HEIGHT / 2, rect.height / 2 - TAG_HEIGHT / 2)
            uniforms?.uTag.value.set(tagX, tagY, 0, 0)
            if (tagRef.current) {
                const tag = tagRef.current
                tag.style.left = `${rect.width / 2 + tagX - TAG_WIDTH / 2}px`
                tag.style.top = `${rect.height / 2 - tagY - TAG_HEIGHT / 2}px`
                tag.style.opacity = String(hover.amount)
                tag.style.transform = `scale(${hover.amount})`
            }
        }

        const render = (now: number) => {
            if (!ready || !visible || !renderer || !scene || !camera || !mesh || !uniforms) return
            if (phase === Phase.PREPARED) {
                renderer.domElement.style.opacity = "0"
                showDOM(0)
                return
            }
            const rect = stage.getBoundingClientRect()
            const finalWidth = cardsRef.current[0]?.offsetWidth || 440
            const finalHeight = finalWidth * 400 / 480
            const endScale = rect.width <= 640 ? 5.4 : 4
            const shift = clamp01(state.shift)
            const spread = clamp01(state.spread)
            const growth = smoothstep(0.05, 0.9, spread)
            const finalRadius = Math.max(
                rect.height * 1.2,
                (rect.height * 0.5 + Math.hypot(finalWidth * 540 / 480, finalHeight) * 0.5 + 32) / Math.sin(BROWSE_STEP),
            )
            const finalTextureWidth = finalWidth * 540 / 480 * CAROUSEL.browsingSize
            const finalTextureHeight = finalTextureWidth * 2 / 3
            const seedWidth = finalTextureWidth / endScale * CAROUSEL.seedSize
            const orbitWidth = Math.min(seedWidth * CAROUSEL.orbitSize, rect.width * 0.30, rect.height * 0.40)
            // Keep the existing orbit bounds independent of formation scale.
            const orbitBoundsWidth = Math.min(seedWidth * 1.5 * 1.65, rect.width * 0.30, rect.height * 0.40)
            const orbitRadius = Math.max(1, Math.min(
                finalRadius / endScale * CAROUSEL.orbitRadius,
                (rect.width - orbitBoundsWidth) * 0.5 - 12,
                (rect.height - orbitBoundsWidth * 400 / 540) * 0.5 - 40,
            ))
            const radius = orbitRadius + (finalRadius - orbitRadius) * shift
            const launch = easeInOutCubic(clamp01(state.launch))
            const cx = -radius * shift
            const introWidth = seedWidth + (orbitWidth - seedWidth) * growth
            const W = introWidth + (finalTextureWidth - introWidth) * shift
            const H = W * finalTextureHeight / finalTextureWidth
            const g = W / seedWidth
            const travel = [0, 0, 0, 0]
            for (let i = 1; i < PROJECTS.length; i++) {
                const t = clamp01((spread - FAN_START - (i - 1) * 0.08) / 0.78)
                travel[i] = t * t * (3 - 2 * t)
            }

            const positions = uniforms.uPos.value as THREE.Vector2[]
            const scales = uniforms.uScale.value as THREE.Vector4[]
            const rotations = uniforms.uRot.value as Float32Array
            const spin = phase === Phase.INTRO ? state.spin : TAU + visual * BROWSE_STEP
            for (let i = 0; i < PROJECTS.length; i++) {
                // Positive world Y is up. The next project has a negative slot,
                // so it rises from the bottom-left as the whole ring turns.
                const slot = signedOffset(i)
                const u = i === 0 ? clamp01(state.progress) : travel[i]
                const distance = i === 3 ? travel[1] + travel[3] : travel[i]
                const spreadAngle = Math.sign(slot) * STEP * distance
                const angle = spreadAngle * (1 - state.shift) + BROWSE_ANGLE[i] * state.shift + spin
                positions[i].set(cx + Math.cos(angle) * radius * launch, Math.sin(angle) * radius * launch + (rect.width <= COMPACT_LAYOUT_WIDTH ? rect.height * 0.04 * state.shift : 0))
                const activeHover = FAN_PROJECT[i] === hoveredProject
                if (activeHover) positions[i].add(new THREE.Vector2(hover.leanX, hover.leanY))
                rotations[i] = 0
                const sx = i === 0 ? easeOutCubic(clamp01(u / 0.7)) : easeOutCubic(clamp01(u / 0.34))
                const sy = i === 0 ? easeOutCubic(clamp01((u - 0.18) / 0.74)) : easeOutCubic(clamp01((u - 0.06) / 0.36))
                const swell = activeHover && !reduced.matches ? 1 + hover.amount * 0.03 : 1
                scales[i].set(sx * swell, sy * swell, 1, FAN_PROJECT[i])
            }

            uniforms.uSize.value.set(W, H)
            const visibleProjects: number[] = []
            if (!reduced.matches && document.visibilityState === "visible" && (phase !== Phase.INTRO || state.opacity > 0.01)) {
                const clipLeft = Math.max(rect.left, 0)
                const clipRight = Math.min(rect.right, window.innerWidth)
                const clipTop = Math.max(rect.top, 0)
                const clipBottom = Math.min(rect.bottom, window.innerHeight)
                if (clipRight > clipLeft && clipBottom > clipTop) {
                    for (let i = 0; i < PROJECTS.length; i++) {
                        const centerX = rect.left + rect.width / 2 + positions[i].x
                        const centerY = rect.top + rect.height / 2 - positions[i].y
                        const halfWidth = W * scales[i].x / 2
                        const halfHeight = H * scales[i].y / 2 + CAROUSEL.refraction + CAROUSEL.ripple
                        if (halfWidth > 0 && halfHeight > 0 && centerX + halfWidth > clipLeft && centerX - halfWidth < clipRight && centerY + halfHeight > clipTop && centerY - halfHeight < clipBottom) visibleProjects.push(FAN_PROJECT[i])
                    }
                }
            }
            atlas?.setVisible(visibleProjects)
            uniforms.uRadius.value = 0
            uniforms.uTime.value = now / 1000
            uniforms.uK.value = phase === Phase.INTRO ? 18 * (1 - state.spread) : 0
            uniforms.uWobble.value = phase === Phase.INTRO ? 2.8 * (1 - smoothstep(0.15, 0.95, state.progress)) : 0
            uniforms.uBlend.value = 14 * g / endScale
            uniforms.uBandTop.value = rect.height * CAROUSEL.topBand
            uniforms.uBandBottom.value = rect.height * CAROUSEL.bottomBand
            paintTag(rect)

            // The original signed-distance-field bridges are only part of the
            // unfurl. They dissolve before the interactive browsing state.
            const linkA = uniforms.uLinkA.value as THREE.Vector2[]
            const linkB = uniforms.uLinkB.value as THREE.Vector2[]
            const linkPar = uniforms.uLinkPar.value as THREE.Vector4[]
            // Keep the approved liquid thickness and separation timing while
            // the visible folder texture grows during formation.
            const previousOrbitWidth = Math.min(seedWidth * 1.5, rect.width * 0.30, rect.height * 0.24)
            const bridgeWidth = seedWidth + (previousOrbitWidth - seedWidth) * growth
            const bridgeHeight = bridgeWidth * finalTextureHeight / finalTextureWidth
            const bridgeScale = bridgeWidth / seedWidth
            uniforms.uLinkCenter.value.set(cx, rect.width <= COMPACT_LAYOUT_WIDTH ? rect.height * 0.04 * shift : 0)
            let links = 0
            if (phase === Phase.INTRO && state.launch > 0 && state.spread < 0.995) {
                const order = [2, 0, 1, 3]
                for (let j = 0; j < order.length - 1; j++) {
                    const a = order[j]
                    const b = order[j + 1]
                    const delta = positions[b].clone().sub(positions[a])
                    const distance = delta.length()
                    const direction = delta.normalize()
                    // Upright cards have different horizontal and vertical extents.
                    const extent = Math.abs(direction.x) * bridgeWidth * 0.5 + Math.abs(direction.y) * bridgeHeight * 0.5
                    const finalGap = Math.max(1, 2 * radius * Math.sin(STEP / 2) - extent * 2)
                    const sep = distance - extent * (Math.max(scales[a].x, scales[a].y) + Math.max(scales[b].x, scales[b].y))
                    const v = clamp01(sep / finalGap)
                    if (v >= 0.98) continue
                    const weight = Math.pow(1 - v, 1.1)
                    const end = bridgeWidth * 0.18 * weight - 2.9
                    const middle = end * (1 - 0.85 * smoothstep(0, 0.7, v))
                    linkA[links].copy(positions[a])
                    linkB[links].copy(positions[b])
                    linkPar[links].set(end, middle, 6 * bridgeScale * Math.pow(v, 1.5), Math.min(14 * bridgeScale * smoothstep(0, 0.35, v), Math.max(middle, 0) * 1.5))
                    links++
                }
            }
            uniforms.uLinkCount.value = links
            for (let i = links; i < MAX_LINKS; i++) linkPar[i].set(-100, -100, 0, 0)

            const nearest = Math.round(target)
            const settledTarget = now - lastInput > 130 && Math.abs(target - nearest) < 0.16 ? nearest : target
            const motion = Math.abs(visual - Math.round(visual))
            const moving = motion * 12 + Math.abs(settledTarget - visual) * 4
            renderer.domElement.style.opacity = String(phase === Phase.INTRO ? state.opacity : 1)
            showDOM(phase === Phase.INTRO || moving > 0.02 ? 0 : 1)
            renderer.render(scene, camera)
        }

        const paint = (now: number) => {
            frame = 0
            if (disposed || !visible) return
            const dt = Math.min(0.05, (now - lastTime) / 1000)
            lastTime = now
            if (phase === Phase.BROWSING) {
                readTarget()
                const nearest = Math.round(target)
                const aim = now - lastInput > 130 && Math.abs(target - nearest) < 0.16 ? nearest : target
                visual += (aim - visual) * (1 - Math.exp(-dt * 15))
                if (Math.abs(aim - visual) < 0.0005) visual = aim
            } else if (phase === Phase.FALLBACK) {
                readTarget()
                visual = target
                showDOM(1)
            }
            const stageBounds = stage.getBoundingClientRect()
            const interactive = entranceComplete
            if (!interactive) hideTag()
            const pointedElement = pointer.seeded ? document.elementFromPoint(pointer.x, pointer.y) : null
            const fallbackCard = phase === Phase.FALLBACK && pointedElement?.closest(".project-card")
            pointer.inside = interactive && !!pointedElement && stage.contains(pointedElement) &&
                (!pointedElement.closest("a, button") || !!fallbackCard)
            const previousHover = hoveredProject
            hoveredProject = pointer.inside ? hitProject(pointer.x, pointer.y) : -1
            hoveredProjectRef.current = hoveredProject
            const inside = hoveredProject >= 0
            stage.style.cursor = inside ? "pointer" : ""
            const chase = 1 - Math.exp(-dt * 10)
            const wantedX = pointer.x - (stageBounds.left + stageBounds.width / 2)
            const wantedY = stageBounds.top + stageBounds.height / 2 - pointer.y
            if (inside && previousHover < 0) {
                hover.x = wantedX
                hover.y = wantedY
            } else if (interactive && pointer.seeded) {
                hover.x += (wantedX - hover.x) * chase
                hover.y += (wantedY - hover.y) * chase
            }
            const strength = inside && !reduced.matches ? 1 : 0
            hover.amount += ((inside ? 1 : 0) - hover.amount) * chase
            hover.leanX += ((strength ? clamp(wantedX * 0.025, -7, 7) : 0) - hover.leanX) * chase
            const centerY = stageBounds.width <= COMPACT_LAYOUT_WIDTH ? stageBounds.height * 0.04 : 0
            hover.leanY += ((strength ? clamp((wantedY - centerY) * 0.025, -7, 7) : 0) - hover.leanY) * chase
            if (Math.abs(hover.amount - (inside ? 1 : 0)) < 0.001) hover.amount = inside ? 1 : 0
            render(now)
            if (phase === Phase.FALLBACK) paintTag(stageBounds)
            if (phase === Phase.INTRO || ((phase === Phase.BROWSING || phase === Phase.FALLBACK) && (Math.abs(target - visual) > 0.0005 || now - lastInput < 250 || Math.abs(hover.amount - (inside ? 1 : 0)) > 0.001 || Math.abs(hover.leanX - (strength ? clamp(wantedX * 0.025, -7, 7) : 0)) > 0.05 || Math.abs(hover.leanY - (strength ? clamp((wantedY - centerY) * 0.025, -7, 7) : 0)) > 0.05 || (inside && (Math.abs(hover.x - wantedX) > 0.1 || Math.abs(hover.y - wantedY) > 0.1))))) {
                frame = requestAnimationFrame(paint)
            }
        }
        const schedule = () => {
            if (visible && !frame) frame = requestAnimationFrame(paint)
        }
        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return
            pointer.x = event.clientX
            pointer.y = event.clientY
            pointer.inside = !(event.target as Element).closest("a, button")
            if (!pointer.seeded && entranceComplete) {
                const rect = stage.getBoundingClientRect()
                hover.x = event.clientX - rect.left - rect.width / 2
                hover.y = rect.top + rect.height / 2 - event.clientY
            }
            pointer.seeded = true
            schedule()
        }
        const rememberPointer = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return
            pointer.x = event.clientX
            pointer.y = event.clientY
            pointer.seeded = true
        }
        const onPointerLeave = (event: PointerEvent) => {
            pointer.x = event.clientX
            pointer.y = event.clientY
            pointer.inside = false
            tagRef.current?.dispatchEvent(new PointerEvent("pointerleave"))
            schedule()
        }
        // Forward card presses to the offset, pointer-transparent glass button.
        const onPointerDown = (event: PointerEvent) => {
            if (event.button !== 0 || (event.target as Element).closest("a, button") || hitProject(event.clientX, event.clientY) < 0) return
            tagRef.current?.dispatchEvent(new PointerEvent("pointerdown", {
                bubbles: true, isPrimary: event.isPrimary, pointerType: event.pointerType,
                button: event.button, clientX: event.clientX, clientY: event.clientY,
            }))
        }
        const onPointerCancel = () => tagRef.current?.dispatchEvent(new PointerEvent("pointercancel"))
        const guardPreviewClick = (event: MouseEvent) => {
            if (canInteract(performance.now())) return
            if (event.target instanceof Element && event.target.closest(".project-card")) {
                event.preventDefault()
                event.stopPropagation()
            }
        }
        const onClick = (event: MouseEvent) => {
            if (event.button !== 0 && event.button !== 1) return
            if (event.defaultPrevented || (event.target as Element).closest("a, button")) return
            const project = hitProject(event.clientX, event.clientY)
            if (project < 0) return
            const link = cardsRef.current[project]?.querySelector("a")
            if (!link) return
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
                window.open(link.href, "_blank", "noopener,noreferrer")
                return
            }
            hoveredProjectRef.current = project
            tagRef.current?.dispatchEvent(new MouseEvent("click", {
                bubbles: true, detail: event.detail, button: event.button,
                clientX: event.clientX, clientY: event.clientY,
            }))
        }
        stage.addEventListener("pointermove", onPointerMove)
        window.addEventListener("pointermove", rememberPointer, { passive: true })
        stage.addEventListener("pointerleave", onPointerLeave)
        stage.addEventListener("pointerdown", onPointerDown)
        stage.addEventListener("pointercancel", onPointerCancel)
        stage.addEventListener("click", onClick)
        stage.addEventListener("click", guardPreviewClick, true)
        stage.addEventListener("auxclick", onClick)

        const buildTimeline = () => {
            timeline = gsap.timeline({ paused: true, onUpdate: schedule, onInterrupt: unlockScroll, onComplete: () => {
                entranceComplete = true
                introEntered = true
                setPhase(Phase.BROWSING)
                target = visual = previousTarget = 0
                lastInput = performance.now()
                showDOM(1)
                render(performance.now())
                unlockScroll()
                schedule()
            } })
            timeline.fromTo(state, { progress: 0, launch: 0, spread: 0, spin: 0, shift: 0, opacity: 0 }, { progress: 1, duration: 0.85, ease: "power2.out" }, 0)
            timeline.to(state, { opacity: 1, duration: 0.4, ease: "power2.out" }, 0)
            const launchStart = 0.70
            timeline.to(state, { launch: 1, duration: 0.72, ease: "power2.inOut" }, launchStart)
            const spreadStart = launchStart + 0.54
            const spreadDuration = 2.3
            timeline.to(state, { spread: 1, duration: spreadDuration, ease: "sine.inOut" }, spreadStart)
            const headingStart = spreadStart + 0.5
            if (heading?.chars.length) timeline.fromTo(heading.chars, { value: 0 }, { value: 1, duration: 0.5, ease: "power2.out", stagger: 0.025 }, headingStart)
            if (heading?.fades.length) timeline.fromTo(heading.fades, { value: 0 }, { value: 1, duration: 0.45, ease: "power2.out" }, headingStart)
            if (headingGroup) timeline.fromTo(headingGroup.position, { y: -5 }, { y: 0, duration: 0.5, ease: "power2.out" }, headingStart)
            const spinStart = spreadStart + spreadDuration - 0.15
            timeline.to(state, { spin: TAU, duration: 1.85, ease: "power2.inOut" }, spinStart)
            const shiftStart = spinStart + 1.65
            timeline.to(state, { shift: 1, duration: 1.55, ease: "power3.inOut" }, shiftStart)
            if (heading?.fades.length) timeline.to(heading.fades, { value: 0, duration: 0.42, ease: "power2.inOut" }, shiftStart + 0.55)
            timeline.call(() => { stage.dataset.metadata = "entering" }, [], shiftStart + 1.25)
        }

        const startEntry = () => {
            if (disposed || entered || !ready || !visible) return
            entered = true
            if (reduced.matches) {
                entranceComplete = true
                introEntered = true
                Object.assign(state, { progress: 1, launch: 1, spread: 1, spin: TAU, shift: 1, opacity: 1 })
                setPhase(Phase.BROWSING)
                readTarget()
                visual = target
                schedule()
                return
            }
            lockScroll()
            setPhase(Phase.INTRO)
            timeline?.play()
            schedule()
        }

        const stageIsReady = () => {
            const rect = stage.getBoundingClientRect()
            return rect.top <= 1 && rect.bottom >= Math.min(window.innerHeight, rect.height) - 1
        }

        const beginTransition = () => {
            if (introSeen || entered || transition !== "hero") return false
            const destination = sectionStart()
            if (window.scrollY >= destination - 2 || window.location.hash) return false
            transition = "transitioning"
            if (reduced.matches) {
                window.scrollTo({ top: destination, behavior: "instant" })
                transition = "hero"
                onScroll()
                return true
            }
            lockScroll()
            const scroll = { y: window.scrollY }
            sectionTween = gsap.to(scroll, {
                y: destination, duration: 0.8, ease: "power2.inOut",
                onUpdate: () => {
                    lockedScrollY = scroll.y
                    window.scrollTo({ top: scroll.y, behavior: "instant" })
                },
                onInterrupt: unlockScroll,
                onComplete: () => {
                    sectionTween = null
                    transition = "hero"
                    onScroll()
                },
            })
            return true
        }

        const onWheel = (event: WheelEvent) => {
            if (event.ctrlKey) return
            const now = performance.now()
            if (scrollLockedRef.current) {
                lastSuppressedWheel = now
                if (event.cancelable) event.preventDefault()
                return
            }
            if (discardWheelGesture) {
                const continuing = now - lastSuppressedWheel < WHEEL_GESTURE_GAP_MS
                discardWheelGesture = false
                if (continuing) {
                    lastSuppressedWheel = now
                    discardWheelGesture = true
                    if (event.cancelable) event.preventDefault()
                    return
                }
            }
            if (event.deltaY <= 0 || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) { wheelDistance = 0; return }
            if (now - lastWheel > 300) wheelDistance = 0
            lastWheel = now
            wheelDistance += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1)
            if (wheelDistance >= 8 && beginTransition()) {
                wheelDistance = 0
                if (scrollLockedRef.current) lastSuppressedWheel = now
                if (event.cancelable) event.preventDefault()
            }
        }
        const onTouchStart = (event: TouchEvent) => {
            if (scrollLockedRef.current) discardTouchGesture = true
            if (event.touches.length !== 1) return
            touchStartY = event.touches[0].clientY
            touchStartX = event.touches[0].clientX
        }
        const onTouchMove = (event: TouchEvent) => {
            if (scrollLockedRef.current || discardTouchGesture) {
                discardTouchGesture = true
                if (event.cancelable) event.preventDefault()
                return
            }
            if (touchStartY === null || event.touches.length !== 1) return
            const dy = touchStartY - event.touches[0].clientY
            const dx = touchStartX - event.touches[0].clientX
            if (dy > 12 && Math.abs(dy) > Math.abs(dx) && beginTransition()) {
                if (scrollLockedRef.current) discardTouchGesture = true
                if (event.cancelable) event.preventDefault()
                touchStartY = event.touches[0].clientY
            }
        }
        const onTouchEnd = (event: TouchEvent) => {
            if (event.touches.length) return
            touchStartY = null
            discardTouchGesture = false
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (SCROLL_KEYS.has(event.key) && (scrollLockedRef.current || heldScrollKeys.has(event.key))) {
                heldScrollKeys.add(event.key)
                event.preventDefault()
                return
            }
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
            const target = event.target as HTMLElement | null
            if (target?.closest("a, button, input, textarea, select, [contenteditable='true']")) return
            if ((event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") && beginTransition()) {
                if (scrollLockedRef.current) heldScrollKeys.add(event.key)
                event.preventDefault()
            }
        }
        const onKeyUp = (event: KeyboardEvent) => { heldScrollKeys.delete(event.key) }
        const onBlur = () => {
            heldScrollKeys.clear()
            touchStartY = null
            discardTouchGesture = false
        }

        const onScroll = () => {
            if (scrollLockedRef.current && transition !== "transitioning" && Math.abs(window.scrollY - lockedScrollY) > 1) {
                window.scrollTo({ top: lockedScrollY, behavior: "instant" })
                return
            }
            if (contentPanel) {
                const top = contentPanel.getBoundingClientRect().top
                const reveal = top <= 0 ? "covered" : window.scrollY > 0 && top < window.innerHeight ? "entering" : "waiting"
                if (contentPanel.dataset.reveal !== reveal) contentPanel.dataset.reveal = reveal
            }
            if (phase === Phase.PREPARED && transition !== "transitioning" && visible && ready && stageIsReady()) startEntry()
            if (phase === Phase.INTRO && timeline) {
                if (!visible || !stageIsReady()) timeline.pause()
                else if (timeline.paused()) timeline.play()
            }
            if (phase === Phase.BROWSING || phase === Phase.FALLBACK) {
                readTarget()
                if (!canInteract(performance.now())) {
                    showDOM(0)
                }
                schedule()
            }
        }
        const onResize = () => {
            if (scrollLockedRef.current && phase === Phase.INTRO) {
                lockedScrollY = sectionStart()
                window.scrollTo({ top: lockedScrollY, behavior: "instant" })
            }
            onScroll()
        }
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            if (visible) {
                if (phase === Phase.EXIT) setPhase(Phase.BROWSING)
                lastTime = performance.now()
                onScroll()
                schedule()
            } else {
                atlas?.setVisible([])
                if (phase === Phase.INTRO) timeline?.pause()
                cancelAnimationFrame(frame)
                frame = 0
                if (phase === Phase.BROWSING) setPhase(Phase.EXIT)
                stage.querySelectorAll("video").forEach((video) => video.pause())
            }
        }, { threshold: [0, 1] })
        observer.observe(stage)
        window.addEventListener("scroll", onScroll, { passive: true })
        window.addEventListener("wheel", onWheel, { passive: false })
        window.addEventListener("touchstart", onTouchStart, { passive: true })
        window.addEventListener("touchmove", onTouchMove, { passive: false })
        window.addEventListener("touchend", onTouchEnd, { passive: true })
        window.addEventListener("touchcancel", onTouchEnd, { passive: true })
        window.addEventListener("keydown", onKeyDown)
        window.addEventListener("keyup", onKeyUp)
        window.addEventListener("blur", onBlur)
        window.addEventListener("resize", schedule)
        window.addEventListener("resize", onResize)
        const onVisibilityChange = () => {
            if (document.visibilityState !== "visible") atlas?.setVisible([])
            else schedule()
        }
        document.addEventListener("visibilitychange", onVisibilityChange)
        reduced.addEventListener("change", schedule)

        const prepare = async () => {
            try {
                renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
                renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
                renderer.domElement.className = styles.canvas
                canvasHost.appendChild(renderer.domElement)
                scene = new THREE.Scene()
                camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100)
                headingGroup = new THREE.Group()
                scene.add(headingGroup)
                heading = createSplitText(headingGroup, {
                    text: "Works", textSize: 29, textFont: "Hero Sans", textWeight: 400,
                    textTracking: 0, textColor: "#0021cc",
                })
                await document.fonts.ready
                if (disposed) return
                heading.build()
                atlas = await buildFolderAtlas(schedule)
                if (disposed) { atlas.dispose(); return }
                const atlasCanvas = atlas.texture.image as HTMLCanvasElement
                atlasPixels = atlasCanvas.getContext("2d")?.getImageData(0, 0, atlasCanvas.width, atlasCanvas.height) ?? null
                tagTexture = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)
                tagTexture.needsUpdate = true
                uniforms = {
                    uResolution: { value: new THREE.Vector2(1, 1) },
                    uSize: { value: new THREE.Vector2(100, 80) },
                    uRadius: { value: 6 }, uCount: { value: PROJECTS.length },
                    uPos: { value: Array.from({ length: MAX_PLANES }, () => new THREE.Vector2()) },
                    uRot: { value: new Float32Array(MAX_PLANES) },
                    uScale: { value: Array.from({ length: MAX_PLANES }, () => new THREE.Vector4()) },
                    uLinkCount: { value: 0 },
                    uLinkA: { value: Array.from({ length: MAX_LINKS }, () => new THREE.Vector2()) },
                    uLinkB: { value: Array.from({ length: MAX_LINKS }, () => new THREE.Vector2()) },
                    uLinkCenter: { value: new THREE.Vector2() },
                    uLinkPar: { value: Array.from({ length: MAX_LINKS }, () => new THREE.Vector4()) },
                    uK: { value: 0 }, uWobble: { value: 0 }, uTime: { value: 0 },
                    uColor: { value: new THREE.Color("#ffffff") },
                    uPage: { value: new THREE.Color("#faf4ea") },
                    uAtlas: { value: atlas.texture }, uGrid: { value: new THREE.Vector2(2, 2) },
                    uBlend: { value: 14 }, uTextured: { value: 1 },
                    uBandTop: { value: 0 }, uBandBottom: { value: 0 },
                    uGlass: { value: new THREE.Vector4(CAROUSEL.refraction, CAROUSEL.squeeze, CAROUSEL.ripple, CAROUSEL.rippleFrequency) },
                    uFringe: { value: CAROUSEL.fringe }, uSheen: { value: CAROUSEL.sheen },
                    uMouse: { value: new THREE.Vector4() },
                    uMelt: { value: new THREE.Vector4() },
                    uTagTex: { value: tagTexture }, uTag: { value: new THREE.Vector4() },
                    uTagP: { value: new THREE.Vector4(TAG_WIDTH / 2, TAG_HEIGHT / 2, TAG_HEIGHT / 2, 8) }, uTagQ: { value: new THREE.Vector4(0.12, 0.18, 0, 0) },
                }
                mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
                    vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false,
                }))
                mesh.renderOrder = 10
                scene.add(mesh)
                const resize = () => {
                    if (!renderer || !camera || !mesh || !uniforms) return
                    const width = stage.clientWidth
                    const height = stage.clientHeight
                    renderer.setSize(width, height)
                    camera.left = -width / 2
                    camera.right = width / 2
                    camera.top = height / 2
                    camera.bottom = -height / 2
                    camera.updateProjectionMatrix()
                    mesh.scale.set(width, height, 1)
                    uniforms.uResolution.value.set(width, height)
                    schedule()
                }
                window.addEventListener("resize", resize)
                // The listener is removed with the other listeners below.
                resizeListener = resize
                resize()
                if (!introSeen) buildTimeline()
                ready = true
                if (introSeen) {
                    entered = true
                    Object.assign(state, { progress: 1, launch: 1, spread: 1, spin: TAU, shift: 1, opacity: 1 })
                    setPhase(Phase.BROWSING)
                    readTarget()
                    visual = target
                    showDOM(1)
                }
                onScroll()
            } catch (error) {
                console.error("[viscose] Folder shader setup failed:", error)
                if (!disposed) fallback()
            }
        }
        let resizeListener: (() => void) | null = null
        try {
            const saved = sessionStorage.getItem(RETURN_POSITION_KEY)
            if (saved !== null) {
                sessionStorage.removeItem(RETURN_POSITION_KEY)
                const progress = Number(saved)
                if (introSeen && Number.isFinite(progress) && progress >= 0 && progress <= 1) {
                    window.scrollTo({ top: sectionStart() + introDistance() + progress * browsingDistance(), behavior: "instant" })
                }
            }
        } catch { /* Browser scroll restoration remains available. */ }
        onScroll()
        void prepare()

        return () => {
            disposed = true
            timeline?.kill()
            sectionTween?.kill()
            unlockScroll()
            cancelAnimationFrame(frame)
            observer.disconnect()
            stage.removeEventListener("pointermove", onPointerMove)
            window.removeEventListener("pointermove", rememberPointer)
            stage.removeEventListener("pointerleave", onPointerLeave)
            stage.removeEventListener("pointerdown", onPointerDown)
            stage.removeEventListener("pointercancel", onPointerCancel)
            stage.removeEventListener("click", onClick)
            stage.removeEventListener("click", guardPreviewClick, true)
            stage.removeEventListener("auxclick", onClick)
            window.removeEventListener("scroll", onScroll)
            window.removeEventListener("wheel", onWheel)
            window.removeEventListener("touchstart", onTouchStart)
            window.removeEventListener("touchmove", onTouchMove)
            window.removeEventListener("touchend", onTouchEnd)
            window.removeEventListener("touchcancel", onTouchEnd)
            window.removeEventListener("keydown", onKeyDown)
            window.removeEventListener("keyup", onKeyUp)
            window.removeEventListener("blur", onBlur)
            window.removeEventListener("resize", schedule)
            window.removeEventListener("resize", onResize)
            document.removeEventListener("visibilitychange", onVisibilityChange)
            if (resizeListener) window.removeEventListener("resize", resizeListener)
            reduced.removeEventListener("change", schedule)
            heading?.dispose()
            mesh?.geometry.dispose()
            mesh?.material.dispose()
            atlas?.dispose()
            tagTexture?.dispose()
            renderer?.dispose()
            renderer?.forceContextLoss()
            renderer?.domElement.remove()
        }
    }, [router])

    const goTo = (index: number) => {
        if (scrollLockedRef.current) return
        const section = stageRef.current?.closest<HTMLElement>(".selected-work")
        const stage = stageRef.current
        if (!section || !stage) return
        const top = section.getBoundingClientRect().top + window.scrollY
        const intro = stage.dataset.introSeen === "true" ? 0 : stage.clientHeight
        const distance = Math.max(1, section.offsetHeight - stage.clientHeight - intro)
        window.scrollTo({
            top: top + intro + distance * index / (PROJECTS.length - 1),
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        })
    }

    return (
        <div ref={stageRef} className={styles.stage} data-phase="prepared">
            <div ref={canvasRef} className={styles.canvasHost} aria-hidden="true" />
            <RippleButtonShader
                ref={tagRef}
                type="button"
                shader={RIPPLE_SURFACE}
                className={styles.rippleTag}
                data-carousel-ripple
                tabIndex={-1}
                aria-hidden="true"
                onClick={(event) => {
                    const project = PROJECTS[hoveredProjectRef.current]
                    if (!project) return
                    const href = `/work/${project.slug}`
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                        window.open(href, "_blank", "noopener,noreferrer")
                    } else {
                        savePosition(stageRef.current)
                        router.push(href)
                    }
                }}
            >
                Read more
            </RippleButtonShader>
            <span className={styles.worksAccessible}>Works</span>
            <nav className={styles.index} aria-label="Selected work projects">
                {PROJECTS.map((project, index) => (
                    <button key={project.slug} type="button" onClick={() => goTo(index)} aria-current={active === index ? "true" : undefined} aria-label={`Show ${project.title}`}>
                        <span className={styles.indexNumber}>{String(index + 1).padStart(2, "0")}</span>
                        <span className={styles.indexName}>{names[project.index]}</span>
                    </button>
                ))}
            </nav>
            <div className={styles.metadataLeft} aria-live="polite">
                {PROJECTS.map((project, index) => (
                    <div key={project.slug} className={`${styles.metaLayer} ${active === index ? styles.metaActive : ""}`} aria-hidden={active !== index}>
                        <strong>{names[project.index]}</strong>
                    </div>
                ))}
            </div>
            <ol className={styles.cards} aria-label="Case studies">
                {PROJECTS.map((project, index) => (
                    <li key={project.slug} ref={(node) => { cardsRef.current[index] = node }} className={styles.card}>
                        <Link className="project-card" href={`/work/${project.slug}`} onClick={(event) => {
                            if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) savePosition(stageRef.current)
                        }} aria-label={`View case study: ${project.title}`} tabIndex={-1}>
                            <Image className={styles.thumbnail} src={THUMBNAILS[index]} alt="" fill sizes="(max-width: 1100px) 90vw, 540px" />
                        </Link>
                    </li>
                ))}
            </ol>
            <div className={styles.metadataRight} aria-live="polite">
                {PROJECTS.map((project, index) => (
                    <div key={project.slug} className={`${styles.metaLayer} ${active === index ? styles.metaActive : ""}`} aria-hidden={active !== index}>
                        <span className={styles.client}>{project.client}</span>
                        <p>{project.description}</p>
                    </div>
                ))}
            </div>
        </div>
    )
}
