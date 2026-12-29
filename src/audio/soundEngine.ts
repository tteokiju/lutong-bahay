/**
 * Bus-routed real CC0 kitchen foley + toggleable chill background music,
 * following audio-design skill architecture:
 *   Master <- MusicDuck <- Music (bgm.mp3)
 *   Master <- SFX (chop, crunch, clink, paper, splash, egg + modal fallback)
 *   Master <- Ambience (fry, boil, pour loops)
 */

type SampleKey = 'chop' | 'boil' | 'fry' | 'pour' | 'crunch' | 'clink' | 'paper' | 'splash' | 'egg'
export type LoopName = 'sizzle' | 'bubbles' | 'pour' | 'thickPour' | 'powder' | 'swish' | 'whisk' | 'scrape' | 'flame'

const AUDIO_BASE = `${import.meta.env.BASE_URL}audio/`

const SAMPLE_URLS: Record<SampleKey, string> = {
  chop: `${AUDIO_BASE}chop.mp3`,
  boil: `${AUDIO_BASE}boil.mp3`,
  fry: `${AUDIO_BASE}fry.mp3`,
  pour: `${AUDIO_BASE}pour.mp3`,
  crunch: `${AUDIO_BASE}crunch.mp3`,
  clink: `${AUDIO_BASE}clink.mp3`,
  paper: `${AUDIO_BASE}paper.mp3`,
  splash: `${AUDIO_BASE}splash.mp3`,
  egg: `${AUDIO_BASE}egg.mp3`,
}

const LOOP_TO_SAMPLE: Partial<Record<LoopName, SampleKey>> = {
  sizzle: 'fry',
  bubbles: 'boil',
  pour: 'pour',
  thickPour: 'pour',
  swish: 'pour',
  flame: 'fry',
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)

interface LoopHandle {
  src: AudioBufferSourceNode
  gain: GainNode
}

class SoundEngine {
  private ctx: AudioContext | null = null
  private masterBus: GainNode | null = null
  private sfxBus: GainNode | null = null
  private ambBus: GainNode | null = null
  private musicDuckBus: GainNode | null = null
  private musicBus: GainNode | null = null

  private samples = new Map<SampleKey, AudioBuffer>()
  private loading = false
  private loops = new Map<LoopName, LoopHandle>()
  private bgmEl: HTMLAudioElement | null = null
  private bgmSource: MediaElementAudioSourceNode | null = null
  private bgmStarted = false

  private _muted = false
  private _musicEnabled = true
  private _volume = 0.9
  private lastEatAt = 0

  get muted() {
    return this._muted
  }
  set muted(v: boolean) {
    this._muted = v
    if (this.masterBus && this.ctx) {
      this.masterBus.gain.setTargetAtTime(v ? 0 : this._volume * this._volume, this.ctx.currentTime, 0.05)
    }
    this.syncBgm()
  }

  get volume() {
    return this._volume
  }
  set volume(v: number) {
    this._volume = Math.max(0, Math.min(1, v))
    if (this.masterBus && this.ctx && !this._muted) {
      this.masterBus.gain.setTargetAtTime(this._volume * this._volume, this.ctx.currentTime, 0.04)
    }
  }

  get musicEnabled() {
    return this._musicEnabled
  }
  set musicEnabled(v: boolean) {
    this._musicEnabled = v
    this.syncBgm()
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
      comp.threshold.value = -14
      comp.ratio.value = 3
      comp.attack.value = 0.005
      comp.release.value = 0.22

      this.masterBus = this.ctx.createGain()
      this.masterBus.gain.value = this._muted ? 0 : 0.9

      this.sfxBus = this.ctx.createGain()
      this.sfxBus.gain.value = 1.05

      this.ambBus = this.ctx.createGain()
      this.ambBus.gain.value = 0.52

      this.musicDuckBus = this.ctx.createGain()
      this.musicDuckBus.gain.value = 1.0

      this.musicBus = this.ctx.createGain()
      this.musicBus.gain.value = this._musicEnabled ? 0.2 : 0

      this.sfxBus.connect(this.masterBus)
      this.ambBus.connect(this.masterBus)
      this.musicBus.connect(this.musicDuckBus).connect(this.masterBus)
      this.masterBus.connect(comp).connect(this.ctx.destination)

      this.preloadSamples()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  private preloadSamples() {
    if (this.loading || !this.ctx) return
    this.loading = true
    const ctx = this.ctx
    for (const [key, url] of Object.entries(SAMPLE_URLS) as Array<[SampleKey, string]>) {
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
        .then((decoded) => {
          if (decoded) this.samples.set(key, decoded)
        })
        .catch(() => {
          /* fallback handled cleanly per-call */
        })
    }
  }

  private syncBgm() {
    const wantPlay = this._musicEnabled && !this._muted
    if (!this.bgmEl && wantPlay && typeof window !== 'undefined') {
      const ctx = this.ensure()
      if (!ctx || !this.musicBus) return
      const el = new Audio(`${AUDIO_BASE}bgm.mp3`)
      el.loop = true
      el.crossOrigin = 'anonymous'
      el.preload = 'auto'
      this.bgmEl = el
      try {
        this.bgmSource = ctx.createMediaElementSource(el)
        this.bgmSource.connect(this.musicBus)
      } catch {
        el.volume = 0.2
      }
    }
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(wantPlay ? 0.22 : 0, this.ctx.currentTime, 0.25)
    }
    if (this.bgmEl) {
      if (wantPlay) {
        if (this.bgmEl.paused) {
          this.bgmEl
            .play()
            .then(() => {
              this.bgmStarted = true
            })
            .catch(() => {
              /* waits for next user gesture */
            })
        }
      } else if (!this.bgmEl.paused) {
        setTimeout(() => {
          if (!this._musicEnabled || this._muted) this.bgmEl?.pause()
        }, 320)
      }
    }
  }

  public unlock() {
    this.ensure()
    if (this._musicEnabled && !this._muted && !this.bgmStarted) {
      this.syncBgm()
    }
  }

  /** Play a real recorded CC0 sample slice with natural pitch & gain variation. */
  private playSample(
    key: SampleKey,
    opts: { gain?: number; dur?: number; offsetMax?: number; pitchMin?: number; pitchMax?: number } = {},
  ): boolean {
    if (this._muted) return true
    const ctx = this.ensure()
    const buf = this.samples.get(key)
    if (!ctx || !this.sfxBus || !buf) return false

    const src = ctx.createBufferSource()
    src.buffer = buf
    src.playbackRate.value = rand(opts.pitchMin ?? 0.94, opts.pitchMax ?? 1.06)

    const g = ctx.createGain()
    const now = ctx.currentTime
    const dur = Math.min(opts.dur ?? 0.55, buf.duration)
    const maxStart = Math.max(0, Math.min(opts.offsetMax ?? buf.duration - dur, buf.duration - dur))
    const offset = maxStart > 0.05 ? Math.random() * maxStart : 0
    const peak = (opts.gain ?? 0.7) * rand(0.88, 1.1)

    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(peak, now + 0.015)
    g.gain.setValueAtTime(peak, now + Math.max(0.03, dur - 0.08))
    g.gain.exponentialRampToValueAtTime(0.001, now + dur)

    src.connect(g).connect(this.sfxBus)
    src.start(now, offset, dur + 0.02)
    return true
  }

  /** Lightweight fallback noise click while samples finish decoding */
  private fallbackPop(freq = 600, dur = 0.06, gain = 0.1) {
    if (this._muted) return
    const ctx = this.ensure()
    if (!ctx || !this.sfxBus) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, now)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + dur)
    g.gain.setValueAtTime(gain, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + dur)
    osc.connect(g).connect(this.sfxBus)
    osc.start(now)
    osc.stop(now + dur + 0.01)
  }

  // ── UI & Kitchen One-Shots (Backed by Real CC0 Recordings) ──

  tap() {
    if (!this.playSample('clink', { gain: 0.2, dur: 0.12, offsetMax: 0.2, pitchMin: 1.15, pitchMax: 1.28 })) {
      this.fallbackPop(820, 0.04, 0.06)
    }
  }

  tok() {
    if (!this.playSample('clink', { gain: 0.34, dur: 0.24, offsetMax: 0.2, pitchMin: 0.9, pitchMax: 1.02 })) {
      this.fallbackPop(520, 0.08, 0.1)
    }
  }

  chop(kind: 'veg' | 'meat' | 'garlic' = 'veg') {
    const pitch = kind === 'meat' ? [0.8, 0.92] : kind === 'garlic' ? [1.06, 1.2] : [0.94, 1.08]
    const played = this.playSample('chop', {
      gain: 1.35,
      dur: 0.36,
      offsetMax: 4.5,
      pitchMin: pitch[0],
      pitchMax: pitch[1],
    })
    // Layer a crisp wooden cutting-board knock so every chop hits loud and tactile
    this.fallbackPop(kind === 'meat' ? 190 : 290, 0.055, played ? 0.16 : 0.34)
  }

  clink() {
    if (!this.playSample('clink', { gain: 0.45, dur: 0.32, offsetMax: 0.4, pitchMin: 0.94, pitchMax: 1.08 })) {
      this.fallbackPop(1200, 0.08, 0.08)
    }
  }

  thud(size = 1) {
    if (!this.playSample('chop', { gain: 0.55, dur: 0.22, offsetMax: 2.0, pitchMin: 0.7 / size, pitchMax: 0.85 / size })) {
      this.fallbackPop(180, 0.08, 0.16)
    }
  }

  splash(size = 1) {
    if (!this.playSample('splash', { gain: 0.78, dur: 0.55, offsetMax: 0.3, pitchMin: 0.88 / Math.sqrt(size), pitchMax: 1.06 })) {
      this.fallbackPop(320, 0.12, 0.14)
    }
  }

  sizzleBurst(amount = 1) {
    this.playSample('fry', { gain: 0.58 * amount, dur: 0.7, offsetMax: 4.0, pitchMin: 0.95, pitchMax: 1.12 })
  }

  crack(_final = false) {
    if (!this.playSample('egg', { gain: 0.75, dur: 0.42, offsetMax: 0.8, pitchMin: 0.94, pitchMax: 1.08 })) {
      this.fallbackPop(900, 0.06, 0.14)
    }
  }

  /**
   * Layered Cooking Mama–style eggshell rim crack:
   * crisp ceramic rim tick + sharp dual high-frequency shell fracture snap.
   */
  eggCrack() {
    if (this._muted) return
    const played = this.playSample('egg', {
      gain: 0.86,
      dur: 0.34,
      offsetMax: 0.55,
      pitchMin: 0.96,
      pitchMax: 1.12,
    })
    const ctx = this.ensure()
    if (!ctx || !this.sfxBus) {
      if (!played) this.fallbackPop(1180, 0.05, 0.16)
      return
    }
    const now = ctx.currentTime

    // Subtle ceramic bowl rim tick
    const tick = ctx.createOscillator()
    const tickG = ctx.createGain()
    tick.type = 'triangle'
    tick.frequency.setValueAtTime(rand(1950, 2320), now)
    tick.frequency.exponentialRampToValueAtTime(rand(620, 780), now + 0.045)
    tickG.gain.setValueAtTime(0.001, now)
    tickG.gain.linearRampToValueAtTime(0.14, now + 0.003)
    tickG.gain.exponentialRampToValueAtTime(0.001, now + 0.055)
    tick.connect(tickG).connect(this.sfxBus)
    tick.start(now)
    tick.stop(now + 0.06)

    // Dual sharp bandpass noise fracture bursts (initial crack + tiny secondary chip)
    const bursts = [
      { delay: 0.008, dur: 0.032, freq: rand(2600, 3400), gain: played ? 0.15 : 0.28 },
      { delay: 0.055, dur: 0.026, freq: rand(3100, 4100), gain: played ? 0.09 : 0.18 },
    ]
    for (const b of bursts) {
      const frames = Math.max(1, Math.floor(ctx.sampleRate * b.dur))
      const buf = ctx.createBuffer(1, frames, ctx.sampleRate)
      const ch = buf.getChannelData(0)
      for (let i = 0; i < frames; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / frames, 1.8)
      }
      const src = ctx.createBufferSource()
      src.buffer = buf
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = b.freq
      bp.Q.value = 1.6
      const g = ctx.createGain()
      g.gain.value = b.gain
      src.connect(bp).connect(g).connect(this.sfxBus)
      src.start(now + b.delay)
    }
  }

  /** Soft wet plop as egg yolk & translucent albumen drop into the mixing bowl. */
  eggPlop() {
    if (this._muted) return
    const played = this.playSample('splash', {
      gain: 0.54,
      dur: 0.34,
      offsetMax: 0.28,
      pitchMin: 0.78,
      pitchMax: 0.96,
    })
    const ctx = this.ensure()
    if (!ctx || !this.sfxBus) {
      if (!played) this.fallbackPop(260, 0.09, 0.14)
      return
    }
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(rand(290, 340), now)
    osc.frequency.exponentialRampToValueAtTime(rand(115, 145), now + 0.075)
    osc.frequency.exponentialRampToValueAtTime(rand(195, 225), now + 0.12)
    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(played ? 0.14 : 0.24, now + 0.008)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
    osc.connect(g).connect(this.sfxBus)
    osc.start(now)
    osc.stop(now + 0.16)
  }

  /** Delicate metallic-against-ceramic tick when whisk wires graze the inner bowl wall. */
  rimClink() {
    if (this._muted) return
    const played = this.playSample('clink', {
      gain: 0.22,
      dur: 0.16,
      offsetMax: 0.3,
      pitchMin: 1.28,
      pitchMax: 1.48,
    })
    if (!played) {
      this.fallbackPop(rand(1750, 2150), 0.045, 0.06)
    }
  }

  /**
   * Velocity-scaled wet whisking Foley swish — call periodically while wires move
   * inside the custard/batter (pass speed01 in [0, 1]).
   */
  whiskSwish(speed01: number) {
    if (this._muted || speed01 <= 0.08) return
    const ctx = this.ensure()
    if (!ctx || !this.sfxBus) return
    const s = Math.min(1, Math.max(0.08, speed01))
    const now = ctx.currentTime
    const dur = rand(0.085, 0.13)
    const frames = Math.max(1, Math.floor(ctx.sampleRate * dur))
    const buf = ctx.createBuffer(1, frames, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < frames; i++) {
      const env = Math.sin((i / frames) * Math.PI)
      ch[i] = (Math.random() * 2 - 1) * env
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(520 + s * 680 + rand(-90, 90), now)
    bp.frequency.exponentialRampToValueAtTime(980 + s * 840, now + dur * 0.65)
    bp.Q.value = 1.45
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(0.045 + s * 0.095, now + dur * 0.35)
    g.gain.exponentialRampToValueAtTime(0.001, now + dur)
    src.connect(bp).connect(g).connect(this.sfxBus)
    src.start(now)
  }

  tear() {
    if (!this.playSample('paper', { gain: 0.82, dur: 0.55, offsetMax: 2.5, pitchMin: 1.18, pitchMax: 1.35 })) {
      this.fallbackPop(1400, 0.1, 0.1)
    }
  }

  paper() {
    if (!this.playSample('paper', { gain: 0.55, dur: 0.55, offsetMax: 4.0, pitchMin: 0.94, pitchMax: 1.06 })) {
      this.fallbackPaperSwish(0.24, 0.14)
    }
  }

  /** Crisp, tactile book page-turn swish (respects mute/volume) */
  pageFlip() {
    if (this._muted) return
    const played = this.playSample('paper', {
      gain: 0.62,
      dur: 0.44,
      offsetMax: 2.2,
      pitchMin: 1.04,
      pitchMax: 1.18,
    })
    if (!played) {
      this.fallbackPaperSwish(0.32, 0.18)
    }
  }

  /** Filtered Web Audio white-noise paper swish fallback */
  private fallbackPaperSwish(dur = 0.28, gain = 0.16) {
    if (this._muted) return
    const ctx = this.ensure()
    if (!ctx || !this.sfxBus) return
    const now = ctx.currentTime
    const frames = Math.max(1, Math.floor(ctx.sampleRate * dur))
    const buf = ctx.createBuffer(1, frames, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < frames; i++) {
      const env = Math.sin((i / frames) * Math.PI)
      ch[i] = (Math.random() * 2 - 1) * env
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1400, now)
    bp.frequency.exponentialRampToValueAtTime(2800, now + dur * 0.55)
    bp.frequency.exponentialRampToValueAtTime(950, now + dur)
    bp.Q.value = 1.1
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(gain, now + dur * 0.28)
    g.gain.exponentialRampToValueAtTime(0.001, now + dur)
    src.connect(bp).connect(g).connect(this.sfxBus)
    src.start(now)
    src.stop(now + dur + 0.02)
  }

  rustle() {
    this.playSample('paper', { gain: 0.42, dur: 0.35, offsetMax: 3.0, pitchMin: 1.02, pitchMax: 1.16 })
  }

  squish() {
    this.playSample('splash', { gain: 0.52, dur: 0.35, offsetMax: 0.4, pitchMin: 1.2, pitchMax: 1.35 })
  }

  click() {
    this.playSample('clink', { gain: 0.24, dur: 0.1, offsetMax: 0.2, pitchMin: 1.35, pitchMax: 1.5 })
  }

  ignite() {
    this.playSample('fry', { gain: 0.45, dur: 0.45, offsetMax: 1.5, pitchMin: 0.72, pitchMax: 0.82 })
  }

  unmold() {
    this.playSample('splash', { gain: 0.65, dur: 0.45, offsetMax: 0.2, pitchMin: 0.72, pitchMax: 0.84 })
  }

  scoop() {
    this.playSample('splash', { gain: 0.5, dur: 0.38, offsetMax: 0.4, pitchMin: 1.05, pitchMax: 1.18 })
  }

  turn() {
    this.playSample('fry', { gain: 0.5, dur: 0.45, offsetMax: 3.0, pitchMin: 0.96, pitchMax: 1.1 })
  }

  bite(kind: 'crunch' | 'soft' | 'slurp' | 'chew' | 'icy' = 'chew') {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
    if (nowMs - this.lastEatAt < 210) return // anti-spam cooldown so rapid clicks never clip
    this.lastEatAt = nowMs

    if (kind === 'slurp') {
      this.playSample('pour', { gain: 0.72, dur: 0.44, offsetMax: 2.0, pitchMin: 1.06, pitchMax: 1.24 })
      setTimeout(() => {
        this.playSample('splash', { gain: 0.34, dur: 0.24, offsetMax: 0.4, pitchMin: 1.15, pitchMax: 1.3 })
      }, 160)
    } else if (kind === 'soft') {
      this.playSample('crunch', { gain: 0.46, dur: 0.26, offsetMax: 1.5, pitchMin: 0.72, pitchMax: 0.84 })
      setTimeout(() => {
        this.playSample('crunch', { gain: 0.28, dur: 0.22, offsetMax: 2.2, pitchMin: 0.68, pitchMax: 0.8 })
      }, 175)
    } else if (kind === 'icy') {
      this.playSample('crunch', { gain: 0.88, dur: 0.38, offsetMax: 2.0, pitchMin: 1.16, pitchMax: 1.34 })
      setTimeout(() => {
        this.playSample('crunch', { gain: 0.52, dur: 0.28, offsetMax: 2.8, pitchMin: 1.08, pitchMax: 1.24 })
      }, 165)
    } else if (kind === 'crunch') {
      this.playSample('crunch', { gain: 1.05, dur: 0.42, offsetMax: 2.0, pitchMin: 0.94, pitchMax: 1.12 })
      setTimeout(() => {
        this.playSample('crunch', { gain: 0.62, dur: 0.28, offsetMax: 2.8, pitchMin: 0.86, pitchMax: 1.02 })
      }, 155)
      setTimeout(() => {
        this.playSample('crunch', { gain: 0.38, dur: 0.22, offsetMax: 3.4, pitchMin: 0.82, pitchMax: 0.96 })
      }, 310)
    } else {
      // Realistic savory chew cadence: initial bite + two soft follow-through chews
      this.playSample('crunch', { gain: 0.78, dur: 0.34, offsetMax: 2.0, pitchMin: 0.84, pitchMax: 0.98 })
      setTimeout(() => {
        this.playSample('crunch', { gain: 0.46, dur: 0.24, offsetMax: 2.6, pitchMin: 0.78, pitchMax: 0.92 })
      }, 160)
      setTimeout(() => {
        this.playSample('crunch', { gain: 0.28, dur: 0.2, offsetMax: 3.2, pitchMin: 0.75, pitchMax: 0.88 })
      }, 310)
    }
  }

  // ── Continuous Ambience Loops (Real CC0 Fry, Boil & Pour Recordings!) ──

  loop(name: LoopName) {
    const engine = this
    return {
      level(v: number, rate = 1) {
        if (engine._muted && v > 0) return
        const ctx = engine.ensure()
        if (!ctx || !engine.ambBus) return

        // Gently duck BGM slightly during active frying/boiling
        if (engine.musicDuckBus) {
          engine.musicDuckBus.gain.setTargetAtTime(v > 0.2 ? 0.72 : 1.0, ctx.currentTime, 0.2)
        }

        let h = engine.loops.get(name)
        if (!h) {
          if (v <= 0.001) return
          const sampleKey = LOOP_TO_SAMPLE[name] || 'pour'
          const buf = engine.samples.get(sampleKey)
          if (!buf) return
          const src = ctx.createBufferSource()
          src.buffer = buf
          src.loop = true
          const gain = ctx.createGain()
          gain.gain.value = 0
          src.connect(gain).connect(engine.ambBus)
          src.start(0, Math.random() * Math.max(0.1, buf.duration - 0.5))
          h = { src, gain }
          engine.loops.set(name, h)
        }
        const pitchBase =
          name === 'thickPour' ? 0.78 : name === 'powder' || name === 'scrape' ? 1.35 : name === 'whisk' ? 1.25 : 1.0
        h.gain.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ctx.currentTime, 0.08)
        h.src.playbackRate.setTargetAtTime(rate * pitchBase, ctx.currentTime, 0.1)
      },
    }
  }

  stopLoops() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    if (this.musicDuckBus) this.musicDuckBus.gain.setTargetAtTime(1.0, now, 0.25)
    for (const [, h] of this.loops) {
      h.gain.gain.setTargetAtTime(0, now, 0.06)
      const src = h.src
      setTimeout(() => {
        try {
          src.stop()
        } catch {
          /* already stopped */
        }
      }, 360)
    }
    this.loops.clear()
  }
}

export const sfx = new SoundEngine()
