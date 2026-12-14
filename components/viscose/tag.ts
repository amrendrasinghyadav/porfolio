import * as THREE from "three"

// Adapted from the MIT-licensed Viscose Carousel tag: the shader uses this
// alpha mask to draw ink over the refracted image beneath the glass pill.
export const TAG_WIDTH = 104
export const TAG_HEIGHT = 38

export function createTag() {
    const ratio = Math.min(window.devicePixelRatio, 2) * 2
    const canvas = document.createElement("canvas")
    canvas.width = TAG_WIDTH * ratio
    canvas.height = TAG_HEIGHT * ratio
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Canvas 2D is unavailable")
    context.scale(ratio, ratio)
    context.font = '400 13px "Hero Sans", sans-serif'
    context.textAlign = "center"
    context.textBaseline = "middle"
    context.fillStyle = "white"
    context.fillText("Read more", TAG_WIDTH / 2, TAG_HEIGHT / 2)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.NoColorSpace
    texture.minFilter = texture.magFilter = THREE.LinearFilter
    texture.generateMipmaps = false
    texture.needsUpdate = true
    return texture
}
