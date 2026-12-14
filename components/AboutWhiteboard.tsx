"use client"

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import Image from "next/image"
import styles from "./AboutWhiteboard.module.css"

const PHOTOS = [
    { src: "/about/about-image-1.webp", alt: "Amrendra overlooking a green valley and waterfalls", width: 3072, height: 4096, x: 48, y: 50, rotation: 0 },
    { src: "/about/about-image-2-gallery.webp", alt: "Cloudy mountain landscape with terraced fields and a winding pond", width: 908, height: 1600, x: 18, y: 34, rotation: -5 },
    { src: "/about/about-image-3.webp", alt: "Rolling green hills with a stream running through the valley", width: 512, height: 288, x: 78, y: 30, rotation: 5 },
    { src: "/about/about-image-4.webp", alt: "A designer meme about choosing between rounded and sharp corners", width: 1080, height: 1080, x: 79, y: 73, rotation: -4 },
] as const
const STICKERS = [
    { label: "LinkedIn", x: 35, y: 10, rotation: -3 },
    { label: "Copy email", x: 23, y: 77, rotation: 3 },
] as const
const ITEMS = [...PHOTOS, ...STICKERS]

type Point = { x: number; y: number }
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export default function AboutWhiteboard({ email, linkedinUrl }: { email: string; linkedinUrl: string }) {
    const boardRef = useRef<HTMLDivElement>(null)
    const photoRefs = useRef<(HTMLElement | null)[]>([])
    const drag = useRef<{ index: number; pointerId: number; offsetX: number; offsetY: number; startX: number; startY: number; moved: boolean } | null>(null)
    const suppressClick = useRef(false)
    const [positions, setPositions] = useState<Point[]>(() => ITEMS.map(({ x, y }) => ({ x, y })))
    const [selected, setSelected] = useState<number | null>(null)
    const [order, setOrder] = useState<number[]>([1, 2, 3, 4, 5, 6])
    const [dragging, setDragging] = useState<number | null>(null)
    const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle")

    useEffect(() => {
        if (copyStatus === "idle") return
        const timeout = window.setTimeout(() => setCopyStatus("idle"), 2500)
        return () => window.clearTimeout(timeout)
    }, [copyStatus])

    const constrain = useCallback((index: number, x: number, y: number): Point => {
        const board = boardRef.current
        const photo = photoRefs.current[index]
        if (!board || !photo) return { x, y }
        const angle = ITEMS[index].rotation * Math.PI / 180
        const halfWidth = (Math.abs(Math.cos(angle)) * photo.offsetWidth + Math.abs(Math.sin(angle)) * photo.offsetHeight) / 2
        const halfHeight = (Math.abs(Math.sin(angle)) * photo.offsetWidth + Math.abs(Math.cos(angle)) * photo.offsetHeight) / 2
        const minX = Math.min(50, (halfWidth + 6) / board.clientWidth * 100)
        const minY = Math.min(50, (halfHeight + 6) / board.clientHeight * 100)
        return { x: clamp(x, minX, 100 - minX), y: clamp(y, minY, 100 - minY) }
    }, [])

    useEffect(() => {
        const board = boardRef.current
        if (!board) return
        const observer = new ResizeObserver(() => {
            setPositions((current) => current.map((point, index) => constrain(index, point.x, point.y)))
        })
        observer.observe(board)
        return () => observer.disconnect()
    }, [constrain])

    const select = (index: number) => {
        setSelected(index)
        setOrder((current) => current.map((value, i) => i === index ? Math.max(...current) + 1 : value))
    }

    const onPointerDown = (event: PointerEvent<HTMLElement>, index: number) => {
        if (event.button !== 0) return
        const bounds = event.currentTarget.getBoundingClientRect()
        select(index)
        suppressClick.current = false
        drag.current = { index, pointerId: event.pointerId, offsetX: event.clientX - (bounds.left + bounds.width / 2), offsetY: event.clientY - (bounds.top + bounds.height / 2), startX: event.clientX, startY: event.clientY, moved: false }
        if (index !== PHOTOS.length) event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(index)
    }

    const onPointerMove = (event: PointerEvent<HTMLElement>) => {
        const active = drag.current
        const board = boardRef.current
        if (!active || active.pointerId !== event.pointerId || !board) return
        if (!active.moved && Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 5) return
        if (!active.moved && active.index === PHOTOS.length) event.currentTarget.setPointerCapture(event.pointerId)
        active.moved = true
        const bounds = board.getBoundingClientRect()
        const x = (event.clientX - active.offsetX - bounds.left) / bounds.width * 100
        const y = (event.clientY - active.offsetY - bounds.top) / bounds.height * 100
        setPositions((current) => current.map((point, index) => index === active.index ? constrain(index, x, y) : point))
    }

    const endDrag = (event: PointerEvent<HTMLElement>) => {
        if (drag.current?.pointerId !== event.pointerId) return
        suppressClick.current = drag.current.moved
        drag.current = null
        setDragging(null)
    }

    const onKeyDown = (event: KeyboardEvent<HTMLElement>, index: number) => {
        const direction: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } }
        const delta = direction[event.key]
        const board = boardRef.current
        if (!delta || !board) return
        event.preventDefault()
        if (selected !== index) select(index)
        const step = event.shiftKey ? 24 : 8
        setPositions((current) => current.map((point, i) => i === index ? constrain(i, point.x + delta.x * step / board.clientWidth * 100, point.y + delta.y * step / board.clientHeight * 100) : point))
    }

    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(email)
            setCopyStatus("copied")
        } catch {
            setCopyStatus("failed")
        }
    }

    return (
        <div ref={boardRef} className={styles.board} aria-label="Personal photographs whiteboard" onPointerDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}>
            {PHOTOS.map((photo, index) => (
                <button key={photo.src} ref={(node) => { photoRefs.current[index] = node }} type="button" className={styles.photo} data-photo={index} data-selected={selected === index} data-dragging={dragging === index} aria-label={`${photo.alt}. Drag or use arrow keys to move.`} aria-pressed={selected === index} style={{ left: `${positions[index].x}%`, top: `${positions[index].y}%`, zIndex: order[index], transform: `translate(-50%, -50%) rotate(${photo.rotation}deg)` }} onPointerDown={(event) => onPointerDown(event, index)} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag} onFocus={() => { if (selected !== index) select(index) }} onKeyDown={(event) => onKeyDown(event, index)}>
                    <Image src={photo.src} alt="" width={photo.width} height={photo.height} draggable={false} unoptimized />
                    {selected === index && <span className={styles.handles} aria-hidden="true"><i /><i /><i /><i /></span>}
                </button>
            ))}
            {STICKERS.map((sticker, stickerIndex) => {
                const index = PHOTOS.length + stickerIndex
                const common = {
                    className: styles.sticker,
                    "data-dragging": dragging === index,
                    style: { left: `${positions[index].x}%`, top: `${positions[index].y}%`, zIndex: order[index], transform: `translate(-50%, -50%) rotate(${sticker.rotation}deg)` },
                    onPointerDown: (event: PointerEvent<HTMLElement>) => onPointerDown(event, index),
                    onPointerMove,
                    onPointerUp: endDrag,
                    onPointerCancel: endDrag,
                    onLostPointerCapture: endDrag,
                    onFocus: () => { if (selected !== index) select(index) },
                    onKeyDown: (event: KeyboardEvent<HTMLElement>) => onKeyDown(event, index),
                }
                return stickerIndex === 0 ? (
                    <a key={sticker.label} {...common} data-kind="linkedin" ref={(node) => { photoRefs.current[index] = node }} href={linkedinUrl} target="_blank" rel="noopener noreferrer" draggable={false} onPointerLeave={() => { if (drag.current?.index === index && !drag.current.moved) { drag.current = null; setDragging(null) } }} onClick={(event) => { if (suppressClick.current && event.detail !== 0) event.preventDefault(); suppressClick.current = false }}>
                        <span className={styles.linkedinMark} aria-hidden="true">in</span>
                        <span className={styles.linkedinLabel}>LinkedIn</span>
                    </a>
                ) : (
                    <button key={sticker.label} {...common} data-kind="email" ref={(node) => { photoRefs.current[index] = node }} type="button" onClick={(event) => { if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return } suppressClick.current = false; void copyEmail() }} aria-live="polite">
                        <span className={styles.emailIcon} aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
                        </span>
                        <span className={styles.emailLabel}>{copyStatus === "copied" ? "Copied!" : copyStatus === "failed" ? "Copy failed" : sticker.label}</span>
                    </button>
                )
            })}
        </div>
    )
}
