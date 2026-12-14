"use client"

import { useEffect, useRef, useState } from "react"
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
    const timers = useRef<number[]>([])
    const identityBusy = useRef(false)
    const interestBusy = useRef(false)

    useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

    const later = (callback: () => void, delay: number) => {
        timers.current.push(window.setTimeout(callback, delay))
    }
    const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const advanceIdentity = () => {
        if (identityBusy.current) return
        const next = (identityIndex + 1) % identities.length
        if (reducedMotion()) {
            setIdentityIndex(next)
            return
        }
        identityBusy.current = true
        setPreviousIdentity(identities[identityIndex])
        setIdentityIndex(next)
        setFlipping(true)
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
        interestBusy.current = true
        setTyping(true)
        const current = interests[interestIndex]
        const target = interests[next]
        for (let i = current.length - 1; i >= 0; i--) {
            later(() => setInterestText(current.slice(0, i)), (current.length - i) * 30)
        }
        const start = current.length * 30 + 100
        for (let i = 1; i <= target.length; i++) {
            later(() => setInterestText(target.slice(0, i)), start + i * 45)
        }
        later(() => {
            setTyping(false)
            interestBusy.current = false
        }, start + target.length * 45 + 100)
    }

    return (
        <p className={styles.introduction}>
            Amrendra is a{" "}
            <button type="button" className={styles.flap} onPointerEnter={(event) => { if (event.pointerType === "mouse") advanceIdentity() }} onClick={advanceIdentity} aria-label={`Identity: ${identities[identityIndex]}. Activate to show the next identity.`}>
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
            <button type="button" className={styles.terminal} onPointerEnter={(event) => { if (event.pointerType === "mouse") advanceInterest() }} onClick={advanceInterest} aria-label={`Interest: ${interests[interestIndex]}. Activate to show the next interest.`}>
                <span aria-hidden="true">{interestText}<span className={styles.cursor} data-typing={typing}>▌</span></span>
            </button>, making complex things feel simple, and exploring the world beyond his screen.
        </p>
    )
}
