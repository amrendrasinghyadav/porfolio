"use client"

import Link from "next/link"
import { useRef } from "react"
import LiquidNavGlass from "@/components/LiquidNavGlass"

export default function NextCaseStudyCard({ slug, title }: { slug: string; title: string }) {
    const linkRef = useRef<HTMLAnchorElement>(null)

    return (
        <div className="project-detail__rail-next-shell">
            <LiquidNavGlass active={-1} variant="action" interactionTarget={linkRef}>
                <Link ref={linkRef} className="project-detail__rail-next" href={`/work/${slug}`}>
                    <span>Next case study</span>
                    <strong>{title}</strong>
                    <span aria-hidden="true">→</span>
                </Link>
            </LiquidNavGlass>
        </div>
    )
}
