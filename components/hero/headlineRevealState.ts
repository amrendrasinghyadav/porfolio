export type RevealCharacter = {
    start: number
    end: number
}

export type RevealRun = {
    characters: RevealCharacter[]
    resolved: number
    scrambling: Map<number, string>
    color: string
}

export const revealRuns = new WeakMap<Element, RevealRun>()
export const REVEAL_COMPLETE_EVENT = "hero-reveal-complete"

const FALLBACK_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#*/+%?!:|."

export function characterBounds(node: Text, character: RevealCharacter) {
    const range = document.createRange()
    range.setStart(node, character.start)
    range.setEnd(node, character.end)
    return range.getBoundingClientRect()
}

export function paintScramble(
    context: CanvasRenderingContext2D,
    text: Element,
    baseline: Element,
    scene: DOMRect,
    state: RevealRun,
) {
    const node = text.firstChild
    if (!(node instanceof Text)) return
    const style = getComputedStyle(text)
    context.save()
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    context.fillStyle = state.color
    context.textBaseline = "alphabetic"
    context.textAlign = "left"
    context.fontKerning = "normal"
    if (typeof context.letterSpacing === "string") context.letterSpacing = "0px"
    const y = baseline.getBoundingClientRect().top - scene.top
    for (const [index, value] of state.scrambling) {
        const character = state.characters[index]
        const bounds = characterBounds(node, character)
        let left = bounds.left
        let right = bounds.right
        const previous = state.characters[index - 1]
        const next = state.characters[index + 1]
        if (previous?.end === character.start) {
            const previousRight = characterBounds(node, previous).right
            if (previousRight > left) left = (left + previousRight) / 2
        }
        if (next?.start === character.end) {
            const nextLeft = characterBounds(node, next).left
            if (nextLeft < right) right = (right + nextLeft) / 2
        }

        const availableWidth = Math.max(0, right - left - 2)
        const candidates = [...new Set([value, ...FALLBACK_GLYPHS])]
        const compatible = candidates.flatMap((glyph) => {
            const metrics = context.measureText(glyph)
            const width = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight
            return width > 0 && width <= availableWidth ? [{ glyph, metrics, width }] : []
        })
        if (!compatible.length) continue

        const choice = compatible.find((candidate) => candidate.glyph === value)
            ?? compatible[value.charCodeAt(0) % compatible.length]
        const x = left - scene.left + (right - left - choice.width) / 2 + choice.metrics.actualBoundingBoxLeft
        context.fillText(choice.glyph, x, y)
    }
    context.restore()
}
