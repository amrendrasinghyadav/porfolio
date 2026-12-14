"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { type MouseEvent } from "react"
import { IconArrowUpRight, IconCoffee, IconHeart } from "@tabler/icons-react"

const RESUME_URL =
    "https://drive.google.com/file/d/1cRmWNXUA26PlIeRiowkOTLmx32HaCLA5/view?usp=sharing"

const PRIMARY_LINKS = [
    { href: "/#selected-work", label: "Work" },
    { href: "/playground", label: "Playground" },
    { href: "/about", label: "About" },
] as const

export default function SiteFooter() {
    const pathname = usePathname()
    const openWork = (event: MouseEvent<HTMLAnchorElement>) => {
        const selectedWork = document.getElementById("selected-work")
        if (!selectedWork) return

        event.preventDefault()
        selectedWork.scrollIntoView({ behavior: "smooth", block: "start" })
    }

    if (pathname !== "/" && pathname !== "/work") return null

    return (
        <footer className="site-footer">
            <div className="site-footer__chrome">
                <nav
                    className="site-footer__nav"
                    aria-label="Footer navigation"
                >
                    <ul className="site-footer__group">
                        {PRIMARY_LINKS.map((link) => (
                            <li key={link.label}>
                                <Link
                                    href={link.href}
                                    onClick={(event) => {
                                        if (link.href === "/#selected-work") {
                                            openWork(event)
                                        }
                                    }}
                                >
                                    {link.label}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <a
                                href={RESUME_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Resume
                                <IconArrowUpRight aria-hidden="true" />
                            </a>
                        </li>
                    </ul>

                    <ul className="site-footer__group site-footer__group--contact">
                        <li>
                            <a
                                href="https://www.linkedin.com/in/amrendrasinghyadav/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                LinkedIn
                                <IconArrowUpRight aria-hidden="true" />
                            </a>
                        </li>
                        <li>
                            <a
                                href="mailto:amr2003sngh@gmail.com"
                            >
                                Email
                                <IconArrowUpRight aria-hidden="true" />
                            </a>
                        </li>
                    </ul>
                </nav>
            </div>

            <p
                className="site-footer__credit"
                aria-label="Vibecoded with love and coffee"
            >
                <span aria-hidden="true">Vibecoded with</span>
                <IconHeart aria-hidden="true" />
                <span aria-hidden="true">and</span>
                <IconCoffee aria-hidden="true" />
            </p>
        </footer>
    )
}
