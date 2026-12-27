"use client"

import { useEffect } from "react"
import { characterBounds, paintScramble, REVEAL_COMPLETE_EVENT, revealRuns, type RevealRun } from "./headlineRevealState"

const SCRAMBLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#*/+%?"
const DURATION_MS = 1500
const SCRAMBLE_COUNT = 4
const SCRAMBLE_INTERVAL_MS = 100
let hasPlayed = false

export default function HeadlineReveal({ sceneId }: { sceneId: string }) {
    useEffect(() => {
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
        const scene = document.getElementById(sceneId)
        const headline = scene?.querySelector("h1")
        if (!scene || !headline) return
        if (hasPlayed || motion.matches) {
            headline.removeAttribute("data-reveal-pending")
            scene.dispatchEvent(new Event(REVEAL_COMPLETE_EVENT))
            return
        }
        headline.setAttribute("data-reveal-pending", "")

        const canvas = document.createElement("canvas")
        canvas.setAttribute("aria-hidden", "true")
        Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" })
        const runs: { text: HTMLElement; baseline: Element; state: RevealRun }[] = []
        let frame = 0
        let disposed = false
        let active = false

        function restore() {
            if (!active) return
            active = false
            for (const { text } of runs) {
                revealRuns.delete(text)
                text.style.removeProperty("color")
                text.style.removeProperty("background-image")
                text.style.removeProperty("background-clip")
                text.style.removeProperty("-webkit-background-clip")
            }
            canvas.remove()
            headline!.removeAttribute("data-reveal-pending")
            scene!.dispatchEvent(new Event("hero-reveal-frame"))
        }

        function finish() {
            hasPlayed = true
            cancelAnimationFrame(frame)
            restore()
            headline!.removeAttribute("data-reveal-pending")
            scene!.dispatchEvent(new Event(REVEAL_COMPLETE_EVENT))
        }

        function motionChanged() {
            if (motion.matches) finish()
        }

        function start() {
            if (disposed || hasPlayed || motion.matches) return
            for (const run of scene!.querySelectorAll<HTMLElement>("[data-glass-text]")) {
                const text = run.firstElementChild as HTMLElement | null
                const baseline = run.lastElementChild
                const node = text?.firstChild
                if (!text || !baseline || !(node instanceof Text)) continue
                const characters: RevealRun["characters"] = []
                let offset = 0
                for (const letter of node.data) {
                    if (letter !== " ") characters.push({ start: offset, end: offset + letter.length })
                    offset += letter.length
                }
                const state: RevealRun = { characters, resolved: 0, scrambling: new Map(), color: getComputedStyle(run).color }
                runs.push({ text, baseline, state })
                revealRuns.set(text, state)
            }
            if (!runs.length) {
                finish()
                return
            }
            active = true
            scene!.insertBefore(canvas, scene!.querySelector("canvas"))
            const started = performance.now()
            const seed = Math.floor(Math.random() * 10000)

            function tick(now: number) {
                const progress = Math.min(1, (now - started) / DURATION_MS)
                const bounds = scene!.getBoundingClientRect()
                const scale = Math.min(window.devicePixelRatio || 1, 2)
                canvas.width = Math.max(1, Math.round(bounds.width * scale))
                canvas.height = Math.max(1, Math.round(bounds.height * scale))
                const context = canvas.getContext("2d")
                context?.setTransform(scale, 0, 0, scale, 0, 0)
                const lines: { baseline: number; runs: typeof runs; length: number }[] = []
                for (const run of runs) {
                    const baseline = run.baseline.getBoundingClientRect().top
                    let line = lines.find((item) => Math.abs(item.baseline - baseline) < 1)
                    if (!line) {
                        line = { baseline, runs: [], length: 0 }
                        lines.push(line)
                    }
                    line.runs.push(run)
                    line.length += run.state.characters.length
                }

                const cycle = Math.floor((now - started) / SCRAMBLE_INTERVAL_MS)
                for (const line of lines) {
                    const resolved = Math.floor(progress * line.length)
                    let preceding = 0
                    for (const { state } of line.runs) {
                        state.resolved = Math.max(0, Math.min(state.characters.length, resolved - preceding))
                        state.scrambling.clear()
                        for (let i = state.resolved; i < state.characters.length; i++) {
                            const position = preceding + i
                            if (position >= resolved + SCRAMBLE_COUNT) break
                            const hash = Math.sin(seed + position * 127.1 + line.baseline * 0.1 + cycle * 311.7) * 43758.5453
                            state.scrambling.set(i, SCRAMBLE[Math.floor((hash - Math.floor(hash)) * SCRAMBLE.length)])
                        }
                        preceding += state.characters.length
                    }
                }

                for (const { text, baseline, state } of runs) {
                    const node = text.firstChild as Text
                    const edge = state.resolved === 0 ? 0 : state.resolved === state.characters.length
                        ? text.getBoundingClientRect().width + 100
                        : characterBounds(node, state.characters[state.resolved - 1]).right - text.getBoundingClientRect().left
                    text.style.color = "transparent"
                    text.style.backgroundImage = `linear-gradient(to right, ${state.color} ${edge}px, transparent ${edge}px)`
                    text.style.backgroundClip = "text"
                    text.style.setProperty("-webkit-background-clip", "text")
                    if (context) paintScramble(context, text, baseline, bounds, state)
                }
                scene!.dispatchEvent(new Event("hero-reveal-frame"))
                if (progress < 1) frame = requestAnimationFrame(tick)
                else finish()
            }
            tick(started)
        }

        void document.fonts.ready.then(start)
        motion.addEventListener("change", motionChanged)
        return () => {
            disposed = true
            cancelAnimationFrame(frame)
            motion.removeEventListener("change", motionChanged)
            restore()
        }
    }, [sceneId])

    return null
}
