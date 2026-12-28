import * as THREE from 'three'

/**
 * Procedural CanvasTextures recreating Loaf Letters' soft matte clay/ceramic
 * speckles, blonde wood cutting board, square white backsplash tiles,
 * and glossy swirling food textures — zero external image dependencies.
 */

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  return [canvas, ctx]
}

export function createSpeckleTexture(
  baseHex: string,
  speckleCount = 420,
  alpha = 0.08,
  size = 256,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < speckleCount; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 0.5 + Math.random() * 1.4
    const dark = Math.random() > 0.35
    ctx.fillStyle = dark ? `rgba(74, 51, 39, ${alpha * (0.5 + Math.random() * 0.8)})` : `rgba(255, 252, 245, ${alpha * 1.2})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

export function createWoodTexture(baseHex = '#ebdfcf', grainHex = '#d5c1a8'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 512, 512)

  // Gentle horizontal plank lines
  for (let y = 0; y < 512; y += 2) {
    const wobble = Math.sin(y * 0.04) * 0.5 + 0.5
    ctx.fillStyle = grainHex
    ctx.globalAlpha = 0.06 + wobble * 0.12 * Math.random()
    ctx.fillRect(0, y, 512, 1.5)
  }

  // Soft plank seams
  ctx.globalAlpha = 0.14
  ctx.fillStyle = '#b99f83'
  ctx.fillRect(0, 170, 512, 2)
  ctx.fillRect(0, 342, 512, 2)

  // Tiny warm knots
  ctx.globalAlpha = 0.11
  for (const [kx, ky, rx, ry] of [
    [130, 86, 22, 6],
    [390, 260, 18, 5],
    [220, 430, 26, 7],
  ]) {
    ctx.beginPath()
    ctx.ellipse(kx, ky, rx, ry, 0.04, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.globalAlpha = 1
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createTileBacksplashTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512)
  ctx.fillStyle = '#f8f6f2'
  ctx.fillRect(0, 0, 512, 512)

  const step = 64
  ctx.strokeStyle = '#e5e0d8'
  ctx.lineWidth = 3
  for (let x = 0; x <= 512; x += step) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 512)
    ctx.stroke()
  }
  for (let y = 0; y <= 512; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(512, y)
    ctx.stroke()
  }
  // Faint matte tile variation
  for (let tx = 0; tx < 8; tx++) {
    for (let ty = 0; ty < 8; ty++) {
      const shade = 244 + Math.floor(Math.random() * 8)
      ctx.fillStyle = `rgba(${shade}, ${shade - 1}, ${shade - 4}, 0.45)`
      ctx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 1.4)
  return tex
}

export function createBrothTexture(primaryHex: string, rimHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 128)
  g.addColorStop(0, primaryHex)
  g.addColorStop(0.75, primaryHex)
  g.addColorStop(1, rimHex)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)

  // Soft glossy oil/broth sheen rings
  for (let i = 0; i < 18; i++) {
    const x = 35 + Math.random() * 186
    const y = 35 + Math.random() * 186
    const r = 4 + Math.random() * 11
    ctx.fillStyle = 'rgba(255, 248, 224, 0.22)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createRiceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#faf8f2'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 550; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const ang = Math.random() * Math.PI
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ang)
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(255,255,255,0.85)' : 'rgba(223,215,201,0.55)'
    ctx.beginPath()
    ctx.ellipse(0, 0, 4.5, 2.1, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

export function createShadowCircleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124)
  g.addColorStop(0, 'rgba(130, 114, 148, 0.28)')
  g.addColorStop(0.55, 'rgba(165, 152, 180, 0.16)')
  g.addColorStop(1, 'rgba(207, 199, 210, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(canvas)
}

export function createSteamSpriteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128)
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60)
  g.addColorStop(0, 'rgba(255, 255, 255, 0.72)')
  g.addColorStop(0.5, 'rgba(250, 248, 244, 0.34)')
  g.addColorStop(1, 'rgba(250, 248, 244, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

export function createFlanCaramelTopTexture(isUbe = false): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(118, 112, 12, 128, 128, 128)
  if (isUbe) {
    g.addColorStop(0, '#c86f24')
    g.addColorStop(0.62, '#994713')
    g.addColorStop(1, '#7a3b3b')
  } else {
    g.addColorStop(0, '#d8822b')
    g.addColorStop(0.62, '#aa5216')
    g.addColorStop(1, '#7f360c')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  // Soft glossy window reflection
  ctx.fillStyle = 'rgba(255, 238, 200, 0.25)'
  ctx.beginPath()
  ctx.ellipse(90, 82, 42, 18, -0.35, 0, Math.PI * 2)
  ctx.fill()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createLabelTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 256, 128)
  ctx.strokeStyle = fg
  ctx.lineWidth = 4
  ctx.globalAlpha = 0.28
  ctx.strokeRect(12, 12, 232, 104)
  ctx.globalAlpha = 1
  ctx.fillStyle = fg
  ctx.font = 'bold 44px "Jua", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, 66)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
