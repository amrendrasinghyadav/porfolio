"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react"
import { IconArrowUpRight } from "@tabler/icons-react"
import { GlassLayer } from "@/components/liquid-glass/glass-layer"
import { GlassCard } from "@/components/liquid-glass/glass-card"
import { TAB_BAR_FLASH, TAB_BAR_OPTICS, useTabBar } from "@/components/liquid-glass/use-nav-glass"
import styles from "./SiteNav.module.css"

// Résumé opens in a new tab.
const RESUME_URL =
    "https://drive.google.com/file/d/1cRmWNXUA26PlIeRiowkOTLmx32HaCLA5/view?usp=sharing"
// Default header links (Work · Playground · About · Resume).
type NavLink = {
    href: string
    label: string
    external?: boolean
    work?: boolean
}

const DEFAULT_LINKS: readonly NavLink[] = [
    { href: "/#selected-work", label: "Work", work: true },
    { href: "/playground", label: "Playground" },
    { href: "/about", label: "About" },
    { href: RESUME_URL, label: "Resume", external: true },
]

export default function SiteNav() {
    const pathname = usePathname()
    const [hidden, setHidden] = useState(false)
    const [workActive, setWorkActive] = useState(false)
    const glassHost = useRef<HTMLDivElement>(null)
    const glassPill = useRef<HTMLSpanElement>(null)
    const glassLens = useRef<HTMLCanvasElement>(null)
    const active = pathname === "/about" ? 2 : pathname === "/playground" ? 1 : pathname === "/work" || (pathname === "/" && workActive) ? 0 : -1
    useTabBar(glassHost, glassPill, glassLens, active, pathname.startsWith("/work/") ? 0 : 3, false, "frosted", pathname)

    useLayoutEffect(() => {
        const host = glassHost.current
        const pill = glassPill.current
        if (!host || !pill) return
        const update = () => {
            const link = host.querySelector<HTMLElement>('[data-nav-selection][aria-current="page"]')
            if (!link) return
            const hostRect = host.getBoundingClientRect()
            const linkRect = link.getBoundingClientRect()
            const scale = hostRect.width / host.offsetWidth
            pill.style.setProperty("--nav-lens-left", `${(linkRect.left - hostRect.left) / scale - 4}px`)
            pill.style.setProperty("--nav-lens-width", `${link.offsetWidth + 8}px`)
        }
        update()
        const observer = new ResizeObserver(update)
        observer.observe(host)
        return () => observer.disconnect()
    }, [active, pathname])

    const openWork = (event: MouseEvent<HTMLAnchorElement>) => {
        if (pathname !== "/") return

        const selectedWork = document.getElementById("selected-work")
        if (!selectedWork) return

        event.preventDefault()
        selectedWork.scrollIntoView({ behavior: "smooth", block: "start" })
    }

    useEffect(() => {
        const selectedWork = document.getElementById("selected-work")
        const testimonials = document.getElementById("testimonials")
        const contentPanel = document.querySelector(pathname === "/about" ? "[data-about-content]" : ".work-content-panel")
        let frame = 0

        const update = () => {
            frame = 0

            // A scroll event can fire after a client-side navigation has
            // started but before this effect has been replaced. Do not let
            // the outgoing Work page overwrite the destination URL.
            if (window.location.pathname !== pathname) return

            const selectedWorkTop = selectedWork
                ? selectedWork.getBoundingClientRect().top
                : Number.POSITIVE_INFINITY
            const testimonialsTop = testimonials
                ? testimonials.getBoundingClientRect().top
                : Number.POSITIVE_INFINITY
            const sectionActivationLine = Math.min(
                240,
                window.innerHeight * 0.35,
            )
            const isFooterRevealing = (pathname === "/" || pathname === "/about") && contentPanel !== null &&
                contentPanel.getBoundingClientRect().bottom < window.innerHeight
            const shouldHide = selectedWorkTop <= 96 && !isFooterRevealing
            const isInWork = selectedWorkTop <= 1
            const isInTestimonials = testimonialsTop <= sectionActivationLine
            setWorkActive(isInWork && !isInTestimonials)

            setHidden(shouldHide)

            const isWorkLanding = pathname === "/" || pathname === "/work"
            if (
                isWorkLanding &&
                window.location.hash !== "#about"
            ) {
                const activeHash = isInTestimonials
                    ? "#testimonials"
                    : isInWork
                      ? "#selected-work"
                      : ""

                if (window.location.hash !== activeHash) {
                    window.history.replaceState(
                        null,
                        "",
                        `${pathname}${activeHash}`,
                    )
                }
            }
        }

        const requestUpdate = () => {
            if (frame) return
            frame = window.requestAnimationFrame(update)
        }

        requestUpdate()

        if (selectedWork || testimonials || contentPanel) {
            window.addEventListener("scroll", requestUpdate, {
                passive: true,
            })
            window.addEventListener("resize", requestUpdate)
        }

        return () => {
            window.cancelAnimationFrame(frame)
            window.removeEventListener("scroll", requestUpdate)
            window.removeEventListener("resize", requestUpdate)
        }
    }, [pathname])

    if (pathname.startsWith("/work/")) return null

    return (
        <header className="site-header" data-hidden={hidden} aria-hidden={hidden}>
            <nav ref={glassHost} className={styles.bar} data-glass-host="" aria-label="Primary">
                <GlassLayer surface="hybrid" faceSaturation={0.3} stickyInOrder snapshotKey={pathname} floating swell={false} flash={TAB_BAR_FLASH} slack={{ x: 40, y: 40, fixedWidth: true }} optics={TAB_BAR_OPTICS} />
                <span ref={glassPill} className={styles.pill} data-glass-highlight="" data-active={active >= 0} aria-hidden="true" />
                <Link className={`${styles.item} ${styles.logoLink}`} href="/" aria-label="Amrendra — Home">
                    <video className={styles.logo} src="/brand/hive-cats.webm" width="28" height="28" autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
                    <div className={`nav-bar__logo-preview ${styles.logoPreview}`} data-glass-skip="" aria-hidden="true">
                        <GlassCard key={pathname} surface="frosted" tintAmount={0.7} tintColor="rgba(255, 255, 255, 0.8)" adaptive={false} faceSaturation={0.08} className={styles.previewCard}>
                            <video src="/brand/cat-typing.webm" autoPlay muted loop playsInline preload="metadata" />
                        </GlassCard>
                    </div>
                </Link>
                {DEFAULT_LINKS.map(({ href, label, external, work }, index) => (
                    external ? (
                        <a key={label} className={styles.item} href={href} target="_blank" rel="noopener noreferrer">
                            <span className={styles.externalLabel}>{label}<IconArrowUpRight aria-hidden="true" /></span>
                        </a>
                    ) : (
                        <Link key={label} className={styles.item} href={href} data-nav-selection=""
                            aria-current={index === active ? "page" : undefined}
                            onClick={work ? openWork : undefined}>
                            {label}
                        </Link>
                    )
                ))}
                <canvas ref={glassLens} aria-hidden="true" style={{ position: "absolute", zIndex: 30, maxWidth: "none", pointerEvents: "none", width: 0, height: 0, opacity: 0 }} />
            </nav>
        </header>
    )
}
