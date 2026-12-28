/**
 * Cozy WebAudio foley synthesizer — zero external audio files required,
 * inspired by Loaf Letters' soft tactile ASMR feedback.
 */
class SoundEngine {
  private ctx: AudioContext | null = null
  public muted = false

  private ensure(): AudioContext | null {
    if (this.muted) return null
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      this.ctx = new AC()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  public unlock() {
    this.ensure()
  }

  private noiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const sampleRate = ctx.sampleRate
    const length = Math.max(1, Math.floor(sampleRate * duration))
    const buf = ctx.createBuffer(1, length, sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }
    return buf
  }

  /** Wooden cutting board chop-thock */
  public playChop() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime

    // Wood body knock
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    const base = 190 + Math.random() * 45
    osc.frequency.setValueAtTime(base, now)
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.085)
    gain.gain.setValueAtTime(0.28, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.11)

    // Crisp vegetable slice snap
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.05)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1900 + Math.random() * 500
    filter.Q.value = 2.4
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.11, now)
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
    src.connect(filter).connect(ng).connect(ctx.destination)
    src.start(now)
  }

  /** Soft liquid pour trickle / glug */
  public playPour(pitchScale = 1) {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    const f = (340 + Math.random() * 140) * pitchScale
    osc.frequency.setValueAtTime(f, now)
    osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.09)
    gain.gain.setValueAtTime(0.06, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.12)
  }

  /** Ingredient drop plop into broth or pan */
  public playPlop(heavy = false) {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    const startF = heavy ? 170 : 280
    osc.frequency.setValueAtTime(startF, now)
    osc.frequency.exponentialRampToValueAtTime(startF * 2.1, now + 0.11)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.18)
  }

  /** Gentle ladle / whisk swirl */
  public playSwirl() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.14)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(620 + Math.random() * 260, now)
    filter.frequency.linearRampToValueAtTime(1150, now + 0.12)
    filter.Q.value = 1.6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.055, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
    src.connect(filter).connect(g).connect(ctx.destination)
    src.start(now)
  }

  /** Warm simmer bubble pop */
  public playBubble() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    const base = 360 + Math.random() * 340
    osc.frequency.setValueAtTime(base, now)
    osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + 0.055)
    gain.gain.setValueAtTime(0.045, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.07)
  }

  /** Soft ceramic clink when placing garnishes */
  public playClink() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1180 + Math.random() * 240, now)
    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.2)
  }

  /** Cute button pop */
  public playPop() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.055)
    gain.gain.setValueAtTime(0.09, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.08)
  }

  /** Crisp foil packet tear sound */
  public playTear() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.24)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(2400, now)
    filter.frequency.exponentialRampToValueAtTime(4200, now + 0.16)
    filter.Q.value = 1.4
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(0.14, now + 0.03)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
    src.connect(filter).connect(g).connect(ctx.destination)
    src.start(now)
  }

  /** Soft sandy seasoning powder sprinkle */
  public playPowder() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.14)
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 3400
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.045, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
    src.connect(filter).connect(g).connect(ctx.destination)
    src.start(now)
  }

  /** Paper crinkle / envelope fold / seal */
  public playPaper() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 0.22)
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 1800
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(0.09, now + 0.04)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
    src.connect(filter).connect(g).connect(ctx.destination)
    src.start(now)
  }

  /** Bite crunch / creamy spoonful */
  public playBite(soft = false) {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    if (soft) {
      this.playPlop(false)
      return
    }
    const bursts = 2
    for (let i = 0; i < bursts; i++) {
      const t = now + i * 0.055
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer(ctx, 0.05)
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 1300 + i * 500 + Math.random() * 200
      filter.Q.value = 1.6
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.16, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055)
      src.connect(filter).connect(g).connect(ctx.destination)
      src.start(t)
    }
  }

  /** Soft kalimba-like celebration chord when step or dish finishes */
  public playChime(chord = false) {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const notes = chord ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 783.99]
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(0.09, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42)
      osc.connect(g).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.45)
    })
  }

  /** Soft wobble boing when unmolding leche flan */
  public playWobble() {
    const ctx = this.ensure()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(210, now)
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.09)
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.22)
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.34)
    g.gain.setValueAtTime(0.14, now)
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42)
    osc.connect(g).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.44)
  }
}

export const sfx = new SoundEngine()
