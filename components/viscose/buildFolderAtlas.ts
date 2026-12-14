import * as THREE from "three"

// Existing case-study assets, in the carousel's display order.
export const THUMBNAILS = [
    "/projects/accolade-unit-turns-centered.webp",
    "/projects/accolade-connected-communities-centered.webp",
    "/projects/accolade-call-center-centered.webp",
    "/projects/project-4-thumbnail.webp",
] as const

const width = 1008
const height = 672
const gutter = 4
// Default frame duration for the original GIFs and video texture updates.
const FRAME_DURATION_MS = 80
const ANIMATIONS = [
    "/projects/accolade-unit-turns-centered.gif",
    "/projects/accolade-connected-communities-centered.gif",
    "/projects/accolade-call-center-centered.gif",
    null,
] as const

type GifDecoder = {
    tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null }
    decode(options: { frameIndex: number }): Promise<{ image: VideoFrame }>
    close(): void
}
type GifDecoderConstructor = {
    new(options: { data: ArrayBuffer; type: string }): GifDecoder
    isTypeSupported(type: string): Promise<boolean>
}

export async function buildFolderAtlas(onFrame: () => void) {
    const images = await Promise.all(THUMBNAILS.map(src => new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image()
        image.onload = () => resolve(image)
        image.onerror = () => reject(new Error(`Could not load carousel image: ${src}`))
        image.src = src
    })))
    const sheet = document.createElement("canvas")
    sheet.width = (width + gutter * 2) * 2
    sheet.height = (height + gutter * 2) * 2
    const context = sheet.getContext("2d")
    if (!context) throw new Error("Canvas 2D is unavailable")
    const draw = (image: CanvasImageSource, imageWidth: number, imageHeight: number, index: number) => {
        const x = (index % 2) * (width + gutter * 2) + gutter
        const y = Math.floor(index / 2) * (height + gutter * 2) + gutter
        const scale = Math.max(width / imageWidth, height / imageHeight)
        const w = imageWidth * scale
        const h = imageHeight * scale
        context.clearRect(x, y, width, height)
        context.save()
        context.beginPath()
        context.roundRect(x, y, width, height, 36)
        context.clip()
        context.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h)
        context.restore()
    }
    images.forEach((image, index) => draw(image, image.naturalWidth, image.naturalHeight, index))
    const texture = new THREE.CanvasTexture(sheet)
    texture.flipY = false
    texture.colorSpace = THREE.NoColorSpace
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
    texture.minFilter = texture.magFilter = THREE.LinearFilter
    texture.generateMipmaps = false
    texture.premultiplyAlpha = false
    texture.needsUpdate = true
    let disposed = false
    type Playback = { cancelled: boolean; abort: AbortController; timer: number | null; decoder: GifDecoder | null; video: HTMLVideoElement | null }
    const active = new Map<number, Playback>()
    const unavailable = new Set<number>()
    const paint = (source: CanvasImageSource, sourceWidth: number, sourceHeight: number, index: number) => {
        draw(source, sourceWidth, sourceHeight, index)
        texture.needsUpdate = true
        onFrame()
    }
    const stop = (index: number) => {
        const playback = active.get(index)
        if (!playback) return
        active.delete(index)
        playback.cancelled = true
        playback.abort.abort()
        if (playback.timer !== null) window.clearTimeout(playback.timer)
        playback.decoder?.close()
        if (playback.video) { playback.video.pause(); playback.video.removeAttribute("src"); playback.video.load() }
    }
    const start = (index: number, src: string) => {
        const playback: Playback = { cancelled: false, abort: new AbortController(), timer: null, decoder: null, video: null }
        active.set(index, playback)
        const run = async () => {
            const Decoder = (window as Window & { ImageDecoder?: GifDecoderConstructor }).ImageDecoder
            try {
                if (Decoder && await Decoder.isTypeSupported("image/gif")) {
                    const response = await fetch(src, { signal: playback.abort.signal })
                    if (!response.ok) throw new Error("Could not load GIF")
                    const data = await response.arrayBuffer()
                    if (playback.cancelled) return
                    const decoder = new Decoder({ data, type: "image/gif" })
                    playback.decoder = decoder
                    await decoder.tracks.ready
                    if (playback.cancelled) return
                    const count = decoder.tracks.selectedTrack?.frameCount ?? 0
                    if (!count) throw new Error("GIF has no frames")
                    const started = performance.now()
                    let frameIndex = 0
                    let nextFrameAt = started
                    const next = async () => {
                        if (playback.cancelled) return
                        try {
                            const currentFrame = index === 0 ? frameIndex : Math.floor((performance.now() - started) / FRAME_DURATION_MS) % count
                            const { image } = await decoder.decode({ frameIndex: currentFrame })
                            if (!playback.cancelled) paint(image, image.displayWidth, image.displayHeight, index)
                            const duration = image.duration ? image.duration / 1000 : FRAME_DURATION_MS
                            image.close()
                            if (index === 0) {
                                frameIndex = (frameIndex + 1) % count
                                nextFrameAt += duration
                            }
                            if (!playback.cancelled) playback.timer = window.setTimeout(next, index === 0 ? Math.max(0, nextFrameAt - performance.now()) : FRAME_DURATION_MS)
                        } catch { if (!playback.cancelled) { unavailable.add(index); stop(index) } }
                    }
                    void next()
                    return
                }
            } catch {
                if (playback.cancelled) return
                playback.decoder?.close()
                playback.decoder = null
            }
            if (playback.cancelled) return
            // The original site already shipped matching, same-timing MP4s.
            const video = document.createElement("video")
            playback.video = video
            video.muted = true
            video.loop = true
            video.playsInline = true
            video.src = src.replace(/\.gif$/i, ".mp4")
            try {
                await video.play()
                if (playback.cancelled) return
                const next = () => {
                    if (playback.cancelled) return
                    if (video.readyState >= 2 && video.videoWidth) paint(video, video.videoWidth, video.videoHeight, index)
                    playback.timer = window.setTimeout(next, FRAME_DURATION_MS)
                }
                next()
            } catch { if (!playback.cancelled) { unavailable.add(index); stop(index) } }
        }
        void run()
    }
    const setVisible = (indices: readonly number[]) => {
        if (disposed) return
        const next = new Set(indices.filter((index) => ANIMATIONS[index] && !unavailable.has(index)))
        active.forEach((_, index) => { if (!next.has(index)) stop(index) })
        next.forEach((index) => {
            const src = ANIMATIONS[index]
            if (src && !active.has(index)) start(index, src)
        })
    }
    const dispose = () => {
        disposed = true
        active.forEach((_, index) => stop(index))
        texture.dispose()
    }
    return { texture, setVisible, dispose }
}
