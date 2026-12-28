/**
 * Physically-modelled kitchen foley.
 *
 * Everything is synthesised from noise + damped resonant modes + bubble
 * acoustics, the way real foley behaves — no melodic beeps or chimes.
 *  - Impacts (knife on wood, porcelain, eggshell): modal synthesis.
 *  - Liquids (simmer, pour, splash): Minnaert bubble model with rising pitch.
 *  - Frying: Poisson-distributed crackles over a band-limited hiss.
 *  - Crinkly things (foil, paper, ice): granular micro-crackles.
 */

type Arr = Float32Array<ArrayBuffer>

const rand = (a: number, b: number) => a + Math.random() * (b - a)

class Biquad {
  private b0 = 0
  private b1 = 0
  private b2 = 0
  private a1 = 0
  private a2 = 0
  private x1 = 0
  private x2 = 0
  private y1 = 0
  private y2 = 0
  private type: 'lp' | 'hp' | 'bp'
  private sr: number
  constructor(type: 'lp' | 'hp' | 'bp', freq: number, q: number, sr: number) {
    this.type = type
    this.sr = sr
    this.set(freq, q)
  }
  set(freq: number, q: number) {
    const w0 = (2 * Math.PI * Math.min(freq, this.sr * 0.45)) / this.sr
    const cs = Math.cos(w0)
    const alpha = Math.sin(w0) / (2 * q)
    let b0: number, b1: number, b2: number
    if (this.type === 'lp') {
      b0 = (1 - cs) / 2
      b1 = 1 - cs
      b2 = (1 - cs) / 2
    } else if (this.type === 'hp') {
      b0 = (1 + cs) / 2
      b1 = -(1 + cs)
      b2 = (1 + cs) / 2
    } else {
      b0 = alpha
      b1 = 0
      b2 = -alpha
    }
    const a0 = 1 + alpha
    this.b0 = b0 / a0
    this.b1 = b1 / a0
    this.b2 = b2 / a0
    this.a1 = (-2 * cs) / a0
    this.a2 = (1 - alpha) / a0
  }
  run(x: number) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

function filt(buf: Arr, sr: number, type: 'lp' | 'hp' | 'bp', f: number, q = 0.707) {
  const b = new Biquad(type, f, q, sr)
  for (let i = 0; i < buf.length; i++) buf[i] = b.run(buf[i])
  return buf
}

/** Damped resonant mode — the building block of every impact sound. */
function mode(buf: Arr, sr: number, t0: number, freq: number, tau: number, amp: number) {
  const start = Math.floor(t0 * sr)
  const len = Math.min(buf.length - start, Math.floor(tau * 7 * sr))
  const phase = Math.random() * Math.PI * 2
  for (let i = 0; i < len; i++) {
    const t = i / sr
    buf[start + i] += amp * Math.exp(-t / tau) * Math.sin(2 * Math.PI * freq * t + phase)
  }
}

/** Minnaert bubble: exponentially decaying sine whose pitch rises as it surfaces. */
function bubble(buf: Arr, sr: number, t0: number, f0: number, tau: number, amp: number, rise = 3.2) {
  const start = Math.floor(t0 * sr)
  const len = Math.min(buf.length - start, Math.floor(tau * 6 * sr))
  let ph = 0
  for (let i = 0; i < len; i++) {
    const t = i / sr
    const f = f0 * (1 + rise * t)
    ph += (2 * Math.PI * f) / sr
    const env = Math.exp(-t / tau) * Math.min(1, t * sr / 12)
    buf[start + i] += amp * env * Math.sin(ph)
  }
}

/** Short noise burst with exponential decay, optionally filtered separately. */
function noiseBurst(dur: number, sr: number, attack: number, decay: number, amp: number): Arr {
  const n = Math.max(1, Math.floor(dur * sr))
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / sr
    const env = t < attack ? t / attack : Math.exp(-(t - attack) / decay)
    out[i] = (Math.random() * 2 - 1) * env * amp
  }
  return out
}

function mixIn(dst: Arr, src: Arr, sr: number, t0: number, gain = 1) {
  const s = Math.floor(t0 * sr)
  for (let i = 0; i < src.length && s + i < dst.length; i++) dst[s + i] += src[i] * gain
}

/** Granular crackle: Poisson impulses, each a tiny filtered click. */
function crackles(
  buf: Arr,
  sr: number,
  t0: number,
  dur: number,
  rate: number,
  amp: number,
  shape: (t: number) => number = () => 1,
) {
  const count = Math.floor(rate * dur)
  for (let k = 0; k < count; k++) {
    const t = t0 + Math.random() * dur
    const i0 = Math.floor(t * sr)
    const a = amp * shape((t - t0) / dur) * Math.pow(Math.random(), 2.2)
    const len = 2 + Math.floor(Math.random() * 6)
    for (let j = 0; j < len && i0 + j < buf.length; j++) {
      buf[i0 + j] += a * (Math.random() * 2 - 1) * (1 - j / len)
    }
  }
}

/** Smooth random LFO (sum of incommensurate sines). */
function lfo(t: number, seed: number, speed = 1) {
  return (
    0.5 +
    0.25 * Math.sin(t * 2.1 * speed + seed) +
    0.15 * Math.sin(t * 5.3 * speed + seed * 2.7) +
    0.1 * Math.sin(t * 11.7 * speed + seed * 1.3)
  )
}

function normalize(buf: Arr, peak: number) {
  let m = 0
  for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i]))
  if (m > 0) {
    const k = peak / m
    for (let i = 0; i < buf.length; i++) buf[i] *= k
  }
  return buf
}

/** Make a buffer loop seamlessly by crossfading its tail into its head. */
function seamless(buf: Arr, sr: number, fade = 0.25) {
  const n = Math.floor(fade * sr)
  const out = new Float32Array(buf.length - n)
  for (let i = 0; i < out.length; i++) out[i] = buf[i]
  for (let i = 0; i < n; i++) {
    const k = i / n
    out[i] = buf[i] * k + buf[out.length + i] * (1 - k)
  }
  return out
}

export type LoopName = 'sizzle' | 'bubbles' | 'pour' | 'thickPour' | 'powder' | 'swish' | 'whisk' | 'scrape' | 'flame'

interface LoopHandle {
  src: AudioBufferSourceNode
  gain: GainNode
}

class SoundEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private loops = new Map<LoopName, LoopHandle>()
  private loopBuffers = new Map<LoopName, AudioBuffer>()
  private _muted = false

  get muted() {
    return this._muted
  }
  set muted(v: boolean) {
    this._muted = v
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v ? 0 : 0.9, this.ctx.currentTime, 0.05)
  }

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      this.ctx = new AC()
      const comp = this.ctx.createDynamicsCompressor()
      comp.threshold.value = -16
      comp.ratio.value = 3
      comp.attack.value = 0.004
      comp.release.value = 0.2
      this.master = this.ctx.createGain()
      this.master.gain.value = this._muted ? 0 : 0.9
      this.master.connect(comp).connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  unlock() {
    this.ensure()
  }

  /** Render a one-shot with a synthesis callback and play it. */
  private shot(dur: number, synth: (buf: Arr, sr: number) => void, gain = 1, pan = 0) {
    if (this._muted) return
    const ctx = this.ensure()
    if (!ctx || !this.master) return
    const sr = ctx.sampleRate
    const data = new Float32Array(Math.floor(dur * sr))
    synth(data, sr)
    const buf = ctx.createBuffer(1, data.length, sr)
    buf.copyToChannel(data, 0)
    const src = ctx.createBufferSource()
    src.buffer = buf
    const g = ctx.createGain()
    g.gain.value = gain
    const p = ctx.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan + rand(-0.12, 0.12)))
    src.connect(g).connect(p).connect(this.master)
    src.start()
  }

  // ───────────────────────── UI ─────────────────────────

  /** Soft finger tap on a paper card. */
  tap() {
    this.shot(0.06, (b, sr) => {
      const n = noiseBurst(0.04, sr, 0.0008, 0.006, 1)
      filt(n, sr, 'bp', rand(1800, 2600), 0.9)
      mixIn(b, n, sr, 0)
      mode(b, sr, 0, rand(900, 1100), 0.008, 0.25)
      normalize(b, 0.12)
    })
  }

  /** Wooden spoon tapped on a pot rim — marks a finished step. */
  tok() {
    this.shot(0.25, (b, sr) => {
      mode(b, sr, 0, rand(480, 540), 0.035, 1)
      mode(b, sr, 0, rand(1250, 1400), 0.018, 0.45)
      mode(b, sr, 0, rand(2700, 3000), 0.008, 0.2)
      const n = noiseBurst(0.02, sr, 0.0005, 0.004, 0.6)
      filt(n, sr, 'bp', 2000, 0.8)
      mixIn(b, n, sr, 0)
      normalize(b, 0.22)
    })
  }

  // ─────────────────────── Prep ────────────────────────

  /** Knife through food into a wooden board. */
  chop(kind: 'veg' | 'meat' | 'garlic' = 'veg') {
    this.shot(0.22, (b, sr) => {
      // board body
      const k = kind === 'meat' ? 0.85 : 1
      mode(b, sr, 0.004, rand(170, 210) * k, 0.045, 1)
      mode(b, sr, 0.004, rand(390, 430) * k, 0.03, 0.55)
      mode(b, sr, 0.004, rand(760, 820), 0.02, 0.3)
      mode(b, sr, 0.004, rand(1450, 1600), 0.012, 0.18)
      const thud = noiseBurst(0.06, sr, 0.001, 0.012, 0.9)
      filt(thud, sr, 'lp', 450)
      mixIn(b, thud, sr, 0.004)
      if (kind === 'meat') {
        const wet = noiseBurst(0.08, sr, 0.002, 0.025, 0.55)
        filt(wet, sr, 'lp', 700)
        mixIn(b, wet, sr, 0)
      } else {
        // crisp vegetable fibres snapping just before the board
        const crunch = new Float32Array(Math.floor(0.05 * sr))
        crackles(crunch, sr, 0, 0.035, kind === 'garlic' ? 500 : 900, 1, (t) => 1 - t)
        filt(crunch, sr, 'hp', 1800)
        filt(crunch, sr, 'bp', rand(3500, 5000), 0.7)
        mixIn(b, crunch, sr, 0, kind === 'garlic' ? 0.5 : 0.9)
      }
      normalize(b, 0.5)
    })
  }

  /** Porcelain tapped — garnishes landing on a plate. */
  clink() {
    this.shot(0.4, (b, sr) => {
      const s = rand(0.94, 1.06)
      mode(b, sr, 0, 2350 * s, 0.11, 0.5)
      mode(b, sr, 0, 3640 * s, 0.075, 0.34)
      mode(b, sr, 0, 5870 * s, 0.045, 0.22)
      mode(b, sr, 0, 8150 * s, 0.025, 0.12)
      const n = noiseBurst(0.01, sr, 0.0003, 0.002, 0.5)
      filt(n, sr, 'hp', 3000)
      mixIn(b, n, sr, 0)
      normalize(b, 0.14)
    })
  }

  /** Something soft set down on wood or a plate. */
  thud(size = 1) {
    this.shot(0.18, (b, sr) => {
      mode(b, sr, 0, rand(180, 240) / size, 0.03, 1)
      mode(b, sr, 0, rand(520, 640) / size, 0.015, 0.35)
      const n = noiseBurst(0.06, sr, 0.001, 0.014, 0.7)
      filt(n, sr, 'lp', 900)
      mixIn(b, n, sr, 0)
      normalize(b, 0.28)
    })
  }

  /** Ingredient dropping into liquid: splash + a couple of bubbles. */
  splash(size = 1) {
    this.shot(0.5, (b, sr) => {
      const n = noiseBurst(0.22, sr, 0.003, 0.06 * size, 1)
      filt(n, sr, 'bp', rand(900, 1500) / Math.sqrt(size), 0.8)
      mixIn(b, n, sr, 0)
      bubble(b, sr, 0.01, rand(260, 420) / size, 0.06, 0.9, 2.5)
      bubble(b, sr, 0.05, rand(500, 800) / size, 0.035, 0.45)
      for (let i = 0; i < 6; i++) bubble(b, sr, rand(0.05, 0.3), rand(1400, 3200), rand(0.008, 0.02), rand(0.05, 0.14), 6)
      normalize(b, 0.42)
    })
  }

  /** Sudden burst of sizzle when something wet hits hot oil. */
  sizzleBurst(amount = 1) {
    this.shot(0.9, (b, sr) => {
      crackles(b, sr, 0, 0.85, 2600 * amount, 1, (t) => Math.exp(-t * 3.2))
      const hiss = noiseBurst(0.85, sr, 0.01, 0.28, 0.25)
      filt(hiss, sr, 'hp', 3500)
      mixIn(b, hiss, sr, 0)
      filt(b, sr, 'hp', 1500)
      normalize(b, 0.38)
    })
  }

  /** Egg knocked against a rim. */
  crack(final = false) {
    this.shot(final ? 0.7 : 0.2, (b, sr) => {
      const t = noiseBurst(0.004, sr, 0.0002, 0.001, 1)
      mixIn(b, t, sr, 0)
      mode(b, sr, 0, rand(2600, 3000), 0.01, 0.6)
      mode(b, sr, 0, rand(4200, 4700), 0.006, 0.4)
      mode(b, sr, 0, rand(900, 1100), 0.02, 0.3) // bowl rim
      const shell = new Float32Array(Math.floor(0.1 * sr))
      crackles(shell, sr, 0, final ? 0.07 : 0.025, final ? 900 : 500, 1, (x) => 1 - x)
      filt(shell, sr, 'hp', 2000)
      mixIn(b, shell, sr, 0.002, 0.8)
      if (final) {
        const wet = noiseBurst(0.2, sr, 0.01, 0.05, 0.6)
        filt(wet, sr, 'lp', 650)
        mixIn(b, wet, sr, 0.09)
        bubble(b, sr, 0.28, rand(220, 300), 0.07, 0.7, 1.6)
        bubble(b, sr, 0.33, rand(500, 650), 0.03, 0.25)
      }
      normalize(b, 0.4)
    })
  }

  /** Foil sachet being torn open. */
  tear() {
    this.shot(0.45, (b, sr) => {
      crackles(b, sr, 0, 0.32, 1400, 1, (t) => Math.sin(Math.PI * t) * (0.6 + 0.4 * Math.sin(t * 40)))
      const rip = noiseBurst(0.32, sr, 0.03, 0.12, 0.25)
      filt(rip, sr, 'bp', 4200, 0.6)
      mixIn(b, rip, sr, 0)
      filt(b, sr, 'hp', 1200)
      normalize(b, 0.4)
    })
  }

  /** Paper letter folded / envelope opened. */
  paper() {
    this.shot(0.5, (b, sr) => {
      crackles(b, sr, 0, 0.38, 380, 1, (t) => Math.sin(Math.PI * t))
      const swish = noiseBurst(0.4, sr, 0.08, 0.12, 0.35)
      filt(swish, sr, 'bp', 1800, 0.5)
      mixIn(b, swish, sr, 0)
      filt(b, sr, 'hp', 600)
      normalize(b, 0.22)
    })
  }

  /** Lumpia wrapper rustle. */
  rustle() {
    this.shot(0.3, (b, sr) => {
      crackles(b, sr, 0, 0.22, 260, 1, (t) => Math.sin(Math.PI * t))
      const swish = noiseBurst(0.25, sr, 0.05, 0.08, 0.4)
      filt(swish, sr, 'bp', 1400, 0.6)
      mixIn(b, swish, sr, 0)
      filt(b, sr, 'hp', 500)
      normalize(b, 0.18)
    })
  }

  /** Citrus squeezed: wet squelch + droplets. */
  squish() {
    this.shot(0.5, (b, sr) => {
      const wet = noiseBurst(0.2, sr, 0.02, 0.05, 1)
      filt(wet, sr, 'lp', 900)
      filt(wet, sr, 'hp', 150)
      mixIn(b, wet, sr, 0)
      for (let i = 0; i < 4; i++) bubble(b, sr, rand(0.12, 0.4), rand(1300, 2400), rand(0.01, 0.02), rand(0.15, 0.3), 5)
      normalize(b, 0.26)
    })
  }

  /** Burner dial ratchet. */
  click() {
    this.shot(0.05, (b, sr) => {
      mode(b, sr, 0, rand(2800, 3400), 0.004, 1)
      mode(b, sr, 0, rand(6000, 7000), 0.002, 0.4)
      normalize(b, 0.08)
    })
  }

  /** Gas burner catching. */
  ignite() {
    this.shot(0.7, (b, sr) => {
      const w = noiseBurst(0.6, sr, 0.03, 0.18, 1)
      filt(w, sr, 'lp', 420)
      mixIn(b, w, sr, 0)
      mode(b, sr, 0, 85, 0.12, 0.4)
      normalize(b, 0.3)
    })
  }

  /** Flan sliding free of the llanera — a wet suction release. */
  unmold() {
    this.shot(0.6, (b, sr) => {
      const n = noiseBurst(0.3, sr, 0.04, 0.08, 1)
      filt(n, sr, 'lp', 500)
      mixIn(b, n, sr, 0)
      bubble(b, sr, 0.12, 140, 0.09, 0.8, 1.2)
      mode(b, sr, 0.14, 210, 0.06, 0.3)
      normalize(b, 0.32)
    })
  }

  /** Ladle scoop through broth. */
  scoop() {
    this.shot(0.4, (b, sr) => {
      const n = noiseBurst(0.3, sr, 0.04, 0.07, 1)
      filt(n, sr, 'bp', 900, 0.9)
      mixIn(b, n, sr, 0)
      bubble(b, sr, 0.08, rand(380, 520), 0.04, 0.5)
      bubble(b, sr, 0.15, rand(700, 900), 0.025, 0.3)
      normalize(b, 0.25)
    })
  }

  /** Tongs turning food in the pan. */
  turn() {
    this.shot(0.25, (b, sr) => {
      mode(b, sr, 0, rand(2300, 2600), 0.018, 0.5)
      mode(b, sr, 0, rand(3900, 4300), 0.01, 0.3)
      crackles(b, sr, 0.02, 0.2, 1600, 0.8, (t) => 1 - t)
      normalize(b, 0.24)
    })
  }

  /** Eating sounds. */
  bite(kind: 'crunch' | 'soft' | 'slurp' | 'chew' | 'icy' = 'chew') {
    if (kind === 'crunch') {
      this.shot(0.3, (b, sr) => {
        crackles(b, sr, 0, 0.14, 1500, 1, (t) => 1 - t * 0.7)
        crackles(b, sr, 0.16, 0.08, 900, 0.6, (t) => 1 - t)
        filt(b, sr, 'hp', 1200)
        mode(b, sr, 0, 140, 0.035, 0.25)
        normalize(b, 0.4)
      })
    } else if (kind === 'icy') {
      this.shot(0.3, (b, sr) => {
        crackles(b, sr, 0, 0.2, 1100, 1, (t) => Math.sin(Math.PI * t))
        filt(b, sr, 'bp', 3800, 0.6)
        mode(b, sr, 0, rand(2100, 2400), 0.05, 0.12) // spoon on glass
        normalize(b, 0.28)
      })
    } else if (kind === 'slurp') {
      this.shot(0.45, (b, sr) => {
        const n = noiseBurst(0.35, sr, 0.05, 0.12, 1)
        const bq = new Biquad('bp', 500, 1.4, sr)
        for (let i = 0; i < n.length; i++) {
          if (i % 64 === 0) bq.set(500 + (i / n.length) * 1400, 1.4)
          n[i] = bq.run(n[i])
        }
        mixIn(b, n, sr, 0)
        for (let i = 0; i < 4; i++) bubble(b, sr, rand(0.05, 0.3), rand(500, 1100), 0.025, 0.2)
        normalize(b, 0.26)
      })
    } else if (kind === 'soft') {
      this.shot(0.3, (b, sr) => {
        const n = noiseBurst(0.22, sr, 0.02, 0.05, 1)
        filt(n, sr, 'lp', 750)
        mixIn(b, n, sr, 0)
        bubble(b, sr, 0.04, 260, 0.04, 0.25, 1)
        normalize(b, 0.2)
      })
    } else {
      this.shot(0.4, (b, sr) => {
        for (const t of [0, 0.17]) {
          const n = noiseBurst(0.1, sr, 0.01, 0.03, 1)
          filt(n, sr, 'lp', 1100)
          mixIn(b, n, sr, t)
          mode(b, sr, t, rand(150, 190), 0.03, 0.3)
        }
        normalize(b, 0.24)
      })
    }
  }

  // ─────────────────────── Loops ───────────────────────

  private renderLoop(name: LoopName, sr: number): Arr {
    const dur = 3.25
    const b = new Float32Array(Math.floor(dur * sr))
    switch (name) {
      case 'sizzle': {
        crackles(b, sr, 0, dur, 1100, 1, (t) => 0.6 + 0.4 * lfo(t * dur, 1.7, 1.3))
        filt(b, sr, 'hp', 2200)
        const hiss = noiseBurst(dur, sr, 0.001, 1e6, 0.07)
        for (let i = 0; i < hiss.length; i++) hiss[i] *= lfo(i / sr, 0.4, 0.8)
        filt(hiss, sr, 'hp', 4000)
        mixIn(b, hiss, sr, 0)
        normalize(b, 0.5)
        break
      }
      case 'bubbles': {
        const rate = 26
        for (let k = 0; k < rate * dur; k++) {
          const f0 = 180 * Math.pow(6, Math.random())
          bubble(b, sr, Math.random() * (dur - 0.3), f0, rand(0.02, 0.08), rand(0.05, 0.35) * (400 / f0) ** 0.3)
        }
        const rumble = noiseBurst(dur, sr, 0.001, 1e6, 0.12)
        filt(rumble, sr, 'lp', 260)
        mixIn(b, rumble, sr, 0)
        normalize(b, 0.45)
        break
      }
      case 'pour': {
        const stream = noiseBurst(dur, sr, 0.001, 1e6, 1)
        const s2 = Float32Array.from(stream)
        filt(stream, sr, 'bp', 1200, 1.3)
        filt(s2, sr, 'bp', 2900, 1.1)
        for (let i = 0; i < b.length; i++) {
          const t = i / sr
          b[i] = (stream[i] * 0.8 + s2[i] * 0.45) * (0.55 + 0.45 * lfo(t, 2.3, 4.5))
        }
        for (let k = 0; k < 140 * dur; k++) {
          bubble(b, sr, Math.random() * (dur - 0.1), rand(800, 2800), rand(0.008, 0.022), rand(0.05, 0.18), 5)
        }
        normalize(b, 0.45)
        break
      }
      case 'thickPour': {
        const stream = noiseBurst(dur, sr, 0.001, 1e6, 1)
        filt(stream, sr, 'bp', 480, 1.2)
        for (let i = 0; i < b.length; i++) b[i] = stream[i] * (0.5 + 0.5 * lfo(i / sr, 0.9, 2))
        for (let k = 0; k < 7 * dur; k++) bubble(b, sr, Math.random() * (dur - 0.3), rand(150, 380), rand(0.05, 0.09), rand(0.25, 0.5), 1.4)
        normalize(b, 0.4)
        break
      }
      case 'powder': {
        crackles(b, sr, 0, dur, 2600, 1, (t) => 0.7 + 0.3 * lfo(t * dur, 3.1, 3))
        filt(b, sr, 'hp', 3200)
        const h = noiseBurst(dur, sr, 0.001, 1e6, 0.05)
        filt(h, sr, 'hp', 5000)
        mixIn(b, h, sr, 0)
        normalize(b, 0.32)
        break
      }
      case 'swish': {
        const n = noiseBurst(dur, sr, 0.001, 1e6, 1)
        filt(n, sr, 'lp', 900)
        filt(n, sr, 'hp', 120)
        for (let i = 0; i < b.length; i++) b[i] = n[i] * (0.35 + 0.65 * Math.abs(Math.sin((i / sr) * Math.PI * 1.6)))
        for (let k = 0; k < 10 * dur; k++) bubble(b, sr, Math.random() * (dur - 0.2), rand(350, 900), 0.03, rand(0.05, 0.15))
        normalize(b, 0.35)
        break
      }
      case 'whisk': {
        for (let k = 0; k < 55 * dur; k++) {
          const t = Math.random() * (dur - 0.02)
          mode(b, sr, t, rand(2800, 3600), 0.005, rand(0.2, 0.6))
          mode(b, sr, t, rand(5000, 6200), 0.003, rand(0.1, 0.3))
        }
        const n = noiseBurst(dur, sr, 0.001, 1e6, 0.25)
        filt(n, sr, 'bp', 1800, 0.6)
        for (let i = 0; i < n.length; i++) n[i] *= Math.abs(Math.sin((i / sr) * Math.PI * 3.2))
        mixIn(b, n, sr, 0)
        normalize(b, 0.3)
        break
      }
      case 'scrape': {
        const n = noiseBurst(dur, sr, 0.001, 1e6, 1)
        filt(n, sr, 'bp', 3600, 0.8)
        for (let i = 0; i < b.length; i++) b[i] = n[i] * (0.4 + 0.6 * Math.abs(Math.sin((i / sr) * 2 * Math.PI * 17)))
        crackles(b, sr, 0, dur, 500, 0.8)
        normalize(b, 0.35)
        break
      }
      case 'flame': {
        const n = noiseBurst(dur, sr, 0.001, 1e6, 1)
        filt(n, sr, 'lp', 520)
        for (let i = 0; i < b.length; i++) b[i] = n[i] * (0.75 + 0.25 * lfo(i / sr, 5.2, 1.5))
        normalize(b, 0.25)
        break
      }
    }
    return seamless(b, sr)
  }

  /** Continuous foley; call `level(0..1)` every frame or on change. */
  loop(name: LoopName) {
    const self = this
    return {
      level(v: number, rate = 1) {
        if (self._muted && v > 0) return
        const ctx = self.ensure()
        if (!ctx || !self.master) return
        let h = self.loops.get(name)
        if (!h) {
          if (v <= 0.001) return
          let buf = self.loopBuffers.get(name)
          if (!buf) {
            const data = self.renderLoop(name, ctx.sampleRate)
            buf = ctx.createBuffer(1, data.length, ctx.sampleRate)
            buf.copyToChannel(data, 0)
            self.loopBuffers.set(name, buf)
          }
          const src = ctx.createBufferSource()
          src.buffer = buf
          src.loop = true
          src.loopStart = 0
          src.loopEnd = buf.duration
          const gain = ctx.createGain()
          gain.gain.value = 0
          src.connect(gain).connect(self.master)
          src.start(0, Math.random() * buf.duration)
          h = { src, gain }
          self.loops.set(name, h)
        }
        h.gain.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ctx.currentTime, 0.06)
        h.src.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.1)
      },
    }
  }

  stopLoops() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const [, h] of this.loops) {
      h.gain.gain.setTargetAtTime(0, now, 0.05)
      const src = h.src
      setTimeout(() => {
        try {
          src.stop()
        } catch {
          /* already stopped */
        }
      }, 400)
    }
    this.loops.clear()
  }
}

export const sfx = new SoundEngine()
