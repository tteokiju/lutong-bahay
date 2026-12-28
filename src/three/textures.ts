import * as THREE from 'three'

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
  alpha = 0.06,
  size = 256,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < speckleCount; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 0.4 + Math.random() * 1.4
    ctx.fillStyle =
      Math.random() > 0.35
        ? `rgba(48, 56, 66, ${alpha * (0.4 + Math.random() * 0.8)})`
        : `rgba(255, 255, 255, ${alpha * 1.2})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** Blue-speckled ceramic glaze inspired by the reference breakfast plate! */
export function createBlueSpecklePlateTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512)
  ctx.fillStyle = '#fbfaf7'
  ctx.fillRect(0, 0, 512, 512)
  // Soft radial glaze warmth
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 256)
  g.addColorStop(0, 'rgba(255,255,255,0.4)')
  g.addColorStop(0.85, 'rgba(235,230,222,0.18)')
  g.addColorStop(1, 'rgba(145,172,190,0.22)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)

  // Rim ring of hand-splattered muted blue ceramic specks
  for (let i = 0; i < 240; i++) {
    const ang = Math.random() * Math.PI * 2
    const rad = 148 + Math.random() * 98
    const x = 256 + Math.cos(ang) * rad
    const y = 256 + Math.sin(ang) * rad
    const r = 1.2 + Math.random() * 4.2
    ctx.fillStyle =
      Math.random() > 0.25
        ? `rgba(74, 108, 146, ${0.42 + Math.random() * 0.45})`
        : `rgba(186, 128, 86, ${0.35 + Math.random() * 0.35})`
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * (0.6 + Math.random() * 0.5), Math.random() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createWoodTexture(baseHex = '#ebdfd0', grainHex = '#c7ab8b'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 512, 512)
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.035) * 0.5 + 0.5
    ctx.fillStyle = grainHex
    ctx.globalAlpha = 0.06 + wave * 0.14 * (0.5 + Math.random() * 0.5)
    ctx.fillRect(0, y, 512, 1.6)
  }
  ctx.globalAlpha = 0.16
  ctx.fillStyle = '#9e7f61'
  ctx.fillRect(0, 170, 512, 2)
  ctx.fillRect(0, 342, 512, 2)
  ctx.globalAlpha = 1
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createTileBacksplashTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512)
  ctx.fillStyle = '#fcfbfa'
  ctx.fillRect(0, 0, 512, 512)
  const step = 64
  for (let tx = 0; tx < 8; tx++) {
    for (let ty = 0; ty < 8; ty++) {
      const shade = 247 + Math.floor(Math.random() * 7)
      ctx.fillStyle = `rgb(${shade - 2}, ${shade}, ${shade + 1})`
      ctx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4)
    }
  }
  ctx.strokeStyle = '#dce2e7'
  ctx.lineWidth = 3
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath()
    ctx.moveTo(i, 0); ctx.lineTo(i, 512)
    ctx.moveTo(0, i); ctx.lineTo(512, i)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3.2, 1.5)
  return tex
}

export function createRiceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#fcfbf8'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 620; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.random() * Math.PI)
    ctx.fillStyle = Math.random() > 0.35 ? 'rgba(255,255,255,0.94)' : 'rgba(222,216,205,0.58)'
    ctx.beginPath()
    ctx.ellipse(0, 0, 5, 2.2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

export function createCalamansiFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#6da03b'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = '#f6f2d8'
  ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.fill()
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2 + 0.06
    const a1 = ((i + 1) / 8) * Math.PI * 2 - 0.06
    ctx.fillStyle = i % 2 === 0 ? '#f4db5c' : '#eccd44'
    ctx.beginPath()
    ctx.moveTo(128, 128)
    ctx.arc(128, 128, 102, a0, a1)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = '#fcf8e4'
  ctx.beginPath(); ctx.arc(128, 128, 12, 0, Math.PI * 2); ctx.fill()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createTomatoFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#d94538'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = '#f0715a'
  ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill()
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    ctx.fillStyle = '#c43a2e'
    ctx.beginPath()
    ctx.ellipse(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52, 34, 24, a, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f6e192'
    for (let s = 0; s < 3; s++) {
      ctx.beginPath()
      ctx.ellipse(
        128 + Math.cos(a) * (44 + s * 10),
        128 + Math.sin(a) * (44 + s * 10) + (s - 1) * 5,
        5.5, 3.6, a, 0, Math.PI * 2,
      )
      ctx.fill()
    }
  }
  ctx.fillStyle = '#f7a592'
  ctx.beginPath(); ctx.arc(128, 128, 18, 0, Math.PI * 2); ctx.fill()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createRadishFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.68, '#f5f2eb')
  g.addColorStop(0.92, '#e6e1d7')
  g.addColorStop(1, '#d9d3c7')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = 'rgba(205, 198, 185, 0.3)'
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

export function createShavedIceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#f4f8fb'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 700; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const r = 1 + Math.random() * 2.5
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(255,255,255,0.9)' : 'rgba(196,218,232,0.45)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createLabelTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const key = text.toUpperCase()

  if (key.includes('ALASKA') && key.includes('EVAP')) {
    // Classic Alaska Evaporada red/white/blue can label
    ctx.fillStyle = '#c8232c'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 88, 512, 92)
    ctx.fillStyle = '#1b4785'
    ctx.fillRect(0, 180, 512, 76)
    ctx.fillStyle = '#f5c742'
    ctx.fillRect(0, 82, 512, 6)
    ctx.fillRect(0, 178, 512, 6)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 54px "Jua", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('ALASKA', 256, 58)
    ctx.fillStyle = '#c8232c'
    ctx.font = 'bold 42px "Jua", sans-serif'
    ctx.fillText('EVAPORADA', 256, 148)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('EVAPORATED FILLED MILK', 256, 224)
  } else if (key.includes('ALASKA')) {
    // Classic Alaska Condensada navy/cream can label
    ctx.fillStyle = '#1d447e'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#fbf4df'
    ctx.fillRect(0, 86, 512, 98)
    ctx.fillStyle = '#d49a38'
    ctx.fillRect(0, 80, 512, 6)
    ctx.fillRect(0, 184, 512, 6)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 54px "Jua", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('ALASKA', 256, 58)
    ctx.fillStyle = '#1d447e'
    ctx.font = 'bold 38px "Jua", sans-serif'
    ctx.fillText('CONDENSADA', 256, 148)
    ctx.fillStyle = '#fbf4df'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('SWEETENED CONDENSED MILK', 256, 224)
  } else if (key.includes('SILVER SWAN')) {
    // Classic Silver Swan Soy Sauce label (deep red, cream crest, gold trim)
    ctx.fillStyle = '#8b1e24'
    ctx.fillRect(0, 0, 512, 256)
    ctx.strokeStyle = '#e8c468'
    ctx.lineWidth = 8
    ctx.strokeRect(14, 14, 484, 228)
    ctx.fillStyle = '#fdf8ec'
    ctx.beginPath()
    ctx.ellipse(256, 128, 192, 82, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#8b1e24'
    ctx.font = 'bold 42px "Jua", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('SILVER SWAN', 256, 118)
    ctx.fillStyle = '#2d3a46'
    ctx.font = 'bold 26px sans-serif'
    ctx.fillText('SOY SAUCE · TOYO', 256, 162)
  } else if (key.includes('DATU PUTI')) {
    // Classic Datu Puti Vinegar label (warm cream, heritage green/gold/red ribbon)
    ctx.fillStyle = '#fbf6e8'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#2b6a48'
    ctx.fillRect(0, 0, 512, 64)
    ctx.fillStyle = '#c83c2b'
    ctx.fillRect(0, 198, 512, 58)
    ctx.fillStyle = '#f5c742'
    ctx.fillRect(0, 64, 512, 8)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('PHILIPPINE VINEGAR', 256, 42)
    ctx.fillStyle = '#1f4f36'
    ctx.font = 'bold 54px "Jua", sans-serif'
    ctx.fillText('DATU PUTI', 256, 148)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText('SUKA · WHITE VINEGAR', 256, 234)
  } else if (key.includes("LILY")) {
    // Classic Lily's Peanut Butter jar label (forest green & sunny yellow)
    ctx.fillStyle = '#2d7a47'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#f6d14b'
    ctx.fillRect(0, 62, 512, 132)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 22px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('CLASSIC FILIPINO', 256, 40)
    ctx.fillStyle = '#235e36'
    ctx.font = 'bold 64px "Jua", sans-serif'
    ctx.fillText("Lily's", 256, 134)
    ctx.fillStyle = '#8b3e1b'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('PEANUT BUTTER', 256, 176)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 18px sans-serif'
    ctx.fillText('CREAMY & SWEET', 256, 230)
  } else if (key.includes('DEL MONTE')) {
    // Classic Del Monte Filipino Style Tomato Sauce label
    ctx.fillStyle = '#b9261e'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#1f6a34'
    ctx.fillRect(0, 0, 512, 54)
    ctx.fillStyle = '#f5d24c'
    ctx.fillRect(0, 54, 512, 8)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 48px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText('Del Monte', 256, 126)
    ctx.fillStyle = '#fde9a6'
    ctx.font = 'bold 28px "Jua", sans-serif'
    ctx.fillText('TOMATO SAUCE', 256, 174)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 18px sans-serif'
    ctx.fillText('FILIPINO STYLE', 256, 220)
  } else if (key.includes('PATIS')) {
    // Classic Filipino Patis (Fish Sauce) label
    ctx.fillStyle = '#fdf4dc'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#c46b24'
    ctx.fillRect(0, 0, 512, 62)
    ctx.fillRect(0, 200, 512, 56)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 26px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('DATU PUTI', 256, 40)
    ctx.fillStyle = '#8b3e12'
    ctx.font = 'bold 62px "Jua", sans-serif'
    ctx.fillText('PATIS', 256, 148)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 22px sans-serif'
    ctx.fillText('FISH SAUCE', 256, 234)
  } else if (key.includes('GATA')) {
    // Creamy Philippine Coconut Milk can label
    ctx.fillStyle = '#2c7b48'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#fcfaf2'
    ctx.fillRect(0, 74, 512, 114)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('COCO MAMA', 256, 48)
    ctx.fillStyle = '#235e36'
    ctx.font = 'bold 52px "Jua", sans-serif'
    ctx.fillText('FRESH GATA', 256, 140)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('COCONUT CREAM', 256, 224)
  } else if (key.includes('CREAM')) {
    // Classic All-Purpose Cream carton/can label
    ctx.fillStyle = '#1b589c'
    ctx.fillRect(0, 0, 512, 256)
    ctx.fillStyle = '#fff9ec'
    ctx.fillRect(0, 72, 512, 116)
    ctx.fillStyle = '#d49a38'
    ctx.fillRect(0, 66, 512, 6)
    ctx.fillRect(0, 188, 512, 6)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 34px "Jua", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('NESTLE', 256, 46)
    ctx.fillStyle = '#1b589c'
    ctx.font = 'bold 42px "Jua", sans-serif'
    ctx.fillText('ALL-PURPOSE', 256, 124)
    ctx.fillStyle = '#c4772c'
    ctx.font = 'bold 34px "Jua", sans-serif'
    ctx.fillText('CREAM', 256, 168)
  } else {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 256)
    ctx.strokeStyle = fg
    ctx.lineWidth = 6
    ctx.globalAlpha = 0.28
    ctx.strokeRect(18, 18, 476, 220)
    ctx.globalAlpha = 1
    ctx.fillStyle = fg
    ctx.font = 'bold 62px "Jua", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 256, 128)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createSinigangPacketTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 384
  const ctx = canvas.getContext('2d')!
  // Iconic Knorr Sinigang sa Sampalok Mix sachet (deep green top, warm yellow/cream body, red accent!)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 384)
  bgGrad.addColorStop(0, '#2c7a3b')
  bgGrad.addColorStop(0.26, '#3b9448')
  bgGrad.addColorStop(0.27, '#f8e68c')
  bgGrad.addColorStop(1, '#f4d464')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, 256, 384)

  // Perforated tear line
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.setLineDash([8, 6])
  ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(10, 44); ctx.lineTo(246, 44); ctx.stroke()
  ctx.setLineDash([])

  // Knorr green banner crest
  ctx.fillStyle = '#1f642c'
  ctx.beginPath()
  ctx.roundRect(42, 54, 172, 48, 18)
  ctx.fill()
  ctx.strokeStyle = '#f8e68c'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.font = 'italic bold 34px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillText('Knorr', 128, 89)

  // Product title
  ctx.fillStyle = '#1e5b2b'
  ctx.font = 'bold 38px "Jua", sans-serif'
  ctx.fillText('Sinigang', 128, 146)
  ctx.fillStyle = '#c42e23'
  ctx.font = 'bold 20px "Jua", sans-serif'
  ctx.fillText('sa Sampalok Mix', 128, 174)
  ctx.fillStyle = '#5a4320'
  ctx.font = 'bold 12px sans-serif'
  ctx.fillText('WITH REAL TAMARIND', 128, 196)

  // Bowl illustration
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); ctx.arc(128, 274, 58, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#d99e4e'
  ctx.beginPath(); ctx.arc(128, 268, 36, 0, Math.PI, true); ctx.fill()
  ctx.fillStyle = '#8aa8ba'
  ctx.beginPath(); ctx.arc(128, 268, 38, 0, Math.PI, false); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#cf4a3c'
  ctx.beginPath(); ctx.arc(108, 261, 8, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#5c914b'
  ctx.beginPath(); ctx.ellipse(142, 258, 12, 6, -0.35, 0, Math.PI * 2); ctx.fill()

  ctx.fillStyle = '#c42e23'
  ctx.fillRect(0, 344, 256, 40)
  ctx.fillStyle = '#fff9f2'
  ctx.font = 'bold 16px monospace'
  ctx.fillText('ORIGINAL · 22g', 128, 369)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createShadowCircleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124)
  g.addColorStop(0, 'rgba(66, 92, 110, 0.22)')
  g.addColorStop(0.55, 'rgba(110, 134, 150, 0.12)')
  g.addColorStop(1, 'rgba(180, 194, 204, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(canvas)
}

export function createSteamSpriteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128)
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60)
  g.addColorStop(0, 'rgba(255, 255, 255, 0.65)')
  g.addColorStop(0.5, 'rgba(242, 246, 249, 0.26)')
  g.addColorStop(1, 'rgba(242, 246, 249, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

/** Linear-space organic micro-bump texture (NoColorSpace per threejs-materials-lighting). */
export function createOrganicBumpMap(grain = 90, size = 256): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size)
  const img = ctx.createImageData(size, size)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * grain
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  // Soft blotches so highlights break up organically instead of looking like plastic
  for (let k = 0; k < 48; k++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 8 + Math.random() * 24
    const g = ctx.createRadialGradient(x, y, 1, x, y, r)
    const bright = Math.random() > 0.5
    g.addColorStop(0, bright ? 'rgba(220,220,220,0.22)' : 'rgba(50,50,50,0.22)')
    g.addColorStop(1, 'rgba(128,128,128,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** Rich braised Filipino meat texture with caramelized sear patches & peppercorn/garlic flecks. */
export function createBraisedMeatTexture(baseHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const r = 10 + Math.random() * 30
    const dark = Math.random() > 0.36
    const g = ctx.createRadialGradient(x, y, 2, x, y, r)
    g.addColorStop(0, dark ? 'rgba(42, 16, 6, 0.28)' : 'rgba(226, 172, 114, 0.18)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  }
  for (let i = 0; i < 75; i++) {
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(28,14,8,0.48)' : 'rgba(244,218,166,0.42)'
    ctx.beginPath()
    ctx.arc(Math.random() * 256, Math.random() * 256, 0.9 + Math.random() * 1.7, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Golden blistered fried lumpia wrapper texture. */
export function createFriedPastryTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  const g = ctx.createLinearGradient(0, 0, 256, 256)
  g.addColorStop(0, '#d6903f')
  g.addColorStop(0.5, '#c47829')
  g.addColorStop(1, '#ab621e')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 110; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const r = 2 + Math.random() * 7
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(245, 205, 130, 0.28)' : 'rgba(110, 52, 14, 0.22)'
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 0.75, Math.random() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Organic veined leafy green texture for kangkong, cabbage & pechay. */
export function createLeafTexture(baseHex: string, veinHex = '#b7df96'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = veinHex
  ctx.globalAlpha = 0.28
  ctx.lineWidth = 5
  ctx.beginPath(); ctx.moveTo(128, 256); ctx.lineTo(128, 12); ctx.stroke()
  ctx.lineWidth = 2.4
  for (let y = 40; y < 230; y += 34) {
    ctx.beginPath()
    ctx.moveTo(128, y)
    ctx.quadraticCurveTo(78, y - 16, 24, y - 36)
    ctx.moveTo(128, y)
    ctx.quadraticCurveTo(178, y - 16, 232, y - 36)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Woven rattan texture for Philippine coaster & baskets. */
export function createRattanTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#cfa36e'
  ctx.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      const alt = ((x + y) / 16) % 2 === 0
      ctx.fillStyle = alt ? '#dfb882' : '#b88952'
      ctx.fillRect(x + 1, y + 1, 14, 14)
      ctx.strokeStyle = 'rgba(92, 58, 24, 0.25)'
      ctx.strokeRect(x + 1, y + 1, 14, 14)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

/** Blistered smoky grilled eggplant skin texture. */
export function createCharredEggplantTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = '#4b2a58'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 85; i++) {
    const x = Math.random() * 256
    const y = Math.random() * 256
    const r = 6 + Math.random() * 22
    const g = ctx.createRadialGradient(x, y, 1, x, y, r)
    g.addColorStop(0, Math.random() > 0.3 ? 'rgba(28, 22, 24, 0.65)' : 'rgba(130, 92, 62, 0.35)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Natural earthy ginger & potato peel texture with root rings. */
export function createRootSkinTexture(baseHex = '#cfa972'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256)
  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = 'rgba(110, 78, 42, 0.28)'
  ctx.lineWidth = 3
  for (let y = 14; y < 256; y += 22) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(85, y - 5, 170, y + 6, 256, y)
    ctx.stroke()
  }
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = 'rgba(92, 64, 34, 0.2)'
    ctx.beginPath()
    ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
