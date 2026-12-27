import Image from "next/image"
import GlassBubble from "./GlassBubble"
import HeadlineReveal from "./HeadlineReveal"
import styles from "./HeroSection.module.css"

const sceneId = "portfolio-hero"

function TextRun({ children, italic = false }: { children: string; italic?: boolean }) {
    const Text = italic ? "em" : "span"

    return (
        <span className={styles.run} data-glass-text>
            <Text className={italic ? styles.italic : undefined}>{children}</Text>
            <span className={styles.baseline} aria-hidden="true" />
        </span>
    )
}

export default function HeroSection({ showTexture = true, animateHeadline = false }: { showTexture?: boolean; animateHeadline?: boolean }) {
    return (
        <section id={sceneId} className={`work-hero ${styles.hero}`} aria-labelledby="portfolio-headline">
            {showTexture && <Image
                className={styles.texture}
                data-glass-background
                src="/hero/frosted-surface.svg"
                alt=""
                fill
                unoptimized
                aria-hidden="true"
            />}
            <div className={styles.tracking} data-glass-track>
                <h1 id="portfolio-headline" className={styles.headline} aria-label="There is always a better way to do things." data-reveal-pending={animateHeadline ? "" : undefined}>
                    <TextRun>THERE IS</TextRun>{" "}
                    <br className={styles.mobileBreak} />
                    <TextRun>ALWAYS A</TextRun>{" "}
                    <br />
                    <TextRun italic>better</TextRun>{" "}
                    <TextRun>WAY TO</TextRun>{" "}
                    <br />
                    <TextRun>DO THINGS.</TextRun>
                </h1>
            </div>
            {animateHeadline && <noscript><style>{"#portfolio-headline[data-reveal-pending] [data-glass-text] > :first-child { color: inherit; }"}</style></noscript>}
            {animateHeadline && <HeadlineReveal sceneId={sceneId} />}
            {animateHeadline && <GlassBubble sceneId={sceneId} />}
        </section>
    )
}
