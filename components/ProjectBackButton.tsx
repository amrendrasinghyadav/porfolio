"use client"

import Link from "next/link"
import { useLayoutEffect, useRef } from "react"
import LiquidNavGlass from "@/components/LiquidNavGlass"
import styles from "./ProjectBackButton.module.css"

export default function ProjectBackButton() {
    const slotRef = useRef<HTMLDivElement>(null)
    const linkRef = useRef<HTMLAnchorElement>(null)
    const labelRef = useRef<HTMLSpanElement>(null)

    useLayoutEffect(() => {
        const label = labelRef.current
        const slot = slotRef.current
        if (!label || !slot) return
        const measure = () => slot.style.setProperty("--back-label-width", `${label.offsetWidth}px`)
        const observer = new ResizeObserver(measure)
        observer.observe(label)
        measure()
        return () => observer.disconnect()
    }, [])

    return (
        <div className={styles.slot} ref={slotRef}>
            <LiquidNavGlass active={-1} variant="action" interactionTarget={linkRef}>
                <Link ref={linkRef} href="/#selected-work" className={styles.link} aria-label="Back to Work">
                    <span className={styles.arrow} aria-hidden="true" />
                    <span className={styles.reveal} aria-hidden="true"><span ref={labelRef}>Work</span></span>
                </Link>
            </LiquidNavGlass>
        </div>
    )
}
