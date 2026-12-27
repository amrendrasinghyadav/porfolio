type SoundKind = "flap" | "key"

/** Create short mechanical transients locally; no network requests or audio assets are needed. */
export function createAboutInteractionSound() {
    let context: AudioContext | null = null
    let buffers: Record<SoundKind, AudioBuffer[]> | null = null
    let unavailable = false

    const prepare = () => {
        if (unavailable) return
        try {
            if (!context) {
                const AudioContextClass = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
                if (!AudioContextClass) { unavailable = true; return }
                context = new AudioContextClass()
                const makeBuffer = (kind: SoundKind, variation: number) => {
                    const duration = kind === "flap" ? 0.023 : 0.018
                    const buffer = context!.createBuffer(1, Math.ceil(context!.sampleRate * duration), context!.sampleRate)
                    const samples = buffer.getChannelData(0)
                    const frequency = (kind === "flap" ? 520 : 1250) * (1 + variation * 0.07)
                    for (let i = 0; i < samples.length; i++) {
                        const time = i / context!.sampleRate
                        const envelope = Math.exp(-time * (kind === "flap" ? 190 : 260))
                        const noise = Math.random() * 2 - 1
                        samples[i] = (noise * 0.32 + Math.sin(2 * Math.PI * frequency * time) * 0.22) * envelope
                    }
                    return buffer
                }
                buffers = {
                    flap: Array.from({ length: 3 }, (_, i) => makeBuffer("flap", i)),
                    key: Array.from({ length: 4 }, (_, i) => makeBuffer("key", i)),
                }
            }
            if (context.state === "suspended") void context.resume().catch(() => {})
        } catch {
            unavailable = true
        }
    }

    return {
        prepare,
        tick(kind: SoundKind, index: number) {
            try {
                if (!context || context.state !== "running" || !buffers) return
                const source = context.createBufferSource()
                const gain = context.createGain()
                source.buffer = buffers[kind][index % buffers[kind].length]
                gain.gain.value = kind === "flap" ? 0.055 : 0.035 + (index % 3) * 0.004
                source.connect(gain).connect(context.destination)
                source.onended = () => { source.disconnect(); gain.disconnect() }
                source.start()
            } catch {
                // Audio must never interrupt the visual interaction.
            }
        },
        close() {
            if (context && context.state !== "closed") void context.close().catch(() => {})
            context = null
            buffers = null
        },
    }
}
