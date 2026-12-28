import * as THREE from 'three'

/**
 * Procedural CanvasTextures & bump maps for realistic matte clay,
 * wood grain, ceramic glaze, grout tiles, citrus segments, rice grains,
 * tomato seed pockets, radial labanos, and the Sinigang Mix foil sachet.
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
  speckleCount = 650,
  alpha = 0.085,
  size = 256,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 42; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 16 + Math.random() * 42
    const g = ctx.createRadialGradient(x, y, 2, x, y, r)
    const bright = Math.random() > 0.5
    g.addColorStop(0, bright ? 'rgba(255,255,255,0.06)' : 'rgba(48,56,64,0.05)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }

  for (let i = 0; i < speckleCount; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 0.4 + Math.random() * 1.45
    const dark = Math.random() > 0.35
    ctx.fillStyle = dark
      ? `rgba(48, 42, 38, ${alpha * (0.45 + Math.random() * 0.9)})`
      : `rgba(255, 253, 248, ${alpha * 1.25})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

export function createNoiseBumpTexture(intensity = 140, size = 256): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * intensity
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

export function createWoodTexture(baseHex = '#ebdfd0', grainHex = '#c9ae8e'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 512, 512)

  for (let y = 0; y < 512; y += 1.5) {
    const wave = Math.sin(y * 0.035) * 0.5 + 0.5
    ctx.fillStyle = grainHex
    ctx.globalAlpha = 0.05 + wave * 0.16 * (0.4 + Math.random() * 0.6)
    ctx.fillRect(0, y, 512, 1.4)
  }

  for (const [py, ph, tint] of [
    [0, 170, 'rgba(255,250,242,0.06)'],
    [170, 172, 'rgba(130,98,68,0.04)'],
    [342, 170, 'rgba(255,248,238,0.05)'],
  ] as const) {
    ctx.globalAlpha = 1
    ctx.fillStyle = tint
    ctx.fillRect(0, py, 512, ph)
  }
  ctx.globalAlpha = 0.2
  ctx.fillStyle = '#9e7f61'
  ctx.fillRect(0, 170, 512, 2.5)
  ctx.fillRect(0, 342, 512, 2.5)

  ctx.globalAlpha = 0.14
  for (const [kx, ky, rx, ry] of [
    [122, 84, 24, 6.5],
    [386, 258, 20, 5.5],
    [224, 428, 28, 7],
  ]) {
    ctx.beginPath()
    ctx.ellipse(kx, ky, rx, ry, 0.04, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(kx, ky, rx * 0.45, ry * 0.45, 0.04, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createWoodBumpTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 512, 512)
  for (let y = 0; y < 512; y += 2) {
    const shade = 116 + Math.floor((Math.sin(y * 0.06) * 0.5 + 0.5) * 32 + (Math.random() - 0.5) * 18)
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`
    ctx.fillRect(0, y, 512, 2)
  }
  ctx.fillStyle = '#383838'
  ctx.fillRect(0, 169, 512, 3)
  ctx.fillRect(0, 341, 512, 3)
  return new THREE.CanvasTexture(canvas)
}

export function createTileBacksplashTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(512)
  const [bCanvas, bCtx] = makeCanvas(512)
  ctx.fillStyle = '#fcfbfa'
  ctx.fillRect(0, 0, 512, 512)
  bCtx.fillStyle = '#dcdcdc'
  bCtx.fillRect(0, 0, 512, 512)

  const step = 64
  for (let tx = 0; tx < 8; tx++) {
    for (let ty = 0; ty < 8; ty++) {
      const shade = 246 + Math.floor(Math.random() * 8)
      const blueTint = Math.random() > 0.72 ? 4 : 0
      ctx.fillStyle = `rgb(${shade - blueTint}, ${shade}, ${shade + Math.floor(blueTint * 0.6)})`
      ctx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4)
    }
  }
  ctx.strokeStyle = '#d7dde2'
  ctx.lineWidth = 3.5
  bCtx.strokeStyle = '#404040'
  bCtx.lineWidth = 4
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath()
    ctx.moveTo(i, 0); ctx.lineTo(i, 512)
    ctx.moveTo(0, i); ctx.lineTo(512, i)
    ctx.stroke()

    bCtx.beginPath()
    bCtx.moveTo(i, 0); bCtx.lineTo(i, 512)
    bCtx.moveTo(0, i); bCtx.lineTo(512, i)
    bCtx.stroke()
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(3.2, 1.5)

  const bumpMap = new THREE.CanvasTexture(bCanvas)
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(3.2, 1.5)
  return { map, bumpMap }
}

export function createBrothTexture(primaryHex: string, rimHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 128)
  g.addColorStop(0, primaryHex)
  g.addColorStop(0.72, primaryHex)
  g.addColorStop(1, rimHex)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)

  for (let i = 0; i < 24; i++) {
    const x = 28 + Math.random() * 200
    const y = 28 + Math.random() * 200
    const r = 3 + Math.random() * 12
    ctx.fillStyle = 'rgba(255, 246, 222, 0.24)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.lineWidth = 1
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createAdoboSkinTexture(baseHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const r = 10 + Math.random() * 28
    const dark = Math.random() > 0.35
    const g = ctx.createRadialGradient(x, y, 2, x, y, r)
    g.addColorStop(0, dark ? 'rgba(54, 22, 8, 0.24)' : 'rgba(222, 165, 108, 0.16)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  }
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(30, 16, 10, 0.55)' : 'rgba(242, 212, 152, 0.55)'
    ctx.beginPath()
    ctx.arc(x, y, 1 + Math.random() * 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createRiceTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(256)
  const [bCanvas, bCtx] = makeCanvas(256)
  ctx.fillStyle = '#fbf9f5'
  ctx.fillRect(0, 0, 256, 256)
  bCtx.fillStyle = '#686868'
  bCtx.fillRect(0, 0, 256, 256)

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const ang = Math.random() * Math.PI
    ctx.save()
    ctx.translate(x, y); ctx.rotate(ang)
    ctx.fillStyle = Math.random() > 0.35 ? 'rgba(255,255,255,0.92)' : 'rgba(220,213,201,0.62)'
    ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 2.3, 0, 0, Math.PI * 2); ctx.fill()
    ctx.restore()

    bCtx.save()
    bCtx.translate(x, y); bCtx.rotate(ang)
    bCtx.fillStyle = '#d8d8d8'
    bCtx.beginPath(); bCtx.ellipse(0, 0, 5, 2.2, 0, 0, Math.PI * 2); bCtx.fill()
    bCtx.restore()
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  const bumpMap = new THREE.CanvasTexture(bCanvas)
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping
  return { map, bumpMap }
}

export function createCalamansiFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#75a33c'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = '#f5efd0'
  ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.fill()
  const segs = 8
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2 + 0.06
    const a1 = ((i + 1) / segs) * Math.PI * 2 - 0.06
    ctx.fillStyle = i % 2 === 0 ? '#f3da5b' : '#eccd46'
    ctx.beginPath()
    ctx.moveTo(128, 128)
    ctx.arc(128, 128, 102, a0, a1)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = '#fbf7e0'
  ctx.beginPath(); ctx.arc(128, 128, 12, 0, Math.PI * 2); ctx.fill()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createShadowCircleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124)
  g.addColorStop(0, 'rgba(66, 92, 110, 0.25)')
  g.addColorStop(0.55, 'rgba(110, 134, 150, 0.14)')
  g.addColorStop(1, 'rgba(180, 194, 204, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(canvas)
}

export function createSteamSpriteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128)
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60)
  g.addColorStop(0, 'rgba(255, 255, 255, 0.68)')
  g.addColorStop(0.5, 'rgba(242, 246, 249, 0.3)')
  g.addColorStop(1, 'rgba(242, 246, 249, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

export function createFlanCaramelTopTexture(isUbe = false): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(116, 110, 10, 128, 128, 128)
  if (isUbe) {
    g.addColorStop(0, '#cf7626')
    g.addColorStop(0.62, '#9c4814')
    g.addColorStop(1, '#713838')
  } else {
    g.addColorStop(0, '#dc872e')
    g.addColorStop(0.62, '#a85015')
    g.addColorStop(1, '#7a330a')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = 'rgba(255, 224, 166, 0.16)'
    ctx.beginPath()
    ctx.arc(36 + Math.random() * 184, 36 + Math.random() * 184, 1.5 + Math.random() * 4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(255, 244, 214, 0.28)'
  ctx.beginPath()
  ctx.ellipse(88, 78, 44, 16, -0.35, 0, Math.PI * 2)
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
  ctx.globalAlpha = 0.35
  ctx.strokeRect(10, 10, 236, 108)
  ctx.lineWidth = 1.5
  ctx.strokeRect(16, 16, 224, 96)
  ctx.globalAlpha = 1
  ctx.fillStyle = fg
  ctx.font = 'bold 42px "Jua", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, 60)
  ctx.font = 'bold 14px monospace'
  ctx.globalAlpha = 0.62
  ctx.fillText('LUTONG BAHAY', 128, 92)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Printed Filipino "Sinigang Mix" foil sachet artwork */
export function createSinigangPacketTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 384
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#fbf7ee'
  ctx.fillRect(0, 0, 256, 384)

  ctx.fillStyle = '#6c9157'
  ctx.fillRect(0, 0, 256, 78)
  ctx.fillStyle = '#d48d5d'
  ctx.fillRect(0, 78, 256, 12)

  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.setLineDash([8, 6])
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(10, 48)
  ctx.lineTo(246, 48)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 20px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('LUTONG BAHAY', 128, 30)

  ctx.fillStyle = '#334232'
  ctx.font = 'bold 38px "Jua", sans-serif'
  ctx.fillText('Sinigang', 128, 134)
  ctx.fillStyle = '#c47746'
  ctx.font = 'bold 28px "Jua", sans-serif'
  ctx.fillText('Mix', 128, 166)

  ctx.fillStyle = '#6c7782'
  ctx.font = 'bold 14px monospace'
  ctx.fillText('SA SAMPALOK', 128, 194)

  ctx.fillStyle = '#e7eef2'
  ctx.beginPath()
  ctx.arc(128, 268, 56, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#d99e4e'
  ctx.beginPath()
  ctx.arc(128, 262, 34, 0, Math.PI, true)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#8aa8ba'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(128, 262, 36, 0, Math.PI, false)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#cf4a3c'
  ctx.beginPath(); ctx.arc(108, 255, 8, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#5c914b'
  ctx.beginPath(); ctx.ellipse(142, 252, 12, 6, -0.35, 0, Math.PI * 2); ctx.fill()

  ctx.fillStyle = '#d48d5d'
  ctx.fillRect(0, 344, 256, 40)
  ctx.fillStyle = '#fff9f2'
  ctx.font = 'bold 16px monospace'
  ctx.fillText('NET WT 22g', 128, 369)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Realistic radial sliced tomato interior with seed pockets */
export function createTomatoFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#d94538'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = '#ee6d58'
  ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#c43a2e'
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    ctx.beginPath()
    ctx.ellipse(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52, 34, 24, a, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f5dd89'
    for (let s = 0; s < 3; s++) {
      ctx.beginPath()
      ctx.ellipse(
        128 + Math.cos(a) * (44 + s * 10),
        128 + Math.sin(a) * (44 + s * 10) + (s - 1) * 5,
        6, 4, a, 0, Math.PI * 2,
      )
      ctx.fill()
    }
    ctx.fillStyle = '#c43a2e'
  }
  ctx.fillStyle = '#f69e8a'
  ctx.beginPath(); ctx.arc(128, 128, 18, 0, Math.PI * 2); ctx.fill()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Translucent creamy radial labanos (daikon radish) slice texture */
export function createRadishFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128)
  g.addColorStop(0, '#fcfbf8')
  g.addColorStop(0.65, '#f4f1ea')
  g.addColorStop(0.92, '#e6e1d7')
  g.addColorStop(1, '#d9d3c7')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = 'rgba(205, 198, 185, 0.35)'
  ctx.lineWidth = 2
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(128 + Math.cos(a) * 18, 128 + Math.sin(a) * 18)
    ctx.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
