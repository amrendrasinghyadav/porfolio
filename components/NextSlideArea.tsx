"use client"

import { type MouseEvent, type ReactNode } from "react"

type NextSlideAreaProps = {
    children: ReactNode
    className: string
    onPrevious: () => void
    onNext: () => void
}

export default function NextSlideArea({
    children,
    className,
    onPrevious,
    onNext,
}: NextSlideAreaProps) {
    const handleClick = (event: MouseEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement

        if (target.closest("a, button, input, select, textarea")) return

        const bounds = event.currentTarget.getBoundingClientRect()

        if (event.clientX - bounds.left < bounds.width / 2) {
            onPrevious()
            return
        }

        onNext()
    }

    return (
        <div className={`${className} slide-next-area`} onClick={handleClick}>
            {children}
        </div>
    )
}
