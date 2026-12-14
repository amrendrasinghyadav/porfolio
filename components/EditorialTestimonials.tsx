"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { TESTIMONIALS } from "./TestimonialsCarousel"
import styles from "./EditorialTestimonials.module.css"

export default function EditorialTestimonials() {
    const headingRef = useRef<HTMLDivElement>(null)
    const lastCardRef = useRef<HTMLElement>(null)
    const cardsRef = useRef<HTMLDivElement>(null)
    const [expanded, setExpanded] = useState<Set<number>>(() => new Set())

    useEffect(() => {
        const heading = headingRef.current
        const lastCard = lastCardRef.current
        const media = window.matchMedia("(prefers-reduced-motion: reduce)")
        if (!heading || !lastCard) return
        let frame = 0

        const update = () => {
            frame = 0
            if (media.matches) {
                heading.style.opacity = ""
                return
            }
            const top = lastCard.getBoundingClientRect().top
            const viewport = window.innerHeight
            const opacity = Math.max(0, Math.min(1, (top + viewport * 0.15) / (viewport * 0.95)))
            heading.style.opacity = String(opacity)
        }
        const schedule = () => {
            if (!frame) frame = window.requestAnimationFrame(update)
        }
        const resizeObserver = new ResizeObserver(schedule)
        if (cardsRef.current) resizeObserver.observe(cardsRef.current)
        update()
        window.addEventListener("scroll", schedule, { passive: true })
        window.addEventListener("resize", schedule)
        media.addEventListener("change", schedule)
        return () => {
            window.removeEventListener("scroll", schedule)
            window.removeEventListener("resize", schedule)
            media.removeEventListener("change", schedule)
            resizeObserver.disconnect()
            window.cancelAnimationFrame(frame)
        }
    }, [])

    return (
        <section id="testimonials" className={styles.section} aria-labelledby="editorial-testimonials-title">
            <div className={styles.heading} ref={headingRef}>
                <h2 id="editorial-testimonials-title" className={styles.title}>
                    <span>From people</span>
                    <span>I&apos;ve built with.</span>
                </h2>
            </div>
            <div className={styles.cards} ref={cardsRef}>
                {TESTIMONIALS.map((testimonial, index) => (
                    <article
                        key={testimonial.name}
                        ref={index === TESTIMONIALS.length - 1 ? lastCardRef : undefined}
                        className={styles.card}
                    >
                        <div className={styles.author}>
                            <div className={styles.avatar}>
                                <Image src={testimonial.image} alt="" fill sizes="48px" />
                            </div>
                            <div>
                                <div className={styles.name}>{testimonial.name}</div>
                                <div className={styles.role}>{testimonial.role}</div>
                            </div>
                        </div>
                        <p id={`editorial-quote-${index}`} className={`${styles.quote} ${expanded.has(index) ? "" : styles.clamped}`}>
                            {testimonial.quote}
                        </p>
                        <button
                            type="button"
                            className={styles.readMore}
                            aria-expanded={expanded.has(index)}
                            aria-controls={`editorial-quote-${index}`}
                            aria-label={`${expanded.has(index) ? "Read less" : "Read more"} of ${testimonial.name}'s recommendation`}
                            onClick={() => setExpanded((current) => {
                                const next = new Set(current)
                                if (next.has(index)) next.delete(index)
                                else next.add(index)
                                return next
                            })}
                        >
                            {expanded.has(index) ? "Read less" : "Read more"}
                        </button>
                    </article>
                ))}
            </div>
        </section>
    )
}
