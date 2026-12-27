"use client"

import { IconArrowLeft } from "@tabler/icons-react"
import { useRouter } from "next/navigation"
import { GlassButtonGroup, GlassButtonGroupItem } from "@/components/liquid-glass/glass-button-group"
import { CASE_STUDY_GLASS_BACKDROP, CASE_STUDY_GLASS_SURFACE } from "@/components/liquid-glass/case-study-glass"
import styles from "./ProjectBackButton.module.css"

export default function ProjectBackButton() {
    const router = useRouter()

    return (
        <div className={styles.slot}>
            <GlassButtonGroup aria-label="Case study navigation" className={styles.group} surface={CASE_STUDY_GLASS_SURFACE} backdropColorFilters={CASE_STUDY_GLASS_BACKDROP}>
                <GlassButtonGroupItem
                    reveal="Work"
                    aria-label="Back to Work"
                    className={styles.button}
                    onClick={() => router.push("/#selected-work")}
                >
                    <IconArrowLeft aria-hidden="true" />
                </GlassButtonGroupItem>
            </GlassButtonGroup>
        </div>
    )
}
