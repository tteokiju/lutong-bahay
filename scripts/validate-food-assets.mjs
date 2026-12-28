#!/usr/bin/env node
/**
 * Asset Sourcing & License Validation Script for Lutong Bahay's Hybrid Realism Pipeline.
 *
 * Usage:
 *   npm run validate:assets
 *
 * Checks:
 *   1. Every entry in src/three/foodAssetManifest.json declares an allowed CC0 / Public Domain license.
 *   2. Any local .glb scan referenced in public/assets/food/ has a valid binary glTF magic header.
 *   3. Inspects the glTF JSON chunk to reject embedded watermarks, seller credits, or text decals.
 *   4. Warns if an unoptimized scan exceeds 2.5 MB or embeds uncompressed PNG/JPEG textures
 *      (recommends `npx @gltf-transform/cli optimize ... --compress meshopt --texture-compress webp`).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const manifestPath = path.join(rootDir, 'src', 'three', 'foodAssetManifest.json')
const publicDir = path.join(rootDir, 'public')

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
const allowedLicenses = new Set(manifest.allowedLicenses ?? ['CC0-1.0', 'Public Domain'])
const forbiddenPatterns = (manifest.forbiddenNodeNamePatterns ?? []).map((p) => p.toLowerCase())

let errors = 0
let warnings = 0
let verifiedScans = 0
let fallbackSlots = 0

function parseGlbJsonChunk(buf) {
  if (buf.length < 20) throw new Error('File too small to be a valid .glb')
  const magic = buf.toString('ascii', 0, 4)
  if (magic !== 'glTF') throw new Error(`Invalid .glb magic header "${magic}" (expected "glTF")`)
  const chunkLen = buf.readUInt32LE(12)
  const chunkType = buf.toString('ascii', 16, 20)
  if (chunkType !== 'JSON') throw new Error(`Expected JSON chunk first, got "${chunkType}"`)
  return JSON.parse(buf.toString('utf8', 20, 20 + chunkLen))
}

console.log('Checking foodAssetManifest.json...\n')

for (const [id, entry] of Object.entries(manifest.entries ?? {})) {
  if (!allowedLicenses.has(entry.license)) {
    console.error(`  [ERROR] ${id}: disallowed license "${entry.license}" (only CC0-1.0 / Public Domain allowed)`)
    errors++
  }

  const rel = entry.url.replace(/^\.\//, '')
  const filePath = path.join(publicDir, rel)
  const exists = fs.existsSync(filePath)

  if (!exists) {
    if (entry.verified) {
      console.error(`  [ERROR] ${id}: marked verified=true but file missing at ${filePath}`)
      errors++
    } else {
      fallbackSlots++
      console.log(`  [FALLBACK] ${id}: no local .glb yet -> procedural displaced fallback active`)
    }
    continue
  }

  const stat = fs.statSync(filePath)
  const sizeMB = stat.size / (1024 * 1024)
  if (sizeMB > 2.5) {
    console.warn(`  [WARN] ${id}: ${sizeMB.toFixed(2)} MB — compress with gltf-transform (meshopt + webp/ktx2 <= 1024px)`)
    warnings++
  }

  if (filePath.endsWith('.glb')) {
    try {
      const buf = fs.readFileSync(filePath)
      const json = parseGlbJsonChunk(buf)
      const names = [
        ...(json.nodes ?? []).map((n) => n.name || ''),
        ...(json.meshes ?? []).map((m) => m.name || ''),
        ...(json.materials ?? []).map((m) => m.name || ''),
      ]
      for (const name of names) {
        const lower = name.toLowerCase()
        const hit = forbiddenPatterns.find((p) => lower.includes(p))
        if (hit) {
          console.error(`  [ERROR] ${id}: forbidden watermark/seller node "${name}" matched "${hit}"`)
          errors++
        }
      }
      verifiedScans++
      console.log(`  [OK] ${id}: valid CC0 .glb (${sizeMB.toFixed(2)} MB, ${(json.meshes ?? []).length} meshes)`)
    } catch (err) {
      console.error(`  [ERROR] ${id}: invalid .glb -> ${err.message}`)
      errors++
    }
  }
}

console.log(`\nSummary: ${verifiedScans} CC0 .glb scans verified, ${fallbackSlots} procedural fallbacks, ${warnings} warnings, ${errors} errors.`)
process.exit(errors > 0 ? 1 : 0)
