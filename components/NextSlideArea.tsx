"use client"

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react"
import { RippleButtonShader } from "./ui/ripple-button-shader"
import { RIPPLE_SURFACE } from "./viscose/rippleSurface"
import styles from "./SelectedWorkCarousel.module.css"

type Direction = "previous" | "next"

const INTERACTIVE = "a, button, input, select, textarea, [contenteditable]:not([contenteditable='false']), [role='button'], video[controls], audio[controls]"
const TAG_WIDTH = 104
const TAG_HEIGHT = 38
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

type NextSlideAreaProps = {
    children: ReactNode
    className: string
    activeIndex: number
    slideCount: number
    transitioning: boolean
    onPrevious: () => void
    onNext: () => void
}

export default function NextSlideArea({
    children,
    className,
    activeIndex,
    slideCount,
    transitioning,
    onPrevious,
    onNext,
}: NextSlideAreaProps) {
    const areaRef = useRef<HTMLDivElement>(null)
    const tagRef = useRef<HTMLButtonElement>(null)
    const pointerRef = useRef<{ x: number; y: number } | null>(null)
    const [direction, setDirection] = useState<Direction>("next")

    useEffect(() => {
        const area = areaRef.current
        const tag = tagRef.current
        if (!area || !tag) return
        const hover = { x: 0, y: 0, amount: 0, inside: false }
        let frame = 0
        let lastTime = performance.now()

        const updatePointer = () => {
            const pointer = pointerRef.current
            if (!pointer || transitioning) {
                hover.inside = false
                return
            }
            const bounds = area.getBoundingClientRect()
            const element = document.elementFromPoint(pointer.x, pointer.y)
            const inside = pointer.x >= bounds.left && pointer.x < bounds.right
                && pointer.y >= bounds.top && pointer.y < bounds.bottom
                && !!element && area.contains(element) && !element.closest(INTERACTIVE)
            const nextDirection = pointer.x < bounds.left + bounds.width / 2 ? "previous" : "next"
            const available = nextDirection === "previous" ? activeIndex > 0 : activeIndex < slideCount - 1
            const active = inside && available
            const x = pointer.x - bounds.left
            const y = pointer.y - bounds.top
            if (active && !hover.inside) {
                hover.x = x
                hover.y = y
            }
            hover.inside = active
            if (active) setDirection(nextDirection)
            area.style.cursor = active ? "pointer" : ""
        }

        const paint = (time: number) => {
            frame = 0
            const dt = Math.min(0.05, Math.max(0, (time - lastTime) / 1000))
            lastTime = time
            const chase = 1 - Math.exp(-dt * 10)
            const pointer = pointerRef.current
            const bounds = area.getBoundingClientRect()
            if (pointer) {
                hover.x += (pointer.x - bounds.left - hover.x) * chase
                hover.y += (pointer.y - bounds.top - hover.y) * chase
            }
            hover.amount += ((hover.inside ? 1 : 0) - hover.amount) * chase
            if (Math.abs(hover.amount - (hover.inside ? 1 : 0)) < 0.001) hover.amount = hover.inside ? 1 : 0
            tag.style.left = `${clamp(hover.x + 14 - TAG_WIDTH / 2, 0, Math.max(0, bounds.width - TAG_WIDTH))}px`
            tag.style.top = `${clamp(hover.y + 20 - TAG_HEIGHT / 2, 0, Math.max(0, bounds.height - TAG_HEIGHT))}px`
            tag.style.opacity = String(hover.amount)
            tag.style.transform = `scale(${hover.amount})`
            if (hover.amount !== (hover.inside ? 1 : 0) || (hover.inside && pointer &&
                (Math.abs(hover.x - (pointer.x - bounds.left)) > 0.1 || Math.abs(hover.y - (pointer.y - bounds.top)) > 0.1))) {
                frame = requestAnimationFrame(paint)
            }
        }
        const schedule = () => {
            if (!frame) {
                lastTime = performance.now()
                frame = requestAnimationFrame(paint)
            }
        }
        const move = (event: PointerEvent) => {
            if (event.pointerType !== "mouse") return
            pointerRef.current = { x: event.clientX, y: event.clientY }
            updatePointer()
            schedule()
        }
        const leave = () => {
            pointerRef.current = null
            hover.inside = false
            area.style.cursor = ""
            tag.dispatchEvent(new PointerEvent("pointerleave"))
            schedule()
        }

        if (transitioning) {
            tag.style.opacity = "0"
            tag.style.transform = "scale(0)"
            area.style.cursor = ""
        } else {
            updatePointer()
            schedule()
        }
        area.addEventListener("pointermove", move)
        area.addEventListener("pointerleave", leave)
        area.addEventListener("pointercancel", leave)
        return () => {
            cancelAnimationFrame(frame)
            area.removeEventListener("pointermove", move)
            area.removeEventListener("pointerleave", leave)
            area.removeEventListener("pointercancel", leave)
            area.style.cursor = ""
        }
    }, [activeIndex, slideCount, transitioning])

    const handleClick = (event: MouseEvent<HTMLDivElement>) => {
        const selection = window.getSelection()
        if (transitioning || event.button !== 0 || event.defaultPrevented ||
            (event.target as Element).closest(INTERACTIVE) ||
            (selection && !selection.isCollapsed && event.currentTarget.contains(selection.anchorNode))) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX - bounds.left < bounds.width / 2) {
            if (activeIndex > 0) onPrevious()
        } else if (activeIndex < slideCount - 1) {
            onNext()
        }
    }

    return (
        <div ref={areaRef} className={`${className} slide-next-area ${styles.slideArea}`} onClick={handleClick}>
            {children}
            <RippleButtonShader
                ref={tagRef}
                type="button"
                shader={RIPPLE_SURFACE}
                className={styles.rippleTag}
                tabIndex={-1}
                aria-hidden="true"
            >
                <span className={styles.directionLabels} data-direction={direction}>
                    <span>← Previous</span>
                    <span>Next →</span>
                </span>
            </RippleButtonShader>
        </div>
    )
}
