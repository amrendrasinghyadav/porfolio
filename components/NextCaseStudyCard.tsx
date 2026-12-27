"use client"

import Link from "next/link"
import { GlassLayer } from "@/components/liquid-glass/glass-layer"
import { CASE_STUDY_GLASS_BACKDROP, CASE_STUDY_GLASS_SURFACE } from "@/components/liquid-glass/case-study-glass"

export default function NextCaseStudyCard({ slug, title }: { slug: string; title: string }) {

    return (
        <div className="project-detail__rail-next-shell">
                <Link className="project-detail__rail-next" href={`/work/${slug}`} data-glass-host="">
                    <GlassLayer surface={CASE_STUDY_GLASS_SURFACE} backdropColorFilters={CASE_STUDY_GLASS_BACKDROP} />
                    <span>Next case study</span>
                    <strong>{title}</strong>
                    <span aria-hidden="true">→</span>
                </Link>
        </div>
    )
}
