"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState, type MouseEvent } from "react"
import { IconArrowUpRight } from "@tabler/icons-react"
import RandomLetterSwap from "@/components/RandomLetterSwap"
import LiquidNavGlass from "@/components/LiquidNavGlass"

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
    const [open, setOpen] = useState(false)
    const [hidden, setHidden] = useState(false)
    const [overFooter, setOverFooter] = useState(false)
    const [workActive, setWorkActive] = useState(false)
    const close = () => {
        setOpen(false)
    }

    const openWork = (event: MouseEvent<HTMLAnchorElement>) => {
        close()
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
            setOverFooter(isFooterRevealing)
            const isInWork = selectedWorkTop <= 1
            const isInTestimonials = testimonialsTop <= sectionActivationLine
            setWorkActive(isInWork && !isInTestimonials)

            setHidden(shouldHide)
            if (shouldHide) setOpen(false)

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

    const isProjectPage = pathname.startsWith("/work/")
    const links = DEFAULT_LINKS
    const active = pathname === "/about" ? 2 : pathname === "/playground" ? 1 : pathname === "/work" || (pathname === "/" && workActive) ? 0 : -1

    if (isProjectPage) return null

    return (
        <header
            className="site-header"
            data-hidden={hidden}
            data-on-footer={overFooter}
            aria-hidden={hidden}
        >
            <LiquidNavGlass active={active} paused={hidden} open={open}>
                <Link
                    className="nav-bar__logo"
                    href="/"
                    onClick={close}
                    aria-label="Amrendra — Home"
                >
                    <span className="nav-bar__logo-mark">
                        <video
                            src="/brand/hive-cats.webm"
                            width="36"
                            height="36"
                            autoPlay
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            aria-hidden="true"
                        />
                    </span>
                    <span
                        className="nav-bar__logo-preview"
                        aria-hidden="true"
                    >
                        <video
                            src="/brand/cat-typing.webm"
                            autoPlay
                            muted
                            loop
                            playsInline
                            preload="metadata"
                        />
                    </span>
                </Link>

                <button
                    type="button"
                    className="nav-bar__toggle"
                    aria-expanded={open}
                    aria-label={open ? "Close menu" : "Open menu"}
                    onClick={() => {
                        setOpen((v) => !v)
                    }}
                >
                    <span className="nav-bar__toggle-bar" />
                    <span className="nav-bar__toggle-bar" />
                </button>

                <div className="nav-bar__menu">
                    <nav className="nav-bar__nav" aria-label="Primary">
                        <ul className="nav-bar__links">
                            {links.map(
                                ({ href, label, external, work }, index) => {
                                return (
                                    <li key={label}>
                                        {external ? (
                                            <a
                                                href={href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={close}
                                            >
                                                <RandomLetterSwap
                                                    label={label}
                                                    mode="pingpong"
                                                    staggerDuration={0.035}
                                                />
                                                <IconArrowUpRight aria-hidden="true" />
                                            </a>
                                        ) : (
                                            <Link
                                                href={href}
                                                data-liquid-index={index}
                                                aria-current={index === active ? "page" : undefined}
                                                onClick={
                                                    work ? openWork : close
                                                }
                                            >
                                                <RandomLetterSwap
                                                    label={label}
                                                    mode="pingpong"
                                                    staggerDuration={0.035}
                                                />
                                            </Link>
                                        )}
                                    </li>
                                )
                                },
                            )}
                        </ul>
                    </nav>
                </div>
            </LiquidNavGlass>
        </header>
    )
}
