"use client"

import { useCallback, useEffect, useRef, useState, type TransitionEvent } from "react"

export function useSlideNavigation(count: number) {
    const [activeIndex, setActiveIndex] = useState(0)
    const [transitioning, setTransitioning] = useState(false)
    const activeRef = useRef(0)
    const locked = useRef(false)
    const trackRef = useRef<HTMLDivElement>(null)
    const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

    const finish = useCallback(() => {
        clearTimeout(timeout.current)
        locked.current = false
        setTransitioning(false)
    }, [])

    useEffect(() => () => clearTimeout(timeout.current), [])

    const choose = useCallback((index: number, interrupt = false) => {
        if ((locked.current && !interrupt) || index < 0 || index >= count || index === activeRef.current) return
        locked.current = true
        setTransitioning(true)
        activeRef.current = index
        setActiveIndex(index)
        clearTimeout(timeout.current)
        const track = trackRef.current
        const duration = track ? getComputedStyle(track).transitionDuration : "0s"
        const seconds = Math.max(...duration.split(",").map((value) => {
            const time = parseFloat(value) || 0
            return value.trim().endsWith("ms") ? time / 1000 : time
        }))
        // transitionend is not fired when reduced motion removes the transition.
        timeout.current = setTimeout(finish, seconds ? seconds * 1000 + 100 : 0)
    }, [count, finish])

    const onTransitionEnd = useCallback((event: TransitionEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget && event.propertyName === "transform") finish()
    }, [finish])

    return {
        activeIndex,
        transitioning,
        trackRef,
        onTransitionEnd,
        previous: () => choose(activeRef.current - 1),
        next: () => choose(activeRef.current + 1),
        choose: (index: number) => choose(index, true),
    }
}
