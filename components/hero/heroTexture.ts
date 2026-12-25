import { characterBounds, paintScramble, revealRuns } from "./headlineRevealState"

function drawRun(context: CanvasRenderingContext2D, run: HTMLElement, scene: DOMRect) {
    const [text, baseline] = Array.from(run.children)
    const node = text?.firstChild
    if (!text || !baseline) return

    const style = getComputedStyle(text)
    const range = document.createRange()
    range.selectNodeContents(text)
    const bounds = range.getBoundingClientRect()
    const x = bounds.left - scene.left
    const y = baseline.getBoundingClientRect().top - scene.top

    const reveal = revealRuns.get(text)
    context.fillStyle = reveal?.color ?? style.color
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    context.fontKerning = "normal"
    context.textAlign = "left"
    context.textBaseline = "alphabetic"

    if (!(node instanceof Text)) return

    context.save()
    if (reveal && reveal.resolved < reveal.characters.length) {
        const edge = reveal.resolved ? characterBounds(node, reveal.characters[reveal.resolved - 1]).right - scene.left : x
        context.beginPath()
        context.rect(0, 0, Math.max(0, edge), scene.height)
        context.clip()
    }

    if (typeof context.letterSpacing === "string") {
        context.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing
        context.fillText(node.data, x, y)
    } else {
        // Use DOM glyph positions when canvas letter spacing is unavailable.
        let offset = 0
        for (const character of node.data) {
            range.setStart(node, offset)
            offset += character.length
            range.setEnd(node, offset)
            context.fillText(character, range.getBoundingClientRect().left - scene.left, y)
        }
    }
    context.restore()
    if (reveal) paintScramble(context, text, baseline, scene, reveal)
}

export function paintHeroTexture(
    source: HTMLCanvasElement,
    scene: HTMLElement,
    bounds: DOMRect,
    image: HTMLImageElement | null,
    maxSize: number,
) {
    const { width, height } = bounds
    if (!width || !height) return false

    const scale = Math.min(2, window.devicePixelRatio || 1, maxSize / width, maxSize / height,
        Math.sqrt(4_000_000 / (width * height)))
    source.width = Math.max(1, Math.floor(width * scale))
    source.height = Math.max(1, Math.floor(height * scale))
    const context = source.getContext("2d", { alpha: false })
    if (!context) return false

    context.setTransform(source.width / width, 0, 0, source.height / height, 0, 0)
    context.fillStyle = getComputedStyle(scene).backgroundColor
    context.fillRect(0, 0, width, height)
    if (image?.complete && image.naturalWidth) context.drawImage(image, 0, 0, width, height)

    const runs = scene.querySelectorAll<HTMLElement>("[data-glass-text]")
    if (!runs.length) return false
    for (const run of runs) drawRun(context, run, bounds)
    return true
}
