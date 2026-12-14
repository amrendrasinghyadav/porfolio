export const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value))

type Color = readonly [red: number, green: number, blue: number, opacity: number]

function readColor(style: CSSStyleDeclaration, token: string, fallback: Color): Color {
    const value = style.getPropertyValue(token).trim()
    if (!/^rgba?\(/i.test(value)) return fallback
    const channels = value.match(/\d*\.?\d+/g)?.map(Number)
    if (!channels || channels.length < 3) return fallback

    const [red, green, blue, opacity = 1] = channels
    return [clamp(red / 255, 0, 1), clamp(green / 255, 0, 1), clamp(blue / 255, 0, 1), clamp(opacity, 0, 1)]
}

const vertexShader = `
attribute vec2 pos;
varying vec2 vUv;
void main() {
    vUv = vec2(pos.x * 0.5 + 0.5, 0.5 - pos.y * 0.5);
    gl_Position = vec4(pos, 0.0, 1.0);
}
`

// Adapted from Bencho's Glass Bubble, © 2026 Lorenzo Cabra. See BENCHO-LICENSE.txt.
const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D tex;
uniform vec2 res;
uniform vec2 center;
uniform vec2 radii;
uniform vec2 axis;
uniform float bend;
uniform float fringe;
uniform float magnification;
uniform float aa;
uniform vec4 highlightColor;
uniform vec4 shadowColor;
uniform vec4 edgeColor;
varying vec2 vUv;

/* Bencho's rounded-box distance is circular with equal radii. During
   movement its long axis tracks the velocity, producing a rounded capsule. */
float sdf(vec2 p) {
    vec2 delta = p - center;
    vec2 across = vec2(-axis.y, axis.x);
    vec2 local = vec2(dot(delta, axis), dot(delta, across));
    float r = min(radii.x, radii.y);
    vec2 q = abs(local) - radii + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec3 read(vec2 p) {
    return texture2D(tex, clamp(p / res, 0.0, 1.0)).rgb;
}

void main() {
    vec2 p = vUv * res;
    float d = sdf(p);
    // A soft, slightly downward cast shadow. Elsewhere the DOM shows through.
    float sh = (1.0 - smoothstep(-3.0, 16.0, sdf(p - vec2(0.0, 5.0)))) * shadowColor.a;
    vec4 shadow = vec4(shadowColor.rgb * sh, sh);
    if (d >= aa) {
        gl_FragColor = shadow;
        return;
    }

    float e = 1.2;
    vec2 gradient = vec2(sdf(p + vec2(e, 0.0)) - sdf(p - vec2(e, 0.0)),
                         sdf(p + vec2(0.0, e)) - sdf(p - vec2(0.0, e)));
    vec2 n = gradient / max(length(gradient), 0.0001);
    /* The bending band scales with the lens, so a big one is
       still a lens and a small one is not all rim. */
    float bevel = min(radii.y, max(22.0, radii.y * 0.36));
    float depth = max(-d, 0.0);
    float edge = pow(1.0 - clamp(depth / bevel, 0.0, 1.0), 2.4);

    /* Near the edge, sample further out along the surface normal.
       The middle only magnifies. */
    vec2 mag = center + (p - center) / magnification;
    vec2 off = n * edge * bevel * 1.1 * bend;
    vec2 q = mag + off;
    // Dispersion has its own falloff so it reaches into the bevel without changing the bend.
    float dispersion = pow(1.0 - smoothstep(0.0, bevel * 1.35, depth), 1.4);
    vec2 split = n * (0.9 * bevel * fringe * dispersion);
    vec3 redRay = read(q + split * 0.85);
    vec3 greenRay = read(q);
    vec3 blueRay = read(q - split * 1.15);

    // Cobalt and ivory both carry a strong blue signal. Deepen blue absorption
    // where the rays straddle a letter edge so the warm spectrum can show through.
    float blueInk = max(blueRay.b - max(blueRay.r, blueRay.g), 0.0);
    float edgeContrast = abs(redRay.g - blueRay.g);
    vec3 glass = vec3(redRay.r, greenRay.g, blueRay.b - blueInk * edgeContrast * 0.95);

    /* A thin lit band just inside the edge, bright where it faces
       up-left, with a weaker reflected catch on the far side. */
    vec2 L = normalize(vec2(-0.55, -0.85));
    float lit = max(dot(n, L), 0.0);
    float far = max(dot(n, -L), 0.0);
    float rimWidth = clamp(radii.y * 0.036, 2.0, 6.0);
    float rim = smoothstep(0.0, 1.0, depth) * (1.0 - smoothstep(1.0, rimWidth, depth));
    float falloff = (depth - rimWidth) / (rimWidth * 0.72);
    float shoulder = exp(-falloff * falloff);
    float bevelShade = edgeColor.a * (edge * 0.24 + shoulder * (0.26 + far * 0.40));
    glass = mix(glass, edgeColor.rgb, bevelShade);
    float light = rim * (0.14 + 0.55 * lit + 0.13 * far) + edge * lit * 0.025;
    glass = mix(glass, highlightColor.rgb, light * highlightColor.a);

    // Premultiplied output. The opaque interior replaces the original text pixels.
    float a = 1.0 - smoothstep(-aa, aa, d);
    gl_FragColor = vec4(clamp(glass, 0.0, 1.0) * a, a) + shadow * (1.0 - a);
}
`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
    gl.deleteShader(shader)
    return null
}

export function createGlassRenderer(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        powerPreference: "low-power",
    })
    if (!gl) return null

    const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader)
    const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader)
    const program = vertex && fragment ? gl.createProgram() : null
    if (program && vertex && fragment) {
        gl.attachShader(program, vertex)
        gl.attachShader(program, fragment)
        gl.linkProgram(program)
    }
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)

    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
        if (program) gl.deleteProgram(program)
        return null
    }

    const buffer = gl.createBuffer()
    const texture = gl.createTexture()
    const dispose = () => {
        gl.deleteTexture(texture)
        gl.deleteBuffer(buffer)
        gl.deleteProgram(program)
    }
    if (!buffer || !texture) {
        dispose()
        return null
    }

    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const attribute = gl.getAttribLocation(program, "pos")
    gl.enableVertexAttribArray(attribute)
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0)

    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

    const uniforms = {
        resolution: gl.getUniformLocation(program, "res"),
        center: gl.getUniformLocation(program, "center"),
        radii: gl.getUniformLocation(program, "radii"),
        axis: gl.getUniformLocation(program, "axis"),
        bend: gl.getUniformLocation(program, "bend"),
        fringe: gl.getUniformLocation(program, "fringe"),
        magnification: gl.getUniformLocation(program, "magnification"),
        aa: gl.getUniformLocation(program, "aa"),
        highlight: gl.getUniformLocation(program, "highlightColor"),
        shadow: gl.getUniformLocation(program, "shadowColor"),
        edge: gl.getUniformLocation(program, "edgeColor"),
    }

    return {
        maxSize: Math.min(
            gl.getParameter(gl.MAX_TEXTURE_SIZE),
            ...gl.getParameter(gl.MAX_VIEWPORT_DIMS),
        ),
        upload(source: HTMLCanvasElement) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
            return gl.getError() === gl.NO_ERROR
        },
        setPalette(style: CSSStyleDeclaration) {
            gl.uniform4f(uniforms.highlight, ...readColor(style, "--hero-glass-highlight", [1, 1, 1, 0.85]))
            gl.uniform4f(uniforms.shadow, ...readColor(style, "--hero-glass-shadow", [0, 0, 0, 0.08]))
            gl.uniform4f(uniforms.edge, ...readColor(style, "--hero-glass-edge", [0, 0, 0, 0.12]))
        },
        draw(
            width: number, height: number,
            lens: { x: number; y: number; major: number; minor: number; ax: number; ay: number },
            optics: { bend: number; fringe: number; magnification: number },
        ) {
            if (gl.isContextLost()) return false

            const scaleX = canvas.width / width
            const scaleY = canvas.height / height
            const pad = lens.major + 25
            const left = Math.max(0, Math.floor((lens.x - pad) * scaleX))
            const right = Math.min(canvas.width, Math.ceil((lens.x + pad) * scaleX))
            const bottom = Math.max(0, Math.floor((height - lens.y - pad) * scaleY))
            const top = Math.min(canvas.height, Math.ceil((height - lens.y + pad) * scaleY))

            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.disable(gl.SCISSOR_TEST)
            gl.clear(gl.COLOR_BUFFER_BIT)
            // Shade only the lens and its shadow, even on very wide hero canvases.
            gl.enable(gl.SCISSOR_TEST)
            gl.scissor(left, bottom, right - left, top - bottom)

            gl.uniform2f(uniforms.resolution, width, height)
            gl.uniform2f(uniforms.center, lens.x, lens.y)
            gl.uniform2f(uniforms.radii, lens.major, lens.minor)
            gl.uniform2f(uniforms.axis, lens.ax, lens.ay)
            gl.uniform1f(uniforms.bend, optics.bend)
            gl.uniform1f(uniforms.fringe, optics.fringe)
            gl.uniform1f(uniforms.magnification, optics.magnification)
            gl.uniform1f(uniforms.aa, 0.7 / Math.min(scaleX, scaleY))
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            return true
        },
        dispose,
    }
}
