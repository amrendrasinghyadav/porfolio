import type { Metadata } from "next"
import AboutPanelContent from "@/components/AboutPanelContent"
import EditorialFooter from "@/components/EditorialFooter"
import styles from "./page.module.css"

export const metadata: Metadata = { title: "About" }

export default function AboutPage() {
    return (
        <main className={styles.stack}>
            <div className={styles.page} data-about-content>
                <AboutPanelContent />
            </div>
            <EditorialFooter />
        </main>
    )
}
