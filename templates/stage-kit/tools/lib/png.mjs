// ============================================================================
// tools/lib/png.mjs · 零外部依赖 PNG 编解码、确定性帧缓冲绘图、对比度/亮度/重心分析
// ============================================================================
import { createHash } from 'node:crypto'
import { deflateSync, inflateSync } from 'node:zlib'

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function makeChunk(typeStr, dataBuf) {
  const type = Buffer.from(typeStr, 'ascii')
  const lenBuf = Buffer.allocUnsafe(4)
  lenBuf.writeUInt32BE(dataBuf.length, 0)
  const crcInput = Buffer.concat([type, dataBuf])
  const crcBuf = Buffer.allocUnsafe(4)
  crcBuf.writeUInt32BE(crc32(crcInput), 0)
  return Buffer.concat([lenBuf, type, dataBuf, crcBuf])
}

export function encodePng(width, height, rgba) {
  const w = Math.max(1, width | 0)
  const h = Math.max(1, height | 0)
  const stride = w * 4
  if (!rgba || rgba.length < stride * h) {
    throw new Error(`encodePng: pixel buffer too small (${rgba ? rgba.length : 0} < ${stride * h})`)
  }
  const raw = Buffer.allocUnsafe(h * (1 + stride))
  for (let y = 0; y < h; y += 1) {
    const rowOut = y * (1 + stride)
    raw[rowOut] = 0 // filter none
    const rowIn = y * stride
    for (let x = 0; x < stride; x += 1) {
      raw[rowOut + 1 + x] = rgba[rowIn + x] & 0xff
    }
  }
  const ihdr = Buffer.allocUnsafe(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  const idat = deflateSync(raw)
  return Buffer.concat([
    PNG_SIG,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ])
}

function paethPredictor(a, b, c) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

export function decodePng(buf) {
  const data = Buffer.isBuffer(buf) ? buf : Buffer.from(buf)
  if (data.length < 8 || !data.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error('decodePng: invalid PNG signature')
  }
  let pos = 8
  let width = 0
  let height = 0
  let bitDepth = 8
  let colorType = 6
  const idatChunks = []

  while (pos + 8 <= data.length) {
    const len = data.readUInt32BE(pos)
    const type = data.toString('ascii', pos + 4, pos + 8)
    const chunkStart = pos + 8
    const chunkEnd = chunkStart + len
    if (chunkEnd + 4 > data.length) break
    const payload = data.subarray(chunkStart, chunkEnd)
    if (type === 'IHDR') {
      width = payload.readUInt32BE(0)
      height = payload.readUInt32BE(4)
      bitDepth = payload[8]
      colorType = payload[9]
    } else if (type === 'IDAT') {
      idatChunks.push(payload)
    } else if (type === 'IEND') {
      break
    }
    pos = chunkEnd + 4
  }

  if (width <= 0 || height <= 0) throw new Error('decodePng: missing IHDR')
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
    throw new Error(`decodePng: unsupported PNG format bitDepth=${bitDepth} colorType=${colorType}`)
  }

  const bpp = colorType === 6 ? 4 : 3
  const scanLen = width * bpp
  const inflated = inflateSync(Buffer.concat(idatChunks))
  const reconstructed = new Uint8Array(height * scanLen)

  for (let y = 0; y < height; y += 1) {
    const rowIn = y * (1 + scanLen)
    const filter = inflated[rowIn]
    const rowOut = y * scanLen
    const prevOut = (y - 1) * scanLen
    for (let i = 0; i < scanLen; i += 1) {
      const rawByte = inflated[rowIn + 1 + i]
      const a = i >= bpp ? reconstructed[rowOut + i - bpp] : 0
      const b = y > 0 ? reconstructed[prevOut + i] : 0
      const c = y > 0 && i >= bpp ? reconstructed[prevOut + i - bpp] : 0
      let val = rawByte
      if (filter === 1) val = (rawByte + a) & 0xff
      else if (filter === 2) val = (rawByte + b) & 0xff
      else if (filter === 3) val = (rawByte + ((a + b) >> 1)) & 0xff
      else if (filter === 4) val = (rawByte + paethPredictor(a, b, c)) & 0xff
      reconstructed[rowOut + i] = val
    }
  }

  if (colorType === 6) {
    return { width, height, rgba: new Uint8ClampedArray(reconstructed) }
  }
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let i = 0, j = 0; i < width * height; i += 1, j += 3) {
    rgba[i * 4] = reconstructed[j]
    rgba[i * 4 + 1] = reconstructed[j + 1]
    rgba[i * 4 + 2] = reconstructed[j + 2]
    rgba[i * 4 + 3] = 255
  }
  return { width, height, rgba }
}

export function hexToRgb(hex) {
  const clean = String(hex || '#ffffff').replace('#', '').trim()
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ]
  }
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ]
}

// Minimal crisp 5x7 pixel font for timecodes, titles & HUD badges
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '/': ['00001', '00010', '00100', '00100', '01000', '10000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '>': ['10000', '01000', '00100', '00010', '00100', '01000', '10000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '|': ['00100', '00100', '00100', '00100', '00100', '00100', '00100'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
}

export function createCanvas(width, height) {
  const w = Math.max(1, width | 0)
  const h = Math.max(1, height | 0)
  const data = new Uint8ClampedArray(w * h * 4)

  function blendPixel(x, y, r, g, b, alpha) {
    if (x < 0 || x >= w || y < 0 || y >= h || alpha <= 0) return
    const idx = (y * w + x) * 4
    const a = Math.min(1, Math.max(0, alpha))
    const inv = 1 - a
    data[idx] = Math.round(data[idx] * inv + r * a)
    data[idx + 1] = Math.round(data[idx + 1] * inv + g * a)
    data[idx + 2] = Math.round(data[idx + 2] * inv + b * a)
    data[idx + 3] = 255
  }

  function addPixel(x, y, r, g, b, alpha) {
    if (x < 0 || x >= w || y < 0 || y >= h || alpha <= 0) return
    const idx = (y * w + x) * 4
    const a = Math.min(1, Math.max(0, alpha))
    data[idx] = Math.min(255, Math.round(data[idx] + r * a))
    data[idx + 1] = Math.min(255, Math.round(data[idx + 1] + g * a))
    data[idx + 2] = Math.min(255, Math.round(data[idx + 2] + b * a))
    data[idx + 3] = 255
  }

  return {
    width: w,
    height: h,
    data,
    clear(r = 12, g = 14, b = 22, a = 255) {
      for (let i = 0; i < data.length; i += 4) {
        data[i] = r
        data[i + 1] = g
        data[i + 2] = b
        data[i + 3] = a
      }
    },
    fillGradient(topRgb, bottomRgb) {
      for (let y = 0; y < h; y += 1) {
        const t = h > 1 ? y / (h - 1) : 0
        const r = Math.round(topRgb[0] + (bottomRgb[0] - topRgb[0]) * t)
        const g = Math.round(topRgb[1] + (bottomRgb[1] - topRgb[1]) * t)
        const b = Math.round(topRgb[2] + (bottomRgb[2] - topRgb[2]) * t)
        for (let x = 0; x < w; x += 1) {
          const idx = (y * w + x) * 4
          data[idx] = r
          data[idx + 1] = g
          data[idx + 2] = b
          data[idx + 3] = 255
        }
      }
    },
    fillRect(x, y, rw, rh, rgb, alpha = 1) {
      const [r, g, b] = rgb
      const x0 = Math.max(0, Math.floor(x))
      const y0 = Math.max(0, Math.floor(y))
      const x1 = Math.min(w, Math.ceil(x + rw))
      const y1 = Math.min(h, Math.ceil(y + rh))
      for (let py = y0; py < y1; py += 1) {
        for (let px = x0; px < x1; px += 1) {
          blendPixel(px, py, r, g, b, alpha)
        }
      }
    },
    strokeRect(x, y, rw, rh, rgb, alpha = 1, border = 1) {
      this.fillRect(x, y, rw, border, rgb, alpha)
      this.fillRect(x, y + rh - border, rw, border, rgb, alpha)
      this.fillRect(x, y, border, rh, rgb, alpha)
      this.fillRect(x + rw - border, y, border, rh, rgb, alpha)
    },
    fillCircle(cx, cy, radius, rgb, alpha = 1) {
      const [r, g, b] = rgb
      const rCeil = Math.ceil(radius + 1)
      const x0 = Math.max(0, Math.floor(cx - rCeil))
      const x1 = Math.min(w - 1, Math.ceil(cx + rCeil))
      const y0 = Math.max(0, Math.floor(cy - rCeil))
      const y1 = Math.min(h - 1, Math.ceil(cy + rCeil))
      for (let py = y0; py <= y1; py += 1) {
        for (let px = x0; px <= x1; px += 1) {
          const d = Math.hypot(px - cx, py - cy)
          if (d <= radius) {
            const edge = Math.min(1, radius - d + 0.5)
            blendPixel(px, py, r, g, b, alpha * edge)
          }
        }
      }
    },
    drawGlow(cx, cy, radius, rgb, intensity = 0.65) {
      const [r, g, b] = rgb
      const rCeil = Math.ceil(radius)
      const x0 = Math.max(0, Math.floor(cx - rCeil))
      const x1 = Math.min(w - 1, Math.ceil(cx + rCeil))
      const y0 = Math.max(0, Math.floor(cy - rCeil))
      const y1 = Math.min(h - 1, Math.ceil(cy + rCeil))
      for (let py = y0; py <= y1; py += 1) {
        for (let px = x0; px <= x1; px += 1) {
          const d = Math.hypot(px - cx, py - cy)
          if (d < radius) {
            const falloff = Math.pow(1 - d / radius, 2.2) * intensity
            addPixel(px, py, r, g, b, falloff)
          }
        }
      }
    },
    drawLine(x1, y1, x2, y2, thickness, rgb, alpha = 1) {
      const [r, g, b] = rgb
      const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.5))
      const half = Math.max(0.5, thickness * 0.5)
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps
        const px = x1 + (x2 - x1) * u
        const py = y1 + (y2 - y1) * u
        const x0 = Math.max(0, Math.floor(px - half))
        const xMax = Math.min(w - 1, Math.ceil(px + half))
        const y0 = Math.max(0, Math.floor(py - half))
        const yMax = Math.min(h - 1, Math.ceil(py + half))
        for (let yy = y0; yy <= yMax; yy += 1) {
          for (let xx = x0; xx <= xMax; xx += 1) {
            if (Math.hypot(xx - px, yy - py) <= half) {
              blendPixel(xx, yy, r, g, b, alpha)
            }
          }
        }
      }
    },
    drawText5x7(text, x, y, scale = 1, rgb = [248, 250, 252], alpha = 1) {
      const up = String(text || '').toUpperCase()
      const s = Math.max(1, Math.round(scale))
      let cursor = Math.round(x)
      for (let i = 0; i < up.length; i += 1) {
        const glyph = FONT_5X7[up[i]] || FONT_5X7[' ']
        for (let gy = 0; gy < 7; gy += 1) {
          const row = glyph[gy]
          for (let gx = 0; gx < 5; gx += 1) {
            if (row[gx] === '1') {
              this.fillRect(cursor + gx * s, Math.round(y) + gy * s, s, s, rgb, alpha)
            }
          }
        }
        cursor += 6 * s
      }
    },
    blit(srcRgba, srcW, srcH, dstX, dstY) {
      for (let y = 0; y < srcH; y += 1) {
        const dy = dstY + y
        if (dy < 0 || dy >= h) continue
        for (let x = 0; x < srcW; x += 1) {
          const dx = dstX + x
          if (dx < 0 || dx >= w) continue
          const si = (y * srcW + x) * 4
          const di = (dy * w + dx) * 4
          data[di] = srcRgba[si]
          data[di + 1] = srcRgba[si + 1]
          data[di + 2] = srcRgba[si + 2]
          data[di + 3] = 255
        }
      }
    },
    toBuffer() {
      return encodePng(w, h, data)
    },
  }
}

export function analyzeFrame(width, height, rgba) {
  const totalPixels = Math.max(1, width * height)
  let sumLuma = 0
  let sumR = 0
  let sumG = 0
  let sumB = 0
  let nearBlack = 0
  const lumaBuf = new Float32Array(totalPixels)

  for (let i = 0; i < totalPixels; i += 1) {
    const idx = i * 4
    const r = rgba[idx] / 255
    const g = rgba[idx + 1] / 255
    const b = rgba[idx + 2] / 255
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    lumaBuf[i] = luma
    sumLuma += luma
    sumR += r
    sumG += g
    sumB += b
    if (luma < 0.03) nearBlack += 1
  }

  const meanLuma = sumLuma / totalPixels
  const threshold = Math.max(0.22, meanLuma * 1.45)
  let weightSum = 0
  let wx = 0
  let wy = 0
  let maxLuma = 0
  let maxIdx = 0

  for (let i = 0; i < totalPixels; i += 1) {
    const l = lumaBuf[i]
    if (l > maxLuma) {
      maxLuma = l
      maxIdx = i
    }
    if (l >= threshold) {
      const y = Math.floor(i / width)
      const x = i - y * width
      const w = l - threshold + 0.02
      weightSum += w
      wx += (width > 1 ? x / (width - 1) : 0.5) * w
      wy += (height > 1 ? y / (height - 1) : 0.5) * w
    }
  }

  let centroidX = 0.5
  let centroidY = 0.5
  if (weightSum > 0) {
    centroidX = wx / weightSum
    centroidY = wy / weightSum
  } else {
    const my = Math.floor(maxIdx / width)
    const mx = maxIdx - my * width
    centroidX = width > 1 ? mx / (width - 1) : 0.5
    centroidY = height > 1 ? my / (height - 1) : 0.5
  }

  return {
    mean_luma: Number(meanLuma.toFixed(4)),
    near_black_ratio: Number((nearBlack / totalPixels).toFixed(4)),
    mean_rgb: [
      Number((sumR / totalPixels).toFixed(4)),
      Number((sumG / totalPixels).toFixed(4)),
      Number((sumB / totalPixels).toFixed(4)),
    ],
    hero_centroid_xy: [Number(centroidX.toFixed(4)), Number(centroidY.toFixed(4))],
    sha256: createHash('sha256').update(rgba).digest('hex'),
  }
}

export function frameDiffMetrics(rgbaA, rgbaB) {
  const len = Math.min(rgbaA.length, rgbaB.length)
  if (len === 0) return { mean_abs_diff: 0, changed_ratio: 0 }
  const pixels = Math.floor(len / 4)
  let sumDiff = 0
  let changed = 0
  for (let i = 0; i < pixels; i += 1) {
    const idx = i * 4
    const dr = Math.abs(rgbaA[idx] - rgbaB[idx])
    const dg = Math.abs(rgbaA[idx + 1] - rgbaB[idx + 1])
    const db = Math.abs(rgbaA[idx + 2] - rgbaB[idx + 2])
    const d = (dr + dg + db) / (3 * 255)
    sumDiff += d
    if (d > 0.015) changed += 1
  }
  return {
    mean_abs_diff: Number((sumDiff / pixels).toFixed(5)),
    changed_ratio: Number((changed / pixels).toFixed(4)),
  }
}

export function blendFrames(rgbaA, rgbaB, width, height, transition = 'cross_dissolve', progress = 0.5) {
  const p = Math.min(1, Math.max(0, progress))
  const t = p * p * (3 - 2 * p)
  const out = new Uint8ClampedArray(width * height * 4)

  if (transition === 'hard_cut' || transition === 'cut_on_action') {
    out.set(p < 0.5 ? rgbaA : rgbaB)
    return out
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4
      if (transition === 'mask_wipe') {
        const edge = x / Math.max(1, width - 1)
        const alpha = Math.min(1, Math.max(0, (t * 1.16 - edge) / 0.16))
        out[idx] = Math.round(rgbaA[idx] * (1 - alpha) + rgbaB[idx] * alpha)
        out[idx + 1] = Math.round(rgbaA[idx + 1] * (1 - alpha) + rgbaB[idx + 1] * alpha)
        out[idx + 2] = Math.round(rgbaA[idx + 2] * (1 - alpha) + rgbaB[idx + 2] * alpha)
        out[idx + 3] = 255
      } else if (transition === 'light_flash') {
        const flash = Math.exp(-Math.pow((p - 0.5) * 4.5, 2)) * 210
        const src = p < 0.5 ? rgbaA : rgbaB
        out[idx] = Math.min(255, Math.round(src[idx] + flash))
        out[idx + 1] = Math.min(255, Math.round(src[idx + 1] + flash))
        out[idx + 2] = Math.min(255, Math.round(src[idx + 2] + flash))
        out[idx + 3] = 255
      } else if (transition === 'dip_to_black') {
        const dip = p < 0.5 ? 1 - p * 2 : (p - 0.5) * 2
        const src = p < 0.5 ? rgbaA : rgbaB
        out[idx] = Math.round(src[idx] * dip)
        out[idx + 1] = Math.round(src[idx + 1] * dip)
        out[idx + 2] = Math.round(src[idx + 2] * dip)
        out[idx + 3] = 255
      } else {
        out[idx] = Math.round(rgbaA[idx] * (1 - t) + rgbaB[idx] * t)
        out[idx + 1] = Math.round(rgbaA[idx + 1] * (1 - t) + rgbaB[idx + 1] * t)
        out[idx + 2] = Math.round(rgbaA[idx + 2] * (1 - t) + rgbaB[idx + 2] * t)
        out[idx + 3] = 255
      }
    }
  }
  return out
}

export function compositeSideBySide(panels) {
  if (!Array.isArray(panels) || panels.length === 0) return null
  const pad = 12
  const headerH = 26
  const maxH = Math.max(...panels.map((p) => p.height))
  const totalW = panels.reduce((sum, p) => sum + p.width, 0) + pad * (panels.length + 1)
  const totalH = maxH + headerH + pad * 2
  const canvas = createCanvas(totalW, totalH)
  canvas.clear(18, 22, 34, 255)

  let cursorX = pad
  for (const panel of panels) {
    canvas.drawText5x7(panel.label || '', cursorX, pad + 6, 2, [226, 232, 240], 1)
    canvas.strokeRect(cursorX - 1, pad + headerH - 1, panel.width + 2, panel.height + 2, [71, 85, 105], 1, 1)
    canvas.blit(panel.rgba, panel.width, panel.height, cursorX, pad + headerH)
    cursorX += panel.width + pad
  }
  return canvas.toBuffer()
}

export function buildContactSheet(frames, cols = 4) {
  if (!Array.isArray(frames) || frames.length === 0) return null
  const cellW = frames[0].width
  const cellH = frames[0].height
  const pad = 8
  const labelH = 16
  const c = Math.max(1, cols | 0)
  const rows = Math.ceil(frames.length / c)
  const totalW = c * (cellW + pad) + pad
  const totalH = rows * (cellH + labelH + pad) + pad
  const canvas = createCanvas(totalW, totalH)
  canvas.clear(14, 17, 26, 255)

  frames.forEach((f, idx) => {
    const col = idx % c
    const row = Math.floor(idx / c)
    const x = pad + col * (cellW + pad)
    const y = pad + row * (cellH + labelH + pad)
    canvas.blit(f.rgba, f.width, f.height, x, y)
    canvas.drawText5x7(f.label || '', x + 2, y + cellH + 4, 1, [203, 213, 225], 1)
  })
  return canvas.toBuffer()
}
