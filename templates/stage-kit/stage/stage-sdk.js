// ============================================================================
// stage-sdk.js · 灵感片场 v2.0 确定性动画原语与时间轴桥接 SDK（零外部依赖）
// ----------------------------------------------------------------------------
// 特点：
//   1. 所有随机、噪声与物理弹簧均为纯函数闭式解（零 Math.random / 零帧累加漂移）
//      任意时刻 seek(t) 均 100% 幂等可复现。
//   2. 内置 2.5D 透视相机、关键帧平滑轨道、程序化 Web Audio 音景与父窗口 postMessage 桥接。
//   3. 暴露唯一最小契约：
//      window.__STAGE__ = { version: 2, title, duration, fps, width, height, acts, seek(t), play(), pause() }
// ============================================================================
;(function (global) {
  'use strict'

  function clamp(v, min, max) {
    var lo = min === undefined ? 0 : min
    var hi = max === undefined ? 1 : max
    return v < lo ? lo : (v > hi ? hi : v)
  }

  function lerp(a, b, u) {
    return a + (b - a) * u
  }

  function invLerp(a, b, v) {
    var span = b - a
    if (Math.abs(span) < 1e-8) return 0
    return clamp((v - a) / span, 0, 1)
  }

  function remap(v, inMin, inMax, outMin, outMax) {
    return lerp(outMin, outMax, invLerp(inMin, inMax, v))
  }

  function smoothstep(edge0, edge1, x) {
    var t = invLerp(edge0, edge1, x)
    return t * t * (3 - 2 * t)
  }

  // ---- 确定性哈希与伪随机源（严禁 Math.random） ----
  function hash(seed) {
    var str = String(seed === undefined ? 0 : seed)
    var h = 2166136261 >>> 0
    for (var i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i)
      h = Math.imul(h, 16777619) >>> 0
    }
    return (h >>> 0) / 4294967296
  }

  function createRng(seed) {
    var state = Math.floor(hash(seed) * 4294967295) >>> 0
    if (state === 0) state = 0x6d2b79f5
    return function next() {
      state = (state + 0x6d2b79f5) >>> 0
      var t = Math.imul(state ^ (state >>> 15), 1 | state)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  function noise1D(x, seed) {
    var s = seed === undefined ? 'n1' : String(seed)
    var i = Math.floor(x)
    var f = x - i
    var u = f * f * (3 - 2 * f)
    var a = hash(s + ':' + i) * 2 - 1
    var b = hash(s + ':' + (i + 1)) * 2 - 1
    return lerp(a, b, u)
  }

  function noise2D(x, y, seed) {
    var s = seed === undefined ? 'n2' : String(seed)
    var xi = Math.floor(x)
    var yi = Math.floor(y)
    var xf = x - xi
    var yf = y - yi
    var u = xf * xf * (3 - 2 * xf)
    var v = yf * yf * (3 - 2 * yf)
    var aa = hash(s + ':' + xi + ',' + yi) * 2 - 1
    var ba = hash(s + ':' + (xi + 1) + ',' + yi) * 2 - 1
    var ab = hash(s + ':' + xi + ',' + (yi + 1)) * 2 - 1
    var bb = hash(s + ':' + (xi + 1) + ',' + (yi + 1)) * 2 - 1
    return lerp(lerp(aa, ba, u), lerp(ab, bb, u), v)
  }

  // ---- 缓动曲线与迪士尼物理原语 ----
  function easeExpoOut(u) {
    var x = clamp(u, 0, 1)
    return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)
  }

  function easeInOutCubic(u) {
    var x = clamp(u, 0, 1)
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
  }

  function easeOutBack(u, overshoot) {
    var x = clamp(u, 0, 1)
    var ov = overshoot === undefined ? 0.04 : overshoot
    var c1 = clamp(ov, 0.01, 0.14) * 38
    var c3 = c1 + 1
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
  }

  /**
   * 闭式解析解阻尼谐振子弹簧（任意 t 一步求值，100% seek(t) 幂等）
   */
  function spring(localT, opts) {
    var o = opts || {}
    var from = typeof o.from === 'number' ? o.from : 0
    var to = typeof o.to === 'number' ? o.to : 1
    if (localT <= 0) return from
    var k = typeof o.stiffness === 'number' && o.stiffness > 0 ? o.stiffness : 180
    var c = typeof o.damping === 'number' && o.damping >= 0 ? o.damping : 18
    var m = typeof o.mass === 'number' && o.mass > 0 ? o.mass : 1
    var v0 = typeof o.velocity === 'number' ? o.velocity : 0
    var x0 = from - to
    var w0 = Math.sqrt(k / m)
    var zeta = c / (2 * Math.sqrt(k * m))
    var t = localT

    if (zeta < 1) {
      var wd = w0 * Math.sqrt(1 - zeta * zeta)
      var envelope = Math.exp(-zeta * w0 * t)
      var sinTerm = ((zeta * w0 * x0 + v0) / wd) * Math.sin(wd * t)
      var cosTerm = x0 * Math.cos(wd * t)
      return to + envelope * (cosTerm + sinTerm)
    }
    if (Math.abs(zeta - 1) < 1e-4) {
      var e = Math.exp(-w0 * t)
      return to + e * (x0 + (v0 + w0 * x0) * t)
    }
    var s = Math.sqrt(zeta * zeta - 1)
    var r1 = -w0 * (zeta - s)
    var r2 = -w0 * (zeta + s)
    var c2 = (v0 - r1 * x0) / (r2 - r1)
    var c1 = x0 - c2
    return to + c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t)
  }

  function anticipate(u, pullback, overshoot) {
    var x = clamp(u, 0, 1)
    var pb = pullback === undefined ? 0.08 : pullback
    var ov = overshoot === undefined ? 0.035 : overshoot
    var split = 0.18
    if (x <= split) {
      return -pb * Math.sin((x / split) * Math.PI * 0.5)
    }
    var main = (x - split) / (1 - split)
    return lerp(-pb, 1, easeOutBack(main, ov))
  }

  function squashStretch(velocity, intensity) {
    var k = clamp(velocity, -1, 1) * clamp(intensity === undefined ? 0.14 : intensity, 0, 0.35)
    var sx = Math.max(0.65, 1 + k)
    var sy = 1 / sx
    return { sx: sx, sy: sy }
  }

  function arcPoint(p0, p1, u, bend) {
    var b = bend === undefined ? 0.18 : bend
    var dx = p1.x - p0.x
    var dy = p1.y - p0.y
    var cx = (p0.x + p1.x) * 0.5 - dy * b
    var cy = (p0.y + p1.y) * 0.5 + dx * b
    var inv = 1 - u
    return {
      x: inv * inv * p0.x + 2 * inv * u * cx + u * u * p1.x,
      y: inv * inv * p0.y + 2 * inv * u * cy + u * u * p1.y,
    }
  }

  function stagger(localT, index, step, dur, startT) {
    var st = step === undefined ? 0.14 : step
    var d = Math.max(1e-4, dur === undefined ? 0.6 : dur)
    var s0 = startT === undefined ? 0 : startT
    return easeExpoOut(clamp((localT - s0 - index * st) / d, 0, 1))
  }

  // ---- 2.5D 透视相机与关键帧轨道 ----
  function createCamera(opts) {
    var o = opts || {}
    var width = o.width || 1920
    var height = o.height || 1080
    var fov = o.fov || 800
    return {
      width: width,
      height: height,
      fov: fov,
      project: function project(x, y, z, cam) {
        var c = cam || { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, zoom: 1 }
        var px = x - (c.x || 0)
        var py = y - (c.y || 0)
        var pz = z - (c.z || 0)
        var yaw = c.yaw || 0
        var pitch = c.pitch || 0
        if (yaw !== 0) {
          var cy = Math.cos(yaw)
          var sy = Math.sin(yaw)
          var rx = px * cy + pz * sy
          pz = -px * sy + pz * cy
          px = rx
        }
        if (pitch !== 0) {
          var cp = Math.cos(pitch)
          var sp = Math.sin(pitch)
          var ry = py * cp - pz * sp
          pz = py * sp + pz * cp
          py = ry
        }
        var denom = fov + pz
        if (denom <= 20) {
          return { x: width * 0.5, y: height * 0.5, scale: 0, depthBlur: 12, visible: false, z: pz }
        }
        var scale = (fov * (c.zoom || 1)) / denom
        var focusZ = c.focusZ === undefined ? 0 : c.focusZ
        var depthBlur = clamp(Math.abs(pz - focusZ) / 680, 0, 1) * 10
        return {
          x: width * 0.5 + px * scale,
          y: height * 0.5 + py * scale,
          scale: scale,
          depthBlur: depthBlur,
          visible: true,
          z: pz,
        }
      },
    }
  }

  function evalKeyframes(keyframes, t) {
    if (!Array.isArray(keyframes) || keyframes.length === 0) return {}
    if (t <= keyframes[0].t) return Object.assign({}, keyframes[0])
    var last = keyframes[keyframes.length - 1]
    if (t >= last.t) return Object.assign({}, last)
    for (var i = 0; i < keyframes.length - 1; i += 1) {
      var a = keyframes[i]
      var b = keyframes[i + 1]
      if (t >= a.t && t <= b.t) {
        var rawU = invLerp(a.t, b.t, t)
        var easeFn = typeof b.ease === 'function' ? b.ease : easeInOutCubic
        var u = easeFn(rawU)
        var out = { t: t }
        var keys = Object.keys(a)
        for (var j = 0; j < keys.length; j += 1) {
          var k = keys[j]
          if (k === 't' || k === 'ease') continue
          if (typeof a[k] === 'number' && typeof b[k] === 'number') {
            out[k] = lerp(a[k], b[k], u)
          } else {
            out[k] = u < 0.5 ? a[k] : b[k]
          }
        }
        return out
      }
    }
    return Object.assign({}, last)
  }

  // ---- 调式、音高锚点与和弦工具 ----
  var NOTE_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  var SCALE_INTERVALS = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    pentatonic: [0, 2, 4, 7, 9],
    minor_pentatonic: [0, 3, 5, 7, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
  }
  var CHORD_INTERVALS = {
    maj: [0, 4, 7],
    min: [0, 3, 7],
    maj7: [0, 4, 7, 11],
    min7: [0, 3, 7, 10],
    maj9: [0, 4, 7, 11, 14],
    min9: [0, 3, 7, 10, 14],
    sus2: [0, 2, 7],
    sus4: [0, 5, 7],
    add9: [0, 4, 7, 14],
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (Number(midi) - 69) / 12)
  }

  function noteToMidi(note) {
    if (typeof note === 'number' && isFinite(note)) return note
    var m = String(note || '').trim().match(/^([A-Ga-g])([#b]?)(-?\d+)$/)
    if (!m) return NaN
    var base = NOTE_SEMITONES[m[1].toUpperCase()]
    if (base === undefined) return NaN
    var acc = m[2] === '#' ? 1 : (m[2] === 'b' ? -1 : 0)
    var oct = parseInt(m[3], 10)
    return (oct + 1) * 12 + base + acc
  }

  function noteToFreq(note) {
    if (typeof note === 'number' && isFinite(note) && note > 0) return note
    var midi = noteToMidi(note)
    if (!isFinite(midi)) return 440
    return midiToFreq(midi)
  }

  function scaleNotes(root, mode, octaves) {
    var rootMidi = typeof root === 'number' && isFinite(root)
      ? Math.round(69 + 12 * Math.log(root / 440) / Math.LN2)
      : noteToMidi(root === undefined ? 'D3' : root)
    if (!isFinite(rootMidi)) rootMidi = 50
    var intervals = SCALE_INTERVALS[String(mode || 'minor').toLowerCase()] || SCALE_INTERVALS.minor
    var octCount = Math.max(1, Math.min(5, Math.round(octaves === undefined ? 2 : octaves)))
    var out = []
    for (var o = 0; o < octCount; o += 1) {
      for (var i = 0; i < intervals.length; i += 1) {
        out.push(midiToFreq(rootMidi + o * 12 + intervals[i]))
      }
    }
    return out
  }

  function chordFreqs(root, quality) {
    var rootMidi = typeof root === 'number' && isFinite(root)
      ? Math.round(69 + 12 * Math.log(root / 440) / Math.LN2)
      : noteToMidi(root === undefined ? 'D3' : root)
    if (!isFinite(rootMidi)) rootMidi = 50
    var intervals = CHORD_INTERVALS[String(quality || 'maj').toLowerCase()] || CHORD_INTERVALS.maj
    var out = []
    for (var i = 0; i < intervals.length; i += 1) {
      out.push(midiToFreq(rootMidi + intervals[i]))
    }
    return out
  }

  var music = {
    SCALE_INTERVALS: SCALE_INTERVALS,
    CHORD_INTERVALS: CHORD_INTERVALS,
    midiToFreq: midiToFreq,
    noteToFreq: noteToFreq,
    scaleNotes: scaleNotes,
    chordFreqs: chordFreqs,
  }

  // ---- 标准 48kHz 16-bit 立体声 WAV 编码器（含 1-LSB TPDF 抖动） ----
  function encodeWav(pcm, seed) {
    var sr = Math.max(8000, Math.round(Number((pcm && pcm.sampleRate) || 48000)))
    var left = pcm && pcm.left ? pcm.left : new Float32Array(0)
    var right = pcm && pcm.right ? pcm.right : left
    var length = Math.max(0, Math.min(left.length, right.length, pcm && typeof pcm.length === 'number' ? pcm.length : left.length))
    var dataBytes = length * 4
    var buf = new ArrayBuffer(44 + dataBytes)
    var bytes = new Uint8Array(buf)
    var view = new DataView(buf)

    function writeAscii(offset, str) {
      for (var i = 0; i < str.length; i += 1) bytes[offset + i] = str.charCodeAt(i)
    }
    writeAscii(0, 'RIFF')
    view.setUint32(4, 36 + dataBytes, true)
    writeAscii(8, 'WAVE')
    writeAscii(12, 'fmt ')
    view.setUint32(16, 16, true) // PCM chunk size
    view.setUint16(20, 1, true) // PCM format
    view.setUint16(22, 2, true) // stereo
    view.setUint32(24, sr, true)
    view.setUint32(28, sr * 4, true) // byte rate
    view.setUint16(32, 4, true) // block align
    view.setUint16(34, 16, true) // bits per sample
    writeAscii(36, 'data')
    view.setUint32(40, dataBytes, true)

    var ditherRng = createRng((seed || 'wav') + ':dither')
    var off = 44
    for (var n = 0; n < length; n += 1) {
      var l = n === 0 ? 0 : left[n]
      var r = n === 0 ? 0 : right[n]
      if (!isFinite(l)) l = 0
      if (!isFinite(r)) r = 0
      if (n > 0) {
        l += (ditherRng() - ditherRng()) / 32768
        r += (ditherRng() - ditherRng()) / 32768
      }
      var cl = clamp(l, -1, 1)
      var cr = clamp(r, -1, 1)
      var il = cl < 0 ? Math.round(cl * 32768) : Math.round(cl * 32767)
      var ir = cr < 0 ? Math.round(cr * 32768) : Math.round(cr * 32767)
      view.setInt16(off, clamp(il, -32768, 32767), true)
      view.setInt16(off + 2, clamp(ir, -32768, 32767), true)
      off += 4
    }
    return bytes
  }

  // ---- 确定性 DSP 同源双渲染合成与立体声母带引擎 ----
  function createScore(spec) {
    var cfg = spec || {}
    var duration = typeof cfg.duration === 'number' && cfg.duration > 0 ? cfg.duration : 12
    var defaultSr = typeof cfg.sampleRate === 'number' && cfg.sampleRate >= 8000 ? Math.round(cfg.sampleRate) : 48000
    var seed = String(cfg.seed === undefined ? 'score-v1' : cfg.seed)
    var masterGain = typeof cfg.masterGain === 'number' && isFinite(cfg.masterGain) ? clamp(cfg.masterGain, 0, 2) : 1.0
    var reverbMix = typeof cfg.reverbMix === 'number' && isFinite(cfg.reverbMix) ? clamp(cfg.reverbMix, 0, 1.2) : 0.28
    var delayMix = typeof cfg.delayMix === 'number' && isFinite(cfg.delayMix) ? clamp(cfg.delayMix, 0, 1.0) : 0.16
    var bpm = typeof cfg.bpm === 'number' && cfg.bpm > 20 && cfg.bpm < 300 ? cfg.bpm : 110
    var tailFade = typeof cfg.tailFade === 'number' && cfg.tailFade >= 0 ? cfg.tailFade : 0.25

    var events = []
    var vacuums = []
    var cachedPcm = null
    var cachedSr = 0

    function invalidate() {
      cachedPcm = null
      cachedSr = 0
    }

    function panGains(pan) {
      var p = clamp(typeof pan === 'number' && isFinite(pan) ? pan : 0, -1, 1)
      var theta = (p + 1) * Math.PI * 0.25
      return { l: Math.cos(theta), r: Math.sin(theta) }
    }

    function resolveFreqList(freqs) {
      if (Array.isArray(freqs)) {
        var arr = []
        for (var i = 0; i < freqs.length; i += 1) arr.push(noteToFreq(freqs[i]))
        return arr.length > 0 ? arr : [220]
      }
      return [noteToFreq(freqs)]
    }

    function addEvent(ev) {
      events.push(ev)
      invalidate()
      return api
    }

    function computeVacuumFactor(tSec) {
      var factor = 1.0
      for (var i = 0; i < vacuums.length; i += 1) {
        var v = vacuums[i]
        var fIn = Math.max(0.01, v.fadeIn)
        var fOut = Math.max(0.01, v.fadeOut)
        if (tSec <= v.t0 - fIn || tSec >= v.t1 + fOut) continue
        var env = 1.0
        if (tSec < v.t0) {
          env = smoothstep(v.t0 - fIn, v.t0, tSec)
        } else if (tSec > v.t1) {
          env = 1 - smoothstep(v.t1, v.t1 + fOut, tSec)
        }
        var cur = 1 - env * v.depth
        if (cur < factor) factor = cur
      }
      return clamp(factor, 0.005, 1.0)
    }

    function applyVacuumToBuffers(bufL, bufR, sr, addShimmer) {
      if (vacuums.length === 0) return
      var total = bufL.length
      for (var n = 0; n < total; n += 1) {
        var t = n / sr
        var f = computeVacuumFactor(t)
        if (f < 0.9999) {
          bufL[n] *= f
          bufR[n] *= f
          if (addShimmer) {
            for (var vi = 0; vi < vacuums.length; vi += 1) {
              var vac = vacuums[vi]
              if (vac.shimmer > 0 && t >= vac.t0 && t <= vac.t1) {
                var midEnv = Math.sin(clamp((t - vac.t0) / Math.max(0.01, vac.t1 - vac.t0), 0, 1) * Math.PI)
                var sVal = Math.sin(2 * Math.PI * vac.shimmerFreq * t) * vac.shimmer * midEnv
                bufL[n] += sVal * 0.9
                bufR[n] += sVal * 1.1
              }
            }
          }
        }
      }
    }

    function renderEvent(ev, idx, sr, dryL, dryR, sendL, sendR) {
      var total = dryL.length
      var t0 = Math.max(0, Number(ev.t0 || 0))
      var startIdx = Math.floor(t0 * sr)
      if (startIdx >= total) return
      var rng = createRng(seed + ':' + idx + ':' + ev.type)
      var gain = typeof ev.gain === 'number' && isFinite(ev.gain) ? ev.gain : 0.3
      var send = clamp(typeof ev.send === 'number' && isFinite(ev.send) ? ev.send : 0.3, 0, 1)
      var pg = panGains(ev.pan)

      if (ev.type === 'pad') {
        var dur = Math.max(0.05, Number(ev.dur || 2.0))
        var nCount = Math.min(total - startIdx, Math.floor(dur * sr))
        var freqs = ev.freqs
        var detune = typeof ev.detune === 'number' ? ev.detune : 0.0022
        var attack = Math.max(0.01, Math.min(dur * 0.45, Number(ev.attack === undefined ? Math.min(0.45, dur * 0.25) : ev.attack)))
        var release = Math.max(0.02, Math.min(dur * 0.55, Number(ev.release === undefined ? Math.min(0.75, dur * 0.35) : ev.release)))
        var norm = gain / Math.max(1, Math.sqrt(freqs.length))
        for (var i = 0; i < nCount; i += 1) {
          var lt = i / sr
          var env = 1
          if (lt < attack) env = Math.pow(Math.sin((lt / attack) * Math.PI * 0.5), 2)
          else if (lt > dur - release) env = Math.pow(Math.sin(clamp((dur - lt) / release, 0, 1) * Math.PI * 0.5), 2)
          var sl = 0
          var srr = 0
          for (var fi = 0; fi < freqs.length; fi += 1) {
            var f = freqs[fi]
            var phaseOff = fi * 0.73
            var fl = f * (1 - detune)
            var fr = f * (1 + detune)
            sl += Math.sin(2 * Math.PI * fl * lt + phaseOff) * 0.68
              + Math.sin(4 * Math.PI * fl * lt + phaseOff * 1.3) * 0.22
              + Math.sin(6 * Math.PI * fl * lt + phaseOff * 0.7) * 0.1
            srr += Math.sin(2 * Math.PI * fr * lt + phaseOff + 0.4) * 0.68
              + Math.sin(4 * Math.PI * fr * lt + phaseOff * 1.3 + 0.3) * 0.22
              + Math.sin(6 * Math.PI * fr * lt + phaseOff * 0.7 + 0.2) * 0.1
          }
          var outL = sl * norm * env * pg.l
          var outR = srr * norm * env * pg.r
          var pos = startIdx + i
          dryL[pos] += outL
          dryR[pos] += outR
          if (send > 0) {
            sendL[pos] += outL * send
            sendR[pos] += outR * send
          }
        }
        return
      }

      if (ev.type === 'pluck') {
        var pDur = Math.max(0.08, Number(ev.dur || 0.85))
        var pLen = Math.min(total - startIdx, Math.floor(pDur * sr))
        var pf = clamp(noteToFreq(ev.freq), 40, sr * 0.32)
        var period = Math.max(2, Math.round(sr / pf))
        var delayBuf = new Float32Array(period)
        var damping = clamp(ev.damping === undefined ? 0.992 : ev.damping, 0.9, 0.9995)
        var bright = clamp(ev.brightness === undefined ? 0.7 : ev.brightness, 0.1, 1)
        var prevInit = 0
        for (var k = 0; k < period; k += 1) {
          var wn = rng() * 2 - 1
          prevInit = prevInit + bright * (wn - prevInit)
          delayBuf[k] = prevInit
        }
        var ptr = 0
        var lastS = 0
        for (var pn = 0; pn < pLen; pn += 1) {
          var pLt = pn / sr
          var cur = delayBuf[ptr]
          var nextVal = delayBuf[(ptr + 1) % period]
          var filtered = (cur + nextVal) * 0.5 * damping
          delayBuf[ptr] = filtered
          ptr = (ptr + 1) % period
          var pEnv = smoothstep(0, 0.002, pLt) * Math.exp(-pLt * (1.8 / pDur))
          var val = (cur * 0.85 + lastS * 0.15) * gain * pEnv
          lastS = cur
          var pPos = startIdx + pn
          var pL = val * pg.l
          var pR = val * pg.r
          dryL[pPos] += pL
          dryR[pPos] += pR
          if (send > 0) {
            sendL[pPos] += pL * send
            sendR[pPos] += pR * send
          }
        }
        return
      }

      if (ev.type === 'glass') {
        var gDur = Math.max(0.08, Number(ev.dur || 1.1))
        var gLen = Math.min(total - startIdx, Math.floor(gDur * sr))
        var gf = clamp(noteToFreq(ev.freq), 60, sr * 0.25)
        var ratios = [1.0, 2.0, 3.01, 4.1]
        var amps = [0.62, 0.26, 0.16, 0.08]
        var decays = [2.6, 5.4, 8.2, 12.0]
        for (var gn = 0; gn < gLen; gn += 1) {
          var gLt = gn / sr
          var att = Math.min(1, gLt / 0.003)
          var sig = 0
          for (var hi = 0; hi < ratios.length; hi += 1) {
            var hf = gf * ratios[hi]
            if (hf < sr * 0.45) {
              sig += Math.sin(2 * Math.PI * hf * gLt) * amps[hi] * Math.exp(-gLt * decays[hi])
            }
          }
          // subtle crystalline attack transient
          sig += (rng() * 2 - 1) * 0.18 * Math.exp(-gLt * 180)
          var gOut = sig * att * gain
          var gPos = startIdx + gn
          var gL = gOut * pg.l
          var gR = gOut * pg.r
          dryL[gPos] += gL
          dryR[gPos] += gR
          if (send > 0) {
            sendL[gPos] += gL * send
            sendR[gPos] += gR * send
          }
        }
        return
      }

      if (ev.type === 'kick' || ev.type === 'impact') {
        var isImpact = ev.type === 'impact'
        var kDur = Math.max(0.08, Number(ev.dur || (isImpact ? 0.72 : 0.36)))
        var kLen = Math.min(total - startIdx, Math.floor(kDur * sr))
        var fStart = Number(ev.f0 || (isImpact ? 165 : 150))
        var fEnd = Number(ev.f1 || (isImpact ? 38 : 42))
        var sweepRate = isImpact ? 18 : 26
        var kPhase = 0
        var lpState = 0
        for (var kn = 0; kn < kLen; kn += 1) {
          var kLt = kn / sr
          var freqNow = fEnd + (fStart - fEnd) * Math.exp(-kLt * sweepRate)
          kPhase += (2 * Math.PI * freqNow) / sr
          var bodyEnv = Math.exp(-kLt * (isImpact ? 4.8 : 8.5))
          var body = Math.sin(kPhase) * bodyEnv
          var click = (rng() * 2 - 1) * Math.exp(-kLt * 240) * (isImpact ? 0.42 : 0.28)
          var air = 0
          if (isImpact) {
            var nIn = rng() * 2 - 1
            lpState += 0.08 * (nIn - lpState)
            air = lpState * Math.exp(-kLt * 7.5) * 0.65
          }
          var kOut = (body * 0.92 + click + air) * gain * Math.min(1, kLt / 0.0015)
          var kPos = startIdx + kn
          dryL[kPos] += kOut * pg.l
          dryR[kPos] += kOut * pg.r
          if (send > 0) {
            sendL[kPos] += kOut * pg.l * send
            sendR[kPos] += kOut * pg.r * send
          }
        }
        return
      }

      if (ev.type === 'riser' || ev.type === 'whoosh') {
        var isRiser = ev.type === 'riser'
        var wDur = Math.max(0.06, Number(ev.dur || 1.2))
        var wLen = Math.min(total - startIdx, Math.floor(wDur * sr))
        var wf0 = clamp(Number(ev.f0 || (isRiser ? 180 : 280)), 40, sr * 0.38)
        var wf1 = clamp(Number(ev.f1 || (isRiser ? 2600 : 1800)), 40, sr * 0.38)
        var q = clamp(Number(ev.q || (isRiser ? 2.4 : 1.8)), 0.6, 8)
        var panEnd = typeof ev.panEnd === 'number' && isFinite(ev.panEnd) ? ev.panEnd : (typeof ev.pan === 'number' ? ev.pan : 0)
        var mode = ev.filter || 'bandpass'
        var ic1eq = 0
        var ic2eq = 0
        var tonePhase = 0
        for (var wn = 0; wn < wLen; wn += 1) {
          var u = wn / Math.max(1, wLen - 1)
          var lt2 = wn / sr
          var fc = wf0 * Math.pow(wf1 / wf0, u)
          // Stable Chamberlin SVF
          var fCoeff = clamp(2 * Math.sin(Math.PI * Math.min(fc, sr * 0.22) / sr), 0.001, 0.92)
          var damp = 1 / q
          var inp = rng() * 2 - 1
          var hp = inp - damp * ic1eq - ic2eq
          var bp = ic1eq + fCoeff * hp
          var lp = ic2eq + fCoeff * bp
          ic1eq = clamp(bp, -4, 4)
          ic2eq = clamp(lp, -4, 4)
          var filt = mode === 'lowpass' ? lp : (mode === 'highpass' ? hp : bp)
          var wEnv
          if (isRiser) {
            var tailCut = 1 - smoothstep(wDur - 0.015, wDur, lt2)
            wEnv = Math.pow(u, 1.85) * tailCut
          } else {
            wEnv = Math.pow(Math.sin(u * Math.PI), 1.4)
          }
          var tone = 0
          if (isRiser) {
            tonePhase += (2 * Math.PI * (fc * 0.5)) / sr
            var tri = (2 / Math.PI) * Math.asin(Math.sin(tonePhase))
            tone = (Math.sin(tonePhase) * 0.6 + tri * 0.4) * 0.36
          }
          var pNow = panGains(lerp(typeof ev.pan === 'number' ? ev.pan : 0, panEnd, u))
          var wOut = (filt * 0.85 + tone) * wEnv * gain
          var wPos = startIdx + wn
          dryL[wPos] += wOut * pNow.l
          dryR[wPos] += wOut * pNow.r
          if (send > 0) {
            sendL[wPos] += wOut * pNow.l * send
            sendR[wPos] += wOut * pNow.r * send
          }
        }
        return
      }

      if (ev.type === 'tick') {
        var tkDur = Math.max(0.01, Number(ev.dur || 0.032))
        var tkLen = Math.min(total - startIdx, Math.floor(tkDur * sr))
        var tkFreq = clamp(noteToFreq(ev.freq || 3400), 400, sr * 0.38)
        var prevX = 0
        var prevY = 0
        for (var tn = 0; tn < tkLen; tn += 1) {
          var tLt = tn / sr
          var raw = (rng() * 2 - 1) * 0.55 + Math.sin(2 * Math.PI * tkFreq * tLt) * 0.45
          // Simple high-pass
          var hpOut = raw - prevX + 0.82 * prevY
          prevX = raw
          prevY = hpOut
          var tEnv = Math.min(1, tLt / 0.0008) * Math.exp(-tLt * (7.5 / tkDur))
          var tOut = hpOut * tEnv * gain
          var tPos = startIdx + tn
          dryL[tPos] += tOut * pg.l
          dryR[tPos] += tOut * pg.r
          if (send > 0) {
            sendL[tPos] += tOut * pg.l * send
            sendR[tPos] += tOut * pg.r * send
          }
        }
      }
    }

    function computeRms(bufL, bufR) {
      var n = bufL.length
      if (n === 0) return 0
      var sum = 0
      var active = 0
      for (var i = 0; i < n; i += 1) {
        var e = (bufL[i] * bufL[i] + bufR[i] * bufR[i]) * 0.5
        if (e > 1e-7) {
          sum += e
          active += 1
        }
      }
      return active > 0 ? Math.sqrt(sum / active) : 0
    }

    function renderSchroederReverb(inL, inR, sr) {
      var n = inL.length
      var outL = new Float32Array(n)
      var outR = new Float32Array(n)
      var scale = sr / 48000
      var combBase = [1557, 1617, 1491, 1422]
      var apBase = [225, 556]
      var feedback = 0.76
      var damp = 0.32

      function makeComb(len) {
        return { buf: new Float32Array(Math.max(16, Math.round(len * scale))), idx: 0, store: 0 }
      }
      function makeAllpass(len) {
        return { buf: new Float32Array(Math.max(8, Math.round(len * scale))), idx: 0 }
      }

      var combsL = combBase.map(function (l) { return makeComb(l) })
      var combsR = combBase.map(function (l) { return makeComb(l + 23) })
      var apsL = apBase.map(function (l) { return makeAllpass(l) })
      var apsR = apBase.map(function (l) { return makeAllpass(l + 23) })

      function processChannel(val, combs, aps) {
        var sum = 0
        for (var c = 0; c < combs.length; c += 1) {
          var cb = combs[c]
          var out = cb.buf[cb.idx]
          cb.store = out * (1 - damp) + cb.store * damp
          cb.buf[cb.idx] = val + cb.store * feedback
          cb.idx += 1
          if (cb.idx >= cb.buf.length) cb.idx = 0
          sum += out
        }
        var sig = sum * 0.25
        for (var a = 0; a < aps.length; a += 1) {
          var ap = aps[a]
          var bufOut = ap.buf[ap.idx]
          var next = bufOut - sig
          ap.buf[ap.idx] = sig + bufOut * 0.5
          ap.idx += 1
          if (ap.idx >= ap.buf.length) ap.idx = 0
          sig = next
        }
        return sig
      }

      for (var i = 0; i < n; i += 1) {
        outL[i] = processChannel(inL[i], combsL, apsL)
        outR[i] = processChannel(inR[i], combsR, apsR)
      }
      return { l: outL, r: outR }
    }

    function renderPingPongDelay(inL, inR, sr) {
      var n = inL.length
      var outL = new Float32Array(n)
      var outR = new Float32Array(n)
      var delaySec = clamp((60 / bpm) * 0.375, 0.12, 0.55)
      var dLen = Math.max(32, Math.round(delaySec * sr))
      var bufL = new Float32Array(dLen)
      var bufR = new Float32Array(dLen)
      var ptr = 0
      var lpL = 0
      var lpR = 0
      var fb = 0.34
      for (var i = 0; i < n; i += 1) {
        var rL = bufL[ptr]
        var rR = bufR[ptr]
        lpL += 0.36 * (rL - lpL)
        lpR += 0.36 * (rR - lpR)
        bufL[ptr] = inL[i] * 0.7 + lpR * fb
        bufR[ptr] = inR[i] * 0.7 + lpL * fb
        outL[i] = lpL
        outR[i] = lpR
        ptr += 1
        if (ptr >= dLen) ptr = 0
      }
      return { l: outL, r: outR }
    }

    function render(sampleRate) {
      var sr = Math.max(8000, Math.round(Number(sampleRate || defaultSr)))
      if (cachedPcm && cachedSr === sr) return cachedPcm

      var total = Math.max(2, Math.ceil(duration * sr))
      var dryL = new Float32Array(total)
      var dryR = new Float32Array(total)
      var sendL = new Float32Array(total)
      var sendR = new Float32Array(total)

      for (var i = 0; i < events.length; i += 1) {
        renderEvent(events[i], i, sr, dryL, dryR, sendL, sendR)
      }

      // Apply vacuum attenuation prior to reverb/delay buses
      applyVacuumToBuffers(dryL, dryR, sr, false)
      applyVacuumToBuffers(sendL, sendR, sr, false)

      var rev = reverbMix > 0 ? renderSchroederReverb(sendL, sendR, sr) : null
      var dly = delayMix > 0 ? renderPingPongDelay(sendL, sendR, sr) : null

      var dryRms = computeRms(dryL, dryR)
      var revScale = 0
      if (rev) {
        var revRms = computeRms(rev.l, rev.r)
        if (revRms > 1e-6 && dryRms > 1e-6) {
          revScale = clamp((dryRms * reverbMix) / revRms, 0, 2.0)
        } else {
          revScale = reverbMix
        }
      }
      var dlyScale = 0
      if (dly) {
        var dlyRms = computeRms(dly.l, dly.r)
        if (dlyRms > 1e-6 && dryRms > 1e-6) {
          dlyScale = clamp((dryRms * delayMix) / dlyRms, 0, 1.5)
        } else {
          dlyScale = delayMix
        }
      }

      var outL = new Float32Array(total)
      var outR = new Float32Array(total)
      for (var m = 0; m < total; m += 1) {
        var l = dryL[m] + (rev ? rev.l[m] * revScale : 0) + (dly ? dly.l[m] * dlyScale : 0)
        var r = dryR[m] + (rev ? rev.r[m] * revScale : 0) + (dly ? dly.r[m] * dlyScale : 0)
        outL[m] = l
        outR[m] = r
      }

      // Re-apply vacuum to suppress reverb/delay tails inside the breath gap + optional shimmer
      applyVacuumToBuffers(outL, outR, sr, true)

      // Soft-knee tape saturation glue
      var drive = 1.18
      var tanhNorm = Math.tanh(drive)
      var peak = 0
      for (var s = 0; s < total; s += 1) {
        var sl = isFinite(outL[s]) ? Math.tanh(outL[s] * drive * masterGain) / tanhNorm : 0
        var srr = isFinite(outR[s]) ? Math.tanh(outR[s] * drive * masterGain) / tanhNorm : 0
        outL[s] = sl
        outR[s] = srr
        var absL = Math.abs(sl)
        var absR = Math.abs(srr)
        if (absL > peak) peak = absL
        if (absR > peak) peak = absR
      }

      // Safe peak normalization (~0.88 / -1 dBFS, max boost <= 3x)
      if (peak > 1e-6) {
        var targetPeak = 0.88
        var gainFactor = peak > targetPeak ? (targetPeak / peak) : Math.min(3.0, targetPeak / peak)
        for (var g = 0; g < total; g += 1) {
          outL[g] *= gainFactor
          outR[g] *= gainFactor
        }
      }

      // Frame 0 absolute silence + 4ms fade-in + cosine tail fade-out
      var fadeInSamples = Math.min(total, Math.max(1, Math.round(0.004 * sr)))
      var fadeOutSamples = Math.min(total, Math.max(0, Math.round(Math.min(tailFade, duration * 0.2) * sr)))
      outL[0] = 0
      outR[0] = 0
      for (var fi = 1; fi < fadeInSamples; fi += 1) {
        var uIn = fi / fadeInSamples
        outL[fi] *= uIn
        outR[fi] *= uIn
      }
      if (fadeOutSamples > 1) {
        var foStart = total - fadeOutSamples
        for (var fo = 0; fo < fadeOutSamples; fo += 1) {
          var uOut = 0.5 * (1 + Math.cos((fo / (fadeOutSamples - 1)) * Math.PI))
          outL[foStart + fo] *= uOut
          outR[foStart + fo] *= uOut
        }
      }

      cachedPcm = {
        sampleRate: sr,
        channels: 2,
        length: total,
        duration: duration,
        left: outL,
        right: outR,
      }
      cachedSr = sr
      return cachedPcm
    }

    function toWav(sampleRate) {
      return encodeWav(render(sampleRate || defaultSr), seed)
    }

    var api = {
      duration: duration,
      sampleRate: defaultSr,
      seed: seed,
      bpm: bpm,
      pad: function pad(t0, dur, freqs, opts) {
        var o = opts || {}
        return addEvent(Object.assign({}, o, { type: 'pad', t0: t0, dur: dur, freqs: resolveFreqList(freqs) }))
      },
      pluck: function pluck(t0, freq, opts) {
        var o = opts || {}
        return addEvent(Object.assign({}, o, { type: 'pluck', t0: t0, freq: noteToFreq(freq) }))
      },
      glass: function glass(t0, freq, opts) {
        var o = opts || {}
        return addEvent(Object.assign({}, o, { type: 'glass', t0: t0, freq: noteToFreq(freq) }))
      },
      kick: function kick(t0, opts) {
        var o = opts || {}
        return addEvent(Object.assign({ send: 0, gain: 0.62 }, o, { type: 'kick', t0: t0 }))
      },
      impact: function impact(t0, opts) {
        var o = opts || {}
        return addEvent(Object.assign({ send: 0, gain: 0.72 }, o, { type: 'impact', t0: t0 }))
      },
      riser: function riser(t0, dur, f0, f1, opts) {
        var o = opts || {}
        return addEvent(Object.assign({ gain: 0.28, send: 0.35 }, o, { type: 'riser', t0: t0, dur: dur, f0: f0, f1: f1 }))
      },
      whoosh: function whoosh(t0, dur, f0, f1, opts) {
        var o = opts || {}
        return addEvent(Object.assign({ gain: 0.26, send: 0.32 }, o, { type: 'whoosh', t0: t0, dur: dur, f0: f0, f1: f1 }))
      },
      tick: function tick(t0, opts) {
        var o = opts || {}
        return addEvent(Object.assign({ gain: 0.24, send: 0.12 }, o, { type: 'tick', t0: t0 }))
      },
      vacuum: function vacuum(t0, t1, opts) {
        var o = opts || {}
        var s = Math.max(0, Number(t0 || 0))
        var e = Math.max(s + 0.02, Number(t1 || s + 0.35))
        vacuums.push({
          t0: s,
          t1: e,
          depth: clamp(o.depth === undefined ? 0.94 : o.depth, 0, 1),
          fadeIn: Math.max(0.015, Number(o.fadeIn === undefined ? 0.08 : o.fadeIn)),
          fadeOut: Math.max(0.015, Number(o.fadeOut === undefined ? 0.05 : o.fadeOut)),
          shimmer: Math.max(0, Number(o.shimmer === undefined ? 0.012 : o.shimmer)),
          shimmerFreq: Math.max(200, Number(o.shimmerFreq === undefined ? 2640 : o.shimmerFreq)),
        })
        invalidate()
        return api
      },
      render: render,
      synthesize: render,
      toWav: toWav,
      renderAudioWav: toWav,
    }
    return api
  }

  var AudioScore = {
    music: music,
    createScore: createScore,
    encodeWav: encodeWav,
  }

  // ---- 零素材程序化 Web Audio 音景引擎 ----
  function createSoundscape(config) {
    var cfg = config || {}
    var audioCtx = null
    var masterGain = null
    var muted = cfg.muted !== undefined ? Boolean(cfg.muted) : false
    var baseFreq = cfg.baseFreq || 110
    var activeNodes = []

    function ensureContext() {
      if (audioCtx) return audioCtx
      var Ctor = global.AudioContext || global.webkitAudioContext
      if (!Ctor) return null
      try {
        audioCtx = new Ctor()
        masterGain = audioCtx.createGain()
        masterGain.gain.value = muted ? 0 : (typeof cfg.volume === 'number' ? cfg.volume : 0.14)
        masterGain.connect(audioCtx.destination)
      } catch (e) {
        return null
      }
      return audioCtx
    }

    function stopAll() {
      for (var i = 0; i < activeNodes.length; i += 1) {
        try { activeNodes[i].stop() } catch (e) { /* noop */ }
        try { activeNodes[i].disconnect() } catch (e) { /* noop */ }
      }
      activeNodes = []
    }

    return {
      setMuted: function setMuted(m) {
        muted = Boolean(m)
        if (masterGain && audioCtx) {
          try { masterGain.gain.setTargetAtTime(muted ? 0 : (cfg.volume || 0.14), audioCtx.currentTime, 0.04) } catch (e) { /* noop */ }
        }
      },
      isMuted: function isMuted() { return muted },
      triggerChime: function triggerChime(ratio, dur) {
        if (muted) return
        var ctx = ensureContext()
        if (!ctx || !masterGain) return
        if (ctx.state === 'suspended') {
          try { ctx.resume() } catch (e) { /* noop */ }
        }
        var now = ctx.currentTime
        var osc = ctx.createOscillator()
        var gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(baseFreq * (ratio || 2), now)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.exponentialRampToValueAtTime(0.32, now + 0.03)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (dur || 0.7))
        osc.connect(gain)
        gain.connect(masterGain)
        osc.start(now)
        osc.stop(now + (dur || 0.75))
        activeNodes.push(osc)
      },
      startPulse: function startPulse() {
        stopAll()
      },
      stopAll: stopAll,
    }
  }

  // ---- 统一挂载器与父窗口 postMessage 桥接 ----
  function mount(spec) {
    var cfg = spec || {}
    var duration = typeof cfg.duration === 'number' && cfg.duration > 0 ? cfg.duration : 12
    var fps = typeof cfg.fps === 'number' && cfg.fps > 0 ? cfg.fps : 60
    var width = typeof cfg.width === 'number' && cfg.width > 0 ? cfg.width : 1920
    var height = typeof cfg.height === 'number' && cfg.height > 0 ? cfg.height : 1080
    var title = typeof cfg.title === 'string' && cfg.title ? cfg.title : 'Untitled Stage'
    var acts = Array.isArray(cfg.acts) ? cfg.acts.slice() : []
    var renderFn = typeof cfg.render === 'function' ? cfg.render : function () {}
    var soundscape = cfg.soundscape || null
    var score = cfg.score && typeof cfg.score.render === 'function' ? cfg.score : null
    var customRenderWav = typeof cfg.renderAudioWav === 'function' ? cfg.renderAudioWav : null
    var hasAudio = Boolean(score || soundscape || customRenderWav)

    var currentTime = 0
    var playing = false
    var rate = 1
    var muted = cfg.muted !== undefined ? Boolean(cfg.muted) : (soundscape ? soundscape.isMuted() : false)
    var rafId = null
    var lastFrameWall = 0
    var lastTickSent = 0
    var lastActIdx = -1

    // ---- AudioBuffer 采样级同步播放器（仅当传入 score 时启用） ----
    var audioCtx = null
    var audioBuffer = null
    var audioSource = null
    var scoreGain = null
    var audioUnlocked = false

    function stopScoreSource() {
      if (audioSource) {
        try { audioSource.stop() } catch (e) { /* noop */ }
        try { audioSource.disconnect() } catch (e) { /* noop */ }
        audioSource = null
      }
    }

    function ensureScoreAudio() {
      if (!score) return null
      if (!audioCtx) {
        var Ctor = global.AudioContext || global.webkitAudioContext
        if (!Ctor) return null
        try {
          audioCtx = new Ctor()
          scoreGain = audioCtx.createGain()
          scoreGain.gain.value = muted ? 0 : 1
          scoreGain.connect(audioCtx.destination)
        } catch (e) {
          return null
        }
      }
      if (!audioBuffer && audioCtx) {
        try {
          var pcm = score.render(audioCtx.sampleRate || score.sampleRate || 48000)
          var buf = audioCtx.createBuffer(2, pcm.length, pcm.sampleRate)
          if (typeof buf.copyToChannel === 'function') {
            buf.copyToChannel(pcm.left, 0)
            buf.copyToChannel(pcm.right, 1)
          } else {
            buf.getChannelData(0).set(pcm.left)
            buf.getChannelData(1).set(pcm.right)
          }
          audioBuffer = buf
        } catch (e) {
          return null
        }
      }
      audioUnlocked = Boolean(audioCtx && audioCtx.state === 'running')
      return audioCtx
    }

    function startAudioFrom(offsetSec) {
      if (!score || muted) return
      var ctx = ensureScoreAudio()
      if (!ctx || !audioBuffer || !scoreGain) return
      if (ctx.state !== 'running') return
      audioUnlocked = true
      stopScoreSource()
      try {
        var src = ctx.createBufferSource()
        src.buffer = audioBuffer
        src.playbackRate.value = rate
        scoreGain.gain.value = muted ? 0 : 1
        src.connect(scoreGain)
        var maxOff = Math.max(0, audioBuffer.duration - 0.005)
        var off = clamp(offsetSec, 0, maxOff)
        src.start(ctx.currentTime, off)
        audioSource = src
      } catch (e) {
        audioSource = null
      }
    }

    function unlockAudio() {
      if (!score) {
        if (soundscape && !muted && typeof soundscape.triggerChime === 'function') {
          audioUnlocked = true
        }
        return Promise.resolve(audioUnlocked)
      }
      var ctx = ensureScoreAudio()
      if (!ctx) return Promise.resolve(false)
      if (ctx.state === 'running') {
        audioUnlocked = true
        if (playing && !muted && !audioSource) startAudioFrom(currentTime)
        postTick(true)
        return Promise.resolve(true)
      }
      if (typeof ctx.resume !== 'function') return Promise.resolve(false)
      try {
        return ctx.resume().then(function () {
          audioUnlocked = ctx.state === 'running'
          if (audioUnlocked && playing && !muted) startAudioFrom(currentTime)
          postTick(true)
          return audioUnlocked
        }, function () {
          return false
        })
      } catch (e) {
        return Promise.resolve(false)
      }
    }

    function actIndexFor(t) {
      for (var i = 0; i < acts.length; i += 1) {
        var a = acts[i]
        var start = typeof a.start === 'number' ? a.start : 0
        var end = typeof a.end === 'number' ? a.end : duration
        if (t >= start && t <= end) return i
      }
      return -1
    }

    function postTick(force) {
      if (!global.parent || global.parent === global) return
      var now = Date.now()
      if (!force && now - lastTickSent < 45) return
      lastTickSent = now
      try {
        global.parent.postMessage({
          type: 'dca:stage:tick',
          version: 2,
          title: title,
          duration: duration,
          fps: fps,
          width: width,
          height: height,
          acts: acts,
          currentTime: currentTime,
          playing: playing,
          rate: rate,
          muted: muted,
          audioUnlocked: audioUnlocked,
          hasAudio: hasAudio,
        }, '*')
      } catch (e) { /* noop */ }
    }

    function drawCurrent(withAudio) {
      try {
        renderFn(currentTime, {
          duration: duration,
          fps: fps,
          width: width,
          height: height,
          acts: acts,
          progress: clamp(currentTime / duration, 0, 1),
          playing: playing,
          sdk: StageSDK,
        })
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('[StageSDK] render error:', err)
        }
      }
      if (withAudio && !score && soundscape && !muted) {
        var ai = actIndexFor(currentTime)
        if (ai !== -1 && ai !== lastActIdx) {
          lastActIdx = ai
          var ratios = [2, 2.5, 3, 3.75, 4]
          soundscape.triggerChime(ratios[ai % ratios.length], 0.85)
        }
      }
    }

    function seek(t) {
      var target = typeof t === 'number' && isFinite(t) ? clamp(t, 0, duration) : 0
      currentTime = target
      lastFrameWall = typeof performance !== 'undefined' ? performance.now() : Date.now()
      lastActIdx = actIndexFor(currentTime)
      drawCurrent(false)
      if (score && playing && !muted && audioUnlocked) {
        startAudioFrom(currentTime)
      }
      postTick(true)
      return currentTime
    }

    function stepLoop(now) {
      if (!playing) return
      var wall = typeof now === 'number' ? now : (typeof performance !== 'undefined' ? performance.now() : Date.now())
      var dt = Math.min(0.1, Math.max(0, (wall - lastFrameWall) / 1000))
      lastFrameWall = wall
      currentTime += dt * rate
      if (currentTime >= duration) {
        currentTime = 0
        lastActIdx = -1
        if (score && !muted && audioUnlocked) {
          startAudioFrom(0)
        }
      }
      drawCurrent(true)
      postTick(false)
      if (typeof global.requestAnimationFrame === 'function') {
        rafId = global.requestAnimationFrame(stepLoop)
      }
    }

    function play() {
      if (playing) {
        if (score && !muted && !audioSource) unlockAudio()
        return
      }
      playing = true
      lastFrameWall = typeof performance !== 'undefined' ? performance.now() : Date.now()
      if (score && !muted) {
        if (audioUnlocked) startAudioFrom(currentTime)
        else unlockAudio()
      }
      postTick(true)
      if (typeof global.requestAnimationFrame === 'function') {
        rafId = global.requestAnimationFrame(stepLoop)
      }
    }

    function pause() {
      playing = false
      if (rafId !== null && typeof global.cancelAnimationFrame === 'function') {
        global.cancelAnimationFrame(rafId)
      }
      rafId = null
      stopScoreSource()
      if (soundscape) soundscape.stopAll()
      postTick(true)
    }

    function setRate(nextRate) {
      var r = Number(nextRate)
      if (!isFinite(r) || r <= 0) return
      rate = clamp(r, 0.25, 4)
      if (audioSource && audioSource.playbackRate) {
        try { audioSource.playbackRate.value = rate } catch (e) { /* noop */ }
      }
      postTick(true)
    }

    function setMuted(nextMuted) {
      muted = Boolean(nextMuted)
      if (soundscape) soundscape.setMuted(muted)
      if (score) {
        if (scoreGain && audioCtx) {
          try { scoreGain.gain.setTargetAtTime(muted ? 0 : 1, audioCtx.currentTime, 0.015) } catch (e) { /* noop */ }
        }
        if (muted) {
          stopScoreSource()
        } else if (playing) {
          if (audioUnlocked) startAudioFrom(currentTime)
          else unlockAudio()
        } else {
          unlockAudio()
        }
      }
      postTick(true)
    }

    var renderAudioWavFn = customRenderWav
      ? function renderAudioWav(sr) { return customRenderWav(sr || 48000) }
      : (score ? function renderAudioWav(sr) { return score.toWav(sr || 48000) } : null)

    var stageApi = {
      version: 2,
      title: title,
      duration: duration,
      fps: fps,
      width: width,
      height: height,
      acts: acts,
      seek: seek,
      play: play,
      pause: pause,
      setRate: setRate,
      setMuted: setMuted,
      unlockAudio: unlockAudio,
      getState: function getState() {
        return {
          version: 2,
          title: title,
          duration: duration,
          fps: fps,
          width: width,
          height: height,
          acts: acts,
          currentTime: currentTime,
          playing: playing,
          rate: rate,
          muted: muted,
          audioUnlocked: audioUnlocked,
          hasAudio: hasAudio,
        }
      },
    }
    if (renderAudioWavFn) {
      stageApi.renderAudioWav = renderAudioWavFn
    }

    global.__STAGE__ = stageApi

    if (!global.__DCA_AUDIO_UNLOCK_INSTALLED__ && typeof global.addEventListener === 'function') {
      global.__DCA_AUDIO_UNLOCK_INSTALLED__ = true
      var onGesture = function () {
        if (global.__STAGE__ && typeof global.__STAGE__.unlockAudio === 'function') {
          global.__STAGE__.unlockAudio()
        }
      }
      global.addEventListener('pointerdown', onGesture, { passive: true })
      global.addEventListener('keydown', onGesture, { passive: true })
    }

    if (!global.__DCA_BRIDGE_INSTALLED__ && typeof global.addEventListener === 'function') {
      global.__DCA_BRIDGE_INSTALLED__ = true
      global.addEventListener('message', function (ev) {
        var msg = ev && ev.data
        if (!msg || typeof msg !== 'object' || msg.type !== 'dca:stage:cmd') return
        if (msg.cmd === 'seek') seek(Number(msg.time || 0))
        else if (msg.cmd === 'play') { unlockAudio(); play() }
        else if (msg.cmd === 'pause') pause()
        else if (msg.cmd === 'rate') setRate(msg.rate)
        else if (msg.cmd === 'mute') {
          if (!msg.muted) unlockAudio()
          setMuted(msg.muted)
        } else if (msg.cmd === 'unlockAudio') {
          unlockAudio()
        } else if (msg.cmd === 'ping') postTick(true)
      })
    }

    drawCurrent(false)
    postTick(true)
    if (cfg.autoplay === true) play()
    return stageApi
  }

  var StageSDK = {
    version: 2,
    clamp: clamp,
    lerp: lerp,
    invLerp: invLerp,
    remap: remap,
    smoothstep: smoothstep,
    hash: hash,
    createRng: createRng,
    noise1D: noise1D,
    noise2D: noise2D,
    easeExpoOut: easeExpoOut,
    easeInOutCubic: easeInOutCubic,
    easeOutBack: easeOutBack,
    spring: spring,
    anticipate: anticipate,
    squashStretch: squashStretch,
    arcPoint: arcPoint,
    stagger: stagger,
    createCamera: createCamera,
    evalKeyframes: evalKeyframes,
    music: music,
    encodeWav: encodeWav,
    createScore: createScore,
    AudioScore: AudioScore,
    createSoundscape: createSoundscape,
    mount: mount,
  }

  global.StageSDK = StageSDK
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = StageSDK
  }
})(typeof window !== 'undefined' ? window : globalThis)
