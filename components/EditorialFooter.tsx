"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { IconArrowUpRight, IconCheck, IconCopy } from "@tabler/icons-react"
import { Tilt } from "./footer/Tilt"
import styles from "./EditorialFooter.module.css"

export default function EditorialFooter() {
    const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle")

    useEffect(() => {
        if (copyStatus === "idle") return
        const timeout = window.setTimeout(() => setCopyStatus("idle"), 2500)
        return () => window.clearTimeout(timeout)
    }, [copyStatus])

    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText("amr2003sngh@gmail.com")
            setCopyStatus("copied")
        } catch {
            setCopyStatus("failed")
        }
    }

    const scrollTo = (top: number) => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        window.scrollTo({ top, behavior: reduceMotion ? "instant" : "smooth" })
    }

    return (
        <footer className={styles.footer}>
            <div className={styles.composition}>
                <Tilt
                    className={styles.photograph}
                    src="/footer/jumping-stream.webp"
                    alt="Amrendra jumping across a narrow stream in a grassy landscape"
                />
                <p className={styles.wordmark}>AMRENDRA</p>
            </div>

            <nav className={`${styles.supporting} ${styles.left}`} aria-label="Footer navigation">
                <Link href="/#selected-work" onClick={(event) => {
                    const work = document.getElementById("selected-work")
                    if (!work) return
                    event.preventDefault()
                    scrollTo(work.getBoundingClientRect().top + window.scrollY)
                }}>Work</Link>
                <Link href="/playground">Playground</Link>
                <Link href="/about">About</Link>
                <Link href="/#testimonials" onClick={(event) => {
                    const testimonials = document.getElementById("testimonials")
                    if (!testimonials) return
                    event.preventDefault()
                    scrollTo(testimonials.getBoundingClientRect().top + window.scrollY)
                }}>Testimonials</Link>
            </nav>
            <nav className={`${styles.supporting} ${styles.right}`} aria-label="External links">
                <a href="https://drive.google.com/file/d/1cRmWNXUA26PlIeRiowkOTLmx32HaCLA5/view?usp=sharing" target="_blank" rel="noopener noreferrer">Resume <IconArrowUpRight aria-hidden="true" /></a>
                <a href="https://www.linkedin.com/in/amrendrasinghyadav/" target="_blank" rel="noopener noreferrer">LinkedIn <IconArrowUpRight aria-hidden="true" /></a>
                <button type="button" onClick={copyEmail} aria-live="polite">
                    {copyStatus === "copied" ? "Copied!" : copyStatus === "failed" ? "Copy failed" : "Copy email"}
                    {copyStatus === "copied" ? <IconCheck aria-hidden="true" /> : <IconCopy aria-hidden="true" />}
                </button>
            </nav>
        </footer>
    )
}
