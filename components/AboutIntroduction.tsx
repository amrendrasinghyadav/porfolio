"use client"

import { useEffect, useRef, useState } from "react"
import { createAboutInteractionSound } from "./about-interaction-sound"
import styles from "./AboutIntroduction.module.css"

const identities = ["PRODUCT DESIGNER", "AI TINKERER", "SYSTEMS THINKER", "CURIOUS EXPLORER"]
const interests = ["design systems", "AI-driven experiences", "rapid prototyping", "complex B2B workflows"]
const CELL_COUNT = Math.max(...identities.map((identity) => identity.length))

export default function AboutIntroduction() {
    const [identityIndex, setIdentityIndex] = useState(0)
    const [previousIdentity, setPreviousIdentity] = useState(identities[0])
    const [flipping, setFlipping] = useState(false)
    const [interestIndex, setInterestIndex] = useState(0)
    const [interestText, setInterestText] = useState(interests[0])
    const [typing, setTyping] = useState(false)
    const timers = useRef(new Set<number>())
    const identityBusy = useRef(false)
    const interestBusy = useRef(false)
    const sound = useRef<ReturnType<typeof createAboutInteractionSound> | null>(null)

    useEffect(() => () => { timers.current.forEach(window.clearTimeout); sound.current?.close(); sound.current = null }, [])

    const later = (callback: () => void, delay: number) => {
        const timer = window.setTimeout(() => {
            timers.current.delete(timer)
            callback()
        }, delay)
        timers.current.add(timer)
    }
    const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const advanceIdentity = () => {
        if (identityBusy.current) return
        const next = (identityIndex + 1) % identities.length
        if (reducedMotion()) {
            setIdentityIndex(next)
            return
        }
        sound.current ??= createAboutInteractionSound()
        sound.current.prepare()
        identityBusy.current = true
        setPreviousIdentity(identities[identityIndex])
        setIdentityIndex(next)
        setFlipping(true)
        for (let i = 0; i < CELL_COUNT; i++) {
            later(() => sound.current?.tick("flap", i), i * 25)
        }
        later(() => {
            setFlipping(false)
            identityBusy.current = false
        }, 950)
    }

    const advanceInterest = () => {
        if (interestBusy.current) return
        const next = (interestIndex + 1) % interests.length
        setInterestIndex(next)
        if (reducedMotion()) {
            setInterestText(interests[next])
            return
        }
        sound.current ??= createAboutInteractionSound()
        sound.current.prepare()
        interestBusy.current = true
        setTyping(true)
        const current = interests[interestIndex]
        const target = interests[next]
        for (let i = current.length - 1; i >= 0; i--) {
            later(() => { setInterestText(current.slice(0, i)); sound.current?.tick("key", i) }, (current.length - i) * 30)
        }
        const start = current.length * 30 + 100
        for (let i = 1; i <= target.length; i++) {
            later(() => { setInterestText(target.slice(0, i)); sound.current?.tick("key", i) }, start + i * 45)
        }
        later(() => {
            setTyping(false)
            interestBusy.current = false
        }, start + target.length * 45 + 100)
    }

    return (
        <p className={styles.introduction}>
            Amrendra is a{" "}
            <button type="button" className={styles.flap} onClick={advanceIdentity} aria-label={`Identity: ${identities[identityIndex]}. Activate to show the next identity.`}>
                <span className={styles.flapCells} aria-hidden="true">
                    {Array.from({ length: CELL_COUNT }, (_, i) => (
                        <span className={styles.cell} key={i}>
                            <span>{identities[identityIndex][i] || "\u00a0"}</span>
                            {flipping && <span className={styles.flippingCell} style={{ animationDelay: `${i * 25}ms` }}>{previousIdentity[i] || "\u00a0"}</span>}
                        </span>
                    ))}
                </span>
            </button>{" "}
            based in Bangalore. He spends his time on{" "}
            <button type="button" className={styles.terminal} onClick={advanceInterest} aria-label={`Interest: ${interests[interestIndex]}. Activate to show the next interest.`}>
                <span aria-hidden="true">{interestText}<span className={styles.cursor} data-typing={typing} /></span>
            </button>, going down rabbit holes, asking too many{" "}
            <span className={styles.questionPhrase}>
                <span className={styles.questionNote} role="img" aria-label="questions">
                    <svg viewBox="0 0 24 28" fill="none">
                        <path d="M5 7.5C5.4 3.8 8.4 2.2 11.8 2.4C15.7 2.6 18.3 4.8 18.1 8.1C17.8 12.4 12.2 12.7 12.1 17.2M12 23.2L12.1 23.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </span>,
            </span>{" "}
            and seeing how far an idea can go.
        </p>
    )
}
