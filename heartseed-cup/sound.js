// Offline-friendly instrument bank. Each recipe becomes one short PCM sample
// in idle time or on first use, including transients and room reflections.
// No fetch/decode dependency when launching index.html from disk.
let ac, musicBus, effectBus, scoreBus, limiterNode
const lastSound = Object.create(null)
const cupAudio = (() => {
  const samples = new Map()
  const rate = 24000
  const tau = 2 * Math.PI
  let seed = 1087
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Diffuse resonances once, while baking. Four damped delays and two
  // all-pass stages add a soft room without running a live reverb on mobile.
  function room(pcm, length, send) {
    const end = Math.min(pcm.length, length + rate * 0.54)
    const tail = new Float32Array(end)
    for (const lag of [697, 859, 997, 1151]) {
      const line = new Float32Array(lag)
      let damp = 0
      for (let i = 0, j = 0; i < end; i++) {
        damp += 0.58 * (line[j] - damp)
        tail[i] += damp
        line[j] = pcm[i] + 0.61 * damp
        if (++j === lag) j = 0
      }
    }
    for (const lag of [337, 197]) {
      const line = new Float32Array(lag)
      for (let i = 0, j = 0; i < end; i++) {
        const delay = line[j],
          next = tail[i] + delay * 0.58
        tail[i] = delay - next * 0.58
        line[j] = next
        if (++j === lag) j = 0
      }
    }
    for (let i = 0; i < end; i++) pcm[i] += send * tail[i] * Math.min(1, (end - i) / 1800)
    return end
  }
  function bake(name) {
    seed = 1087
    for (const ch of name) seed = Math.imul(seed, 31) + ch.charCodeAt(0)
    const pcm = new Float32Array(rate * 3)
    let length = 0

    // A pitched resonator or swept band of air. Curved pitch drops let
    // mallets, drums and impacts settle quickly onto the body resonance.
    function layer(time, start, end, duration, volume, attack, air, bend) {
      const n = Math.ceil(duration * rate),
        offset = Math.round(time * rate)
      const rise = Math.max(6, attack * rate)
      let phase = 0,
        low = 0,
        band = 0
      const decay = Math.exp(-5 / (n - rise))
      let env = 1
      for (let i = 0; i < n; i++) {
        const u = 1 - i / n
        const f =
          start === end
            ? end
            : end + (start - end) * (bend === 1 ? u : bend === 2 ? u * u : u ** bend)
        let s
        if (air) {
          const k = 2 * Math.sin((Math.PI * f) / rate)
          low += k * band
          band += k * (random() * 2 - 1 - low - air * band)
          s = band * Math.sqrt(air / k)
        } else {
          phase += (tau * f) / rate
          s = Math.sin(phase)
        }
        if (i > rise) env *= decay
        pcm[offset + i] += s * volume * Math.min(1, i / rise, (n - i) / 100) * env
      }
      length = Math.max(length, offset + n)
    }
    const ring = (t, f, d, v, end = f, attack = 0.003, bend = 2) =>
      layer(t, f, end, d, v, attack, 0, bend)
    const air = (t, f, end, d, v, attack = 0.006, q = 0.62) => layer(t, f, end, d, v, attack, q, 1)
    function bell(t, f, d, v) {
      ring(t, f, d, v)
      ring(t, f * 2.007, d * 0.56, v * 0.32)
      ring(t, f * 3.83, d * 0.21, v * 0.16)
      ring(t, f * 1.004, d * 0.89, v * 0.24)
      air(t, 3200, 1600, 0.038, v * 0.18, 0.001)
    }
    function wood(t, f, v) {
      ring(t, f * 1.24, 0.17, v, f, 0.001, 15)
      ring(t, f * 2.71, 0.056, v * 0.5)
      air(t, 1800, 490, 0.06, v * 0.56, 0.001)
    }
    function thump(t, f, d, v) {
      ring(t, f * 3.6, d, v, f, 0.002, 20)
      ring(t, f * 5, d * 0.7, v * 0.5, f * 2.01, 0.002, 15)
      air(t, 750, 120, d * 0.77, v * 0.65, 0.002)
    }
    function glints(notes, step = 0.056, d = 0.52, at = 0, v = 0.52) {
      notes.forEach((f, i) => bell(at + i * step, f, d, v * (1 - i * 0.06)))
    }
    function slash(t, f, v) {
      air(t, f, 390, 0.19, v, 0.018)
      ring(t, f * 0.38, 0.15, v * 0.3, 210, 0.012)
    }
    function sparks(t, count, v) {
      for (let i = 0; i < count; i++) {
        const at = t + i * 0.023 + random() * 0.019
        air(at, 1600 + random() * 2500, 860, 0.045, v * (1 - (i / count) * 0.7), 0.001, 0.36)
      }
    }
    // Reference pitches C3 (bass), C4 (lute/pad), C5 (lead instruments).
    switch (name) {
      case 'bass':
        ring(0, 134, 1.18, 0.8, 130.81, 0.009, 22)
        ring(0, 262, 0.86, 0.37)
        ring(0, 392.4, 0.28, 0.16)
        wood(0, 523, 0.08)
        break
      case 'lute':
        for (let i = 1; i <= 6; i++) {
          ring(0, 261.63 * i, 1.28 / Math.sqrt(i), 1 / i ** 1.45, 261.63 * i, 0.003)
          ring(0.005, 262.4 * i, 0.96 / Math.sqrt(i), 0.38 / i ** 1.5)
        }
        air(0, 2180, 800, 0.07, 0.24, 0.002)
        break
      case 'pad':
        for (const f of [260.7, 262.5, 523.4, 784.9]) ring(0, f, 2.45, f > 520 ? 0.18 : 0.55, f, 0.31)
        break
      case 'pipe':
        ring(0, 515, 1.18, 0.66, 523.25, 0.057, 51)
        ring(0.01, 526, 1.05, 0.22, 525.2, 0.067)
        ring(0.01, 1046.5, 0.8, 0.17, 1046.5, 0.06)
        ring(0.01, 1568, 0.55, 0.068, 1568, 0.046)
        air(0, 1290, 890, 0.53, 0.091, 0.036, 0.31)
        break
      case 'celesta':
        bell(0, 523.25, 1.55, 1)
        break
      case 'drum':
        thump(0, 92, 0.39, 1)
        break
      case 'rim':
        wood(0, 410, 0.74)
        air(0, 1700, 950, 0.16, 0.7)
        break
      case 'brush':
        air(0, 4050, 2400, 0.15, 0.65, 0.023)
        break

      // Button felt, wooden tabs, ticket paper, metal latch and gems.
      case 'tap':
        wood(0, 560, 0.85)
        ring(0, 920, 0.09, 0.52, 510)
        break
      case 'tab':
        air(0, 650, 2500, 0.19, 0.53, 0.05)
        wood(0.025, 490, 0.7)
        wood(0.083, 734, 0.63)
        break
      case 'back':
        air(0, 1500, 590, 0.17, 0.59, 0.026)
        wood(0.025, 364, 0.68)
        break
      case 'page':
        air(0, 700, 2260, 0.2, 0.53, 0.034)
        ring(0, 364, 0.14, 0.42, 592)
        break
      case 'error':
        wood(0, 252, 1)
        wood(0.099, 183, 0.86)
        ring(0.09, 261, 0.24, 0.55, 161)
        break
      case 'ok':
        wood(0, 440, 0.5)
        glints([659, 988], 0.072, 0.37)
        break
      case 'fit':
        wood(0, 285, 0.95)
        bell(0.03, 784, 0.34, 0.52)
        bell(0.09, 1175, 0.48, 0.48)
        break
      case 'remove':
        wood(0, 720, 0.7)
        bell(0.056, 523, 0.27, 0.52)
        break
      case 'latch':
        wood(0, 208, 0.95)
        air(0.014, 2850, 800, 0.095, 0.76, 0.003)
        wood(0.096, 322, 0.8)
        bell(0.1, 1480, 0.35, 0.28)
        ring(0.111, 202, 0.29, 0.23, 498, 0.041)
        break
      case 'deal':
        for (let i = 0; i < 3; i++) {
          air(i * 0.084, 830, 3500, 0.176, 0.5, 0.047)
          wood(0.058 + i * 0.084, 390 + i * 96, 0.45)
        }
        glints([523, 659, 784], 0.084, 0.42, 0.064, 0.37)
        break
      case 'pick':
      case 'recruit':
        wood(0, 390, 0.65)
        air(0.04, 760, 2600, 0.43, 0.43, 0.117)
        glints(name === 'recruit' ? [392, 523, 784, 1046] : [523, 784, 988], 0.078, 0.63, 0.042)
        ring(0.19, 372, 0.48, 0.38, 796, 0.12)
        bell(0.647, name === 'recruit' ? 784 : 1046, 0.52, 0.48)
        break
      case 'coin':
        bell(0, 1046, 0.25, 0.64)
        bell(0.025, 1568, 0.18, 0.36)
        break
      case 'chest':
        wood(0, 318, 0.9)
        glints([659, 1046, 1318], 0.053, 0.48, 0.05)
        break
      case 'loot':
      case 'treasure':
        thump(0, 132, 0.33, 0.52)
        air(0, 790, 3100, 0.45, 0.38, 0.095)
        glints([523, 784, 988, 1318], 0.115, 0.85, 0.014, 0.62)
        glints([1046, 1568, 1976], 0.074, 0.56, 0.36, 0.24)
        if (name === 'treasure') glints([659, 784, 1046, 1318, 1568, 2093], 0.104, 0.83, 0.57, 0.32)
        break
      case 'upgrade':
        thump(0, 149, 0.43, 0.52)
        glints([392, 523, 659, 784, 1046], 0.084, 1.1)
        air(0.08, 480, 2650, 0.78, 0.38, 0.27)
        glints([523, 659, 784], 0.014, 1.13, 0.365, 0.27)
        glints([1568, 1318, 2093], 0.087, 0.7, 0.55, 0.18)
        break
      case 'rise':
        ring(0, 260, 0.61, 0.48, 523, 0.12)
        glints([523, 659, 880, 1318], 0.094, 0.9)
        break
      case 'wave':
        thump(0, 124, 0.38, 0.72)
        wood(0.084, 294, 0.43)
        bell(0.047, 392, 0.51, 0.4)
        bell(0.161, 523, 0.61, 0.42)
        break
      case 'boss':
      case 'rage':
        for (const f of [98, 147, 196, 294, 392]) ring(0, f * 0.78, 0.86, 0.34, f, 0.075, 8)
        thump(0, 85, 0.62, 0.8)
        air(0.035, 320, 810, 0.65, 0.46, 0.14)
        if (name === 'boss') {
          thump(0.28, 109, 0.69, 0.92)
          thump(0.425, 90, 0.72, 0.95)
        }
        break
      case 'win':
        thump(0, 130, 0.48, 0.75)
        thump(0.78, 98, 0.7, 0.8)
        glints([196, 294, 392], 0.013, 0.79, 0.01, 0.37)
        glints([262, 330, 392, 523], 0.016, 1.58, 0.78, 0.4)
        air(0.42, 1200, 4100, 0.77, 0.38, 0.34)
        glints([1318, 1568, 2093], 0.089, 0.91, 1.17, 0.21)
        break
      case 'loss':
        glints([196, 294], 0.02, 0.75, 0.01, 0.35)
        glints([110, 165, 262], 0.018, 1.82, 0.76, 0.45)
        air(0.06, 1290, 350, 0.92, 0.24, 0.217)
        break

      // Short, dry contact cues leave room for sustained spell tails.
      case 'spawn':
        ring(0, 174, 0.13, 0.74, 352)
        air(0, 920, 290, 0.14, 0.34)
        break
      case 'draw':
        air(0, 760, 3140, 0.15, 0.62, 0.094)
        ring(0, 187, 0.143, 0.22, 435, 0.08)
        break
      case 'blade':
        slash(0, 3570, 0.65)
        ring(0, 1590, 0.27, 0.21, 1390)
        ring(0, 2860, 0.13, 0.12)
        break
      case 'scratch':
        slash(0, 1670, 0.72)
        slash(0.034, 1190, 0.58)
        break
      case 'bow':
        ring(0, 492, 0.24, 0.59, 281, 0.002, 15)
        air(0.01, 2700, 830, 0.22, 0.66, 0.021)
        break
      case 'miss':
        air(0, 1350, 3620, 0.23, 0.7, 0.049)
        break
      case 'hit':
        thump(0, 117, 0.17, 0.8)
        wood(0.004, 368, 0.48)
        break
      case 'crit':
        thump(0, 95, 0.24, 0.82)
        wood(0, 422, 0.8)
        bell(0.016, 1175, 0.27, 0.43)
        break
      case 'wall':
        thump(0, 89, 0.33, 0.94)
        wood(0.012, 225, 0.73)
        wood(0.062, 153, 0.55)
        break
      case 'fall':
        ring(0, 436, 0.238, 0.71, 105)
        air(0.02, 1390, 310, 0.18, 0.48)
        wood(0.09, 215, 0.47)
        break
      case 'down':
        glints([392, 330, 196], 0.107, 0.57)
        thump(0.224, 97, 0.43, 0.63)
        break
      case 'break':
        sparks(0, 11, 0.52)
        glints([1760, 1480, 1175, 880], 0.038, 0.36, 0, 0.36)
        break
      case 'summon':
        ring(0, 275, 0.28, 0.66, 635, 0.022)
        wood(0.038, 784, 0.43)
        bell(0.11, 988, 0.37, 0.35)
        break
      case 'heal':
        glints([659, 988], 0.089, 0.66)
        ring(0, 329, 0.43, 0.44, 494, 0.069)
        break
      case 'blink':
        ring(0, 463, 0.21, 0.52, 1307)
        air(0.03, 2800, 590, 0.167, 0.56)
        break
      case 'beam':
        ring(0, 270, 0.23, 0.52, 391)
        ring(0, 543, 0.21, 0.38, 797)
        air(0, 1500, 620, 0.22, 0.48)
        break
      case 'cast':
        air(0, 680, 2600, 0.22, 0.64, 0.045)
        ring(0, 355, 0.22, 0.59, 690, 0.022)
        break
      case 'twig':
        wood(0, 412, 0.7)
        ring(0.01, 243, 0.16, 0.4, 611)
        break
      case 'kindle':
        air(0, 1420, 430, 0.205, 0.79, 0.027)
        sparks(0.011, 4, 0.35)
        break
      case 'frost':
        bell(0, 987, 0.36, 0.55)
        air(0, 2680, 1100, 0.22, 0.6, 0.021)
        break

      // Spell names use their own namespace (e.g. rotating blades vs. a
      // normal sword hit). The first transient always marks the cast.
      case 'spell.fire':
        thump(0, 102, 0.32, 0.86)
        air(0, 1180, 149, 0.41, 0.98, 0.017)
        sparks(0.036, 10, 0.4)
        air(0.042, 430, 141, 0.52, 0.75, 0.044)
        ring(0.013, 294, 0.35, 0.29, 159)
        break
      case 'spell.flare':
        air(0, 3200, 415, 0.55, 0.87, 0.011)
        thump(0, 135, 0.48, 0.69)
        ring(0, 128, 0.37, 0.57, 590, 0.042)
        sparks(0.12, 13, 0.4)
        break
      case 'spell.chainFire':
        for (let i = 0; i < 3; i++) {
          thump(0.083 * i, 126 + i * 22, 0.22, 0.81)
          air(0.083 * i, 1660, 215, 0.24, 0.8)
        }
        sparks(0.18, 9, 0.42)
        break
      case 'spell.embers':
        air(0, 672, 234, 0.71, 0.75, 0.06)
        sparks(0, 25, 0.36)
        ring(0, 170, 0.65, 0.34, 256, 0.09)
        ring(0.053, 255, 0.44, 0.21, 384, 0.12)
        break
      case 'spell.meteor':
        ring(0, 877, 0.17, 0.55, 142, 0.011, 1)
        air(0, 3000, 228, 0.31, 0.77, 0.058)
        thump(0.085, 78, 0.68, 1)
        air(0.08, 675, 134, 0.54, 0.92)
        sparks(0.108, 18, 0.46)
        break
      case 'spell.roots':
        air(0, 395, 1700, 0.49, 0.59, 0.04)
        for (let i = 0; i < 6; i++) {
          wood(i * 0.038, 148 + i * 42, 0.7)
          air(i * 0.038, 1980, 422, 0.069, 0.63, 0.002)
        }
        ring(0.13, 195, 0.4, 0.34, 587, 0.036)
        bell(0.16, 659, 0.41, 0.3)
        bell(0.21, 784, 0.54, 0.28)
        break
      case 'spell.bloom':
        for (let i = 0; i < 4; i++) ring(0.057 * i, 298 + i * 124, 0.21, 0.5, 492 + i * 212, 0.027)
        glints([784, 988, 1175], 0.076, 0.52, 0.12, 0.35)
        break
      case 'spell.wind':
        air(0, 510, 1980, 0.6, 0.68, 0.126, 0.22)
        air(0.155, 1660, 420, 0.54, 0.76, 0.077, 0.31)
        ring(0, 287, 0.49, 0.28, 710, 0.12)
        break
      case 'spell.ice':
        air(0, 3580, 1050, 0.54, 0.73, 0.011)
        sparks(0, 11, 0.48)
        glints([1568, 2349, 1976, 1318, 1046], 0.044, 0.7, 0, 0.43)
        break
      case 'spell.rain':
        for (let i = 0; i < 7; i++) {
          const f = 1100 + random() * 1200
          const t = i * 0.053
          ring(t, f, 0.135, 0.26, 396, 0.009, 1)
          air(t, 3270, 530, 0.17, 0.54, 0.032)
          wood(t + 0.081, 275 + random() * 290, 0.51)
        }
        break
      case 'spell.blade':
      case 'spell.flurry':
      case 'spell.claw':
      case 'spell.fan': {
        const [count, gap, pitch] = {
          'spell.blade': [3, 0.098, 2010],
          'spell.flurry': [5, 0.051, 2550],
          'spell.claw': [3, 0.043, 1360],
          'spell.fan': [4, 0.063, 3150],
        }[name]
        for (let i = 0; i < count; i++) {
          slash(i * gap, pitch + i * 260, 0.62)
          if (name === 'spell.fan') bell(i * gap, 784 + i * 196, 0.46, 0.29)
          if (name === 'spell.blade') ring(i * gap, 1640 + i * 192, 0.35, 0.41)
          if (name === 'spell.claw') wood(i * gap, 164 + i * 32, 0.6)
          if (name === 'spell.flurry') ring(i * gap, 410 + i * 109, 0.128, 0.4, 147)
        }
        break
      }
      case 'spell.blood':
        thump(0, 126, 0.3, 0.85)
        thump(0.128, 102, 0.37, 0.7)
        for (let i = 0; i < 4; i++) ring(i * 0.065, 156 + i * 40, 0.186, 0.45, 360 + i * 80, 0.021)
        break
      case 'spell.drain':
        for (const f of [146, 219, 293]) ring(0, f, 0.58, 0.39, f * 2.49, 0.174, 1)
        air(0, 410, 1720, 0.52, 0.76, 0.202, 0.26)
        bell(0.314, 734, 0.29, 0.33)
        break
      case 'spell.nova':
        thump(0, 82, 0.54, 0.9)
        for (const f of [311, 466, 622]) ring(0, f, 0.47, 0.37, f * 0.46, 0.022)
        air(0, 2130, 370, 0.37, 0.8)
        sparks(0.038, 14, 0.38)
        break
      case 'spell.stomp':
        thump(0, 78, 0.48, 1)
        wood(0.008, 169, 0.6)
        air(0, 510, 135, 0.37, 0.98)
        sparks(0.025, 8, 0.3)
        break
      case 'spell.aftershock':
        ring(0, 104, 0.68, 0.51, 173, 0.09)
        air(0, 218, 880, 0.49, 0.61, 0.11)
        thump(0.16, 131, 0.35, 0.77)
        thump(0.316, 84, 0.52, 0.87)
        sparks(0.303, 9, 0.34)
        break
      case 'spell.quake':
        for (let i = 0; i < 4; i++) {
          const t = i * 0.069
          thump(t, 80 + random() * 63, 0.38, 0.78 - i * 0.09)
          air(t, 590 + random() * 320, 90, 0.38, 0.79 - i * 0.1)
          wood(t + 0.033, 152 + random() * 150, 0.43)
        }
        break
      case 'spell.force':
        ring(0, 382, 0.31, 0.73, 84)
        air(0, 1060, 198, 0.39, 0.9)
        bell(0, 740, 0.34, 0.27)
        break
      case 'spell.disrupt':
        for (let i = 0; i < 4; i++) {
          ring(i * 0.056, 656 + i * 142, 0.094, 0.48, 213)
          air(i * 0.056, 2930, 404, 0.084, 0.61)
        }
        thump(0.16, 116, 0.32, 0.73)
        break
      case 'spell.mirror':
        glints([784, 1175, 1568, 1175, 784], 0.057, 0.74)
        ring(0, 784, 0.4, 0.27, 779, 0.072)
        air(0, 1570, 3200, 0.43, 0.47, 0.056)
        break
      case 'spell.blinkCut':
        ring(0, 1810, 0.16, 0.48, 390)
        slash(0.009, 3720, 0.76)
        bell(0.08, 1318, 0.58, 0.44)
        slash(0.128, 1640, 0.49)
        break
      case 'spell.phantom':
        ring(0, 659, 0.54, 0.49, 329, 0.082)
        ring(0.045, 989, 0.51, 0.41, 494, 0.108)
        air(0, 1840, 496, 0.47, 0.68, 0.025, 0.27)
        break
      case 'spell.sanctuary':
      case 'spell.radiance':
      case 'spell.ward': {
        const notes = {
          'spell.sanctuary': [392, 494, 587, 784],
          'spell.radiance': [523, 784, 1046, 1318],
          'spell.ward': [740, 554, 1109],
        }[name]
        glints(notes, name === 'spell.ward' ? 0.037 : 0.079, 0.92)
        for (const f of notes) ring(0.008, f / 2, 0.94, 0.2, f / 2, 0.105)
        if (name === 'spell.ward') wood(0, 308, 0.76)
        else air(0, 630, 2790, 0.65, 0.39, 0.14)
        break
      }
      case 'spell.smoke':
        thump(0, 148, 0.19, 0.54)
        air(0, 2170, 240, 0.67, 0.84, 0.036)
        air(0.12, 520, 1200, 0.47, 0.5, 0.084, 0.22)
        break
      default:
        return null
    }
    if (name.startsWith('spell.') || ['win', 'loss', 'rise', 'upgrade', 'heal'].includes(name))
      length = room(pcm, length, 0.128)
    else if (['celesta', 'pipe', 'lute', 'pad'].includes(name)) length = room(pcm, length, 0.098)
    // Remove sub-bass and normalize per recipe before applying the mix.
    let peak = 0.01,
      low = 0
    for (let i = 0; i < length; i++) {
      low += 0.014 * (pcm[i] - low)
      pcm[i] -= low
      peak = Math.max(peak, Math.abs(pcm[i]))
    }
    const buffer = ac.createBuffer(1, length, rate)
    const dest = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) dest[i] = pcm[i] / peak
    samples.set(name, buffer)
    return buffer
  }

  const active = new Map()
  const counts = Object.create(null)
  function play(name, volume, speed = 1, pan = 0, time = ac.currentTime, bus = effectBus) {
    const buffer = samples.get(name) || bake(name)
    if (!buffer) return
    const source = ac.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = speed
    const gain = ac.createGain()
    gain.gain.value = volume
    source.connect(gain)
    if (pan && ac.createStereoPanner) {
      const stereo = ac.createStereoPanner()
      stereo.pan.value = pan
      gain.connect(stereo).connect(bus)
    } else gain.connect(bus)
    if (bus === effectBus) {
      active.set(source, time + Math.min(0.24, buffer.duration / speed))
      source.onended = () => active.delete(source)
    }
    source.start(time)
  }
  function hush() {
    // Cancel delayed notes too, so unmuting cannot resurrect a jingle.
    for (const source of active.keys()) source.stop(ac.currentTime + 0.025)
    active.clear()
  }

  // Peak level, minimum real-time spacing and pitch spread in semitones.
  // Dense packs share one impact per cluster even at double speed.
  const mix = {
    tap: [0.16, 0.045, 0.6],
    page: [0.13, 0.09, 0.5],
    back: [0.12, 0.09, 0.4],
    tab: [0.17, 0.07, 0.3],
    error: [0.21, 0.18, 0.2],
    ok: [0.16, 0.09],
    fit: [0.21, 0.12],
    remove: [0.18, 0.12],
    latch: [0.28, 0.23],
    deal: [0.23, 0.22],
    pick: [0.22, 0.25],
    recruit: [0.25, 0.25],
    loot: [0.24, 0.28],
    treasure: [0.26, 0.42],
    coin: [0.102, 0.046],
    upgrade: [0.28, 0.32],
    rise: [0.21, 0.35],
    wave: [0.18, 0.45],
    boss: [0.28, 1],
    rage: [0.23, 0.7],
    chest: [0.19, 0.6],
    win: [0.29, 1],
    loss: [0.25, 1],
    spawn: [0.077, 0.25, 2.8],
    draw: [0.114, 0.105, 1.2],
    blade: [0.154, 0.082, 1.45],
    bow: [0.12, 0.116, 1.4],
    scratch: [0.1, 0.137, 2.1],
    miss: [0.11, 0.24, 1.5],
    hit: [0.181, 0.078, 2.1],
    crit: [0.235, 0.22, 0.6],
    wall: [0.19, 0.29, 1],
    fall: [0.119, 0.14, 2.4],
    down: [0.225, 0.41],
    break: [0.17, 0.32, 0.4],
    summon: [0.137, 0.42, 0.48],
    heal: [0.135, 0.62],
    blink: [0.134, 0.19, 1],
    beam: [0.109, 0.164, 0.96],
    cast: [0.1, 0.154, 1.8],
    kindle: [0.132, 0.178, 1.6],
    frost: [0.108, 0.19, 0.5],
    twig: [0.104, 0.18, 1.3],
  }
  const spellMix = [0.211, 0.235, 0.41]
  const routine = new Set([
    'draw',
    'blade',
    'bow',
    'scratch',
    'spawn',
    'miss',
    'hit',
    'fall',
    'beam',
    'cast',
    'kindle',
    'frost',
    'twig',
    'summon',
    'heal',
  ])
  const coins = [0, 2, 4, 7, 9, 12, 9, 7, 9, 12, 14, 16]
  let cluster = 0,
    clusterTime = -1,
    coinIndex = 0
  function cue(name, x) {
    const t = ac.currentTime
    const spell = name.startsWith('spell.')
    const [gain, spacing, spread = 0] = spell ? spellMix : mix[name] || []
    const gap = t - (lastSound[name] ?? -Infinity)
    if (!gain || gap < spacing) return
    let density = 0
    for (const until of active.values()) if (until > t) density++
    if (spell) {
      if (t - clusterTime > 0.105) {
        clusterTime = t
        cluster = 0
      }
      // A multi-target cast and its secondary element can both speak.
      if (cluster >= 2 || density >= 14 || active.size >= 30) return
      cluster++
    }
    const ordinary = routine.has(name)
    if (ordinary && (density >= 10 || active.size >= 26)) return
    let variation = 0
    if (spread) {
      const n = (counts[name] = (counts[name] || 0) + 1)
      variation = spread * (((n * 1.236) % 2) - 1)
    }
    if (name === 'coin') {
      if (gap >= 0.29) coinIndex = 0
      variation = coins[coinIndex++ % coins.length]
    }
    const pan = Number.isFinite(x) ? Math.max(-0.44, Math.min(0.44, (x - 180) / 385)) : 0
    const busy = ordinary || spell
    // Keep the first hit clear. Rapid field damage and channel pulses
    // recede progressively as their spacing shrinks at double speed.
    const repeat = busy ? Math.min(1, 0.52 + gap * (spell ? 0.75 : 1.31)) : 1
    const level = busy ? gain * repeat / Math.sqrt(1 + 0.21 * density) : gain
    lastSound[name] = t
    play(name, level * (spell && cluster === 2 ? 0.79 : 1), 2 ** (variation / 12), pan, t)
    if (name === 'win' || name === 'loss') {
      transport()
      const won = name === 'win'
      const melody = won ? [392, 523, 659, 784, 1046, 784, 1046] : [392, 369, 294, 220]
      const starts = won ? [0.04, 0.17, 0.29, 0.41, 0.54, 0.677, 0.79] : [0.04, 0.245, 0.46, 0.774]
      melody.forEach((f, i) =>
        tone(f, f, won ? 0.135 : 0.12, i === melody.length - 1 ? 1.3 : 0.5, starts[i]),
      )
    }
  }

  // Three original themes in related keys. Eight eighth-notes per bar,
  // two phrases with a contrasting answer, then a lighter second pass.
  // The transport uses the audio clock, with a short lookahead for UI work.
  const themes = {
    grove: {
      tempo: 94,
      harmony: 'C G Am Em F C Dm G C Em F G Am F G C',
      melody: [
        [64, 0, 67, 0, 69, 67, 0, 64],
        [62, 0, 0, 0, 59, 0, 62, 0],
        [60, 0, 64, 0, 67, 0, 69, 0],
        [67, 0, 0, 0, 0, 64, 62, 0],
        [65, 0, 69, 0, 72, 71, 69, 0],
        [67, 0, 64, 0, 0, 0, 60, 0],
        [62, 0, 65, 0, 69, 0, 65, 0],
        [67, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 72, 0, 71, 67, 64, 0],
        [0, 0, 67, 0, 64, 0, 59, 0],
        [60, 0, 65, 0, 69, 0, 72, 0],
        [71, 0, 69, 0, 67, 0, 62, 0],
        [64, 0, 0, 67, 69, 0, 0, 64],
        [65, 0, 0, 0, 60, 0, 62, 0],
        [59, 0, 62, 0, 67, 0, 65, 0],
        [64, 0, 0, 0, 60, 0, 0, 0],
      ],
    },
    market: {
      tempo: 109,
      harmony: 'F G Em Am Dm G C C F G Am Em F Dm G C',
      melody: [
        [0, 69, 72, 0, 0, 69, 65, 0],
        [0, 67, 71, 0, 74, 0, 0, 71],
        [67, 0, 64, 0, 0, 67, 71, 0],
        [69, 0, 0, 0, 0, 0, 64, 0],
        [65, 0, 62, 0, 0, 65, 69, 0],
        [71, 0, 0, 69, 67, 0, 62, 0],
        [64, 0, 67, 0, 72, 0, 0, 0],
        [0, 0, 0, 67, 64, 0, 62, 0],
        [60, 0, 65, 0, 0, 69, 72, 0],
        [71, 0, 0, 67, 62, 0, 0, 0],
        [64, 0, 69, 0, 72, 0, 69, 0],
        [67, 0, 0, 64, 59, 0, 0, 0],
        [0, 65, 69, 0, 72, 0, 69, 0],
        [65, 0, 62, 0, 0, 0, 65, 0],
        [67, 0, 0, 71, 69, 0, 67, 0],
        [72, 0, 0, 0, 0, 0, 0, 0],
      ],
    },
    field: {
      tempo: 118,
      harmony: 'Am F C G Am F Dm Em Am C F G Dm F Em Am',
      melody: [
        [64, 0, 0, 60, 62, 0, 64, 0],
        [65, 0, 0, 0, 0, 0, 60, 0],
        [67, 0, 0, 64, 60, 0, 64, 0],
        [62, 0, 0, 0, 0, 0, 0, 0],
        [57, 0, 60, 0, 64, 0, 67, 0],
        [69, 0, 0, 0, 65, 0, 60, 0],
        [62, 0, 0, 65, 69, 0, 65, 0],
        [64, 0, 0, 0, 0, 0, 0, 0],
        [69, 0, 0, 72, 71, 0, 69, 0],
        [67, 0, 0, 0, 64, 0, 60, 0],
        [65, 0, 0, 69, 72, 0, 69, 0],
        [71, 0, 0, 0, 67, 0, 0, 0],
        [65, 0, 0, 62, 57, 0, 62, 0],
        [60, 0, 0, 65, 69, 0, 72, 0],
        [71, 0, 67, 0, 64, 0, 59, 0],
        [60, 0, 0, 0, 57, 0, 0, 0],
      ],
    },
  }
  const chords = {
    C: [48, 60, 64, 67],
    G: [43, 59, 62, 67],
    Am: [45, 60, 64, 69],
    Em: [40, 59, 64, 67],
    F: [41, 60, 65, 69],
    Dm: [38, 57, 62, 65],
  }
  for (const theme of Object.values(themes)) theme.harmony = theme.harmony.split(' ')
  let current = '',
    next = 0,
    step = 0,
    scoreLevel = 0
  function schedule(theme, beat, time) {
    const bar = Math.floor(beat / 8) % 16,
      j = beat % 8,
      alternate = beat % 256 >= 128
    const field = current === 'field',
      market = current === 'market'
    const quiet = field && (r?.hand || stack.length)
    const boss = field && r?.banner === 'Boss wave'
    const chord = chords[theme.harmony[bar]]
    const at = time + (j % 2 ? (market ? 0.041 : 0.009) : 0)
    function note(instrument, midi, vol, pan = 0, offset = 0) {
      const base =
        instrument === 'bass' ? 48 : instrument === 'pipe' || instrument === 'celesta' ? 72 : 60
      play(instrument, vol, 2 ** ((midi - base) / 12), pan, at + offset, scoreBus)
    }
    if (j === 0 || (j === 4 && !quiet)) {
      note('bass', chord[0] + (j && (market || bar % 2) ? 7 : 0), j ? 0.063 : 0.09)
      if (!market && j === 0) {
        note('pad', chord[1], 0.031, -0.27)
        note('pad', chord[2], 0.029, 0.28)
      }
    }
    const pattern = market
      ? [0, 1, 2, 0, 0, 3, 2, 0]
      : field
        ? [1, 0, 2, 3, 0, 1, 3, 2]
        : [0, 1, 3, 0, 2, 0, 3, 0]
    const index = pattern[j]
    if (index && !(quiet && j % 2)) {
      note('lute', chord[index], j % 2 ? 0.046 : 0.059, j % 2 ? -0.32 : 0.24)
      if (market && j === 2) note('lute', chord[3], 0.036, 0.32, 0.023)
    }
    const lead = theme.melody[bar][j]
    if (lead && !(alternate && bar % 4 === 1)) {
      const reed = market ? alternate : bar < 8 !== alternate
      note(reed ? 'pipe' : 'celesta', lead, field ? 0.059 : 0.077, 0.12)
      if (!quiet && (j === 0 || j === 4)) note('celesta', lead, 0.014, -0.41, 0.19)
    }
    if (quiet) return
    if ((field && (j === 0 || j === 4 || (boss && j === 3))) || (market && !j))
      play('drum', field ? 0.087 : 0.052, j === 4 ? 0.92 : 1, 0, at, scoreBus)
    if ((field || market) && (j === 2 || j === 6))
      play('rim', field ? 0.045 : 0.033, j === 2 ? 0.92 : 1.05, -0.22, at, scoreBus)
    if (j % 2 && (field || market || bar >= 8))
      play('brush', j === 3 ? 0.032 : 0.021, j === 7 ? 0.94 : 1.08, 0.38, at, scoreBus)
  }
  function transport() {
    if (!ac || !p || document.hidden || fast) return
    const now = ac.currentTime
    const scene =
      !p.music || p.musicVol === 0 || (tab === 'battle' && r?.done)
        ? ''
        : tab === 'battle'
          ? 'field'
          : tab === 'shop'
            ? 'market'
            : 'grove'
    if (scene !== current) {
      if (scoreBus) {
        const old = scoreBus
        old.gain.setTargetAtTime(0, now, 0.054)
        setTimeout(() => old.disconnect(), 460)
      }
      current = scene
      scoreBus = null
      if (!scene) return
      scoreBus = ac.createGain()
      scoreBus.gain.value = scoreLevel = 0
      scoreBus.connect(musicBus)
      next = now + 0.026
      step = 0
    }
    if (!scene || ac.state !== 'running') return
    const theme = themes[current]
    const target =
      current === 'field'
        ? stack.length
          ? 0.32
          : r?.hand
            ? 0.51
            : 0.79
        : tab === 'shrine'
          ? 0.78
          : 1
    if (scoreLevel !== target) {
      scoreBus.gain.setTargetAtTime(target, now, 0.12)
      scoreLevel = target
    }
    // Never catch up late notes in a burst after a long render or resume.
    if (next < now - 0.025) next = now + 0.01
    while (next < now + 0.19) {
      schedule(theme, step++, next)
      next += 30 / theme.tempo
    }
  }
  // Prepare one expensive sample at a time between frames. The first
  // interaction never waits on the bank, even without requestIdleCallback.
  function prime() {
    if (!window.requestIdleCallback) return
    const queue = [
      'lute',
      'celesta',
      'pipe',
      'pad',
      'bass',
      'deal',
      'recruit',
      'pick',
      'wave',
      'win',
      'loss',
      'upgrade',
      'loot',
      'treasure',
      ...Object.keys(spellInk).map((name) => 'spell.' + name),
    ]
    function prepare(deadline) {
      if (document.hidden || (!p.music && !p.sound)) return
      while (queue.length && samples.has(queue[0])) queue.shift()
      if (!queue.length) return
      if (deadline.timeRemaining() > 5) bake(queue.shift())
      window.requestIdleCallback(prepare)
    }
    window.requestIdleCallback(prepare)
  }
  return { play, cue, hush, transport, prime }
})()

// Result melody follows the existing title motif. Its last chord and the
// large victory/defeat plate land together at the end of the field outro.
function tone(_start, end, vol, dur, at = 0) {
  cupAudio.play(
    dur > 1 ? 'celesta' : 'lute',
    vol,
    end / (dur > 1 ? 523.25 : 261.63),
    0,
    ac.currentTime + at,
  )
}

function wake() {
  if (document.hidden) return
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context) return
  if (!ac) {
    try {
      ac = new Context({ latencyHint: 'interactive' })
    } catch {
      return
    }
    limiterNode = ac.createDynamicsCompressor()
    limiterNode.threshold.value = -10
    limiterNode.knee.value = 5
    limiterNode.ratio.value = 12
    limiterNode.attack.value = 0.003
    limiterNode.release.value = 0.145
    limiterNode.connect(ac.destination)
    musicBus = ac.createGain()
    effectBus = ac.createGain()
    musicBus.gain.value = effectBus.gain.value = 0
    musicBus.connect(limiterNode)
    effectBus.connect(limiterNode)
    syncMix()
    cupAudio.prime()
    setInterval(cupAudio.transport, 65)
  }
  if (ac.state !== 'running')
    ac.resume()
      .then(cupAudio.transport)
      .catch(() => {})
}

let audible = false,
  cueSerial = 0
function syncMix() {
  if (!ac || !p) return
  for (const [bus, on, level] of [
    [musicBus, p.music, p.musicVol],
    [effectBus, p.sound, p.soundVol],
  ]) {
    const target = on ? Math.min(100, Math.max(0, level ?? 80)) / 100 : 0
    if (bus === effectBus) {
      if (audible && !target) cupAudio.hush()
      audible = target > 0
    }
    bus.gain.setTargetAtTime(target, ac.currentTime, 0.006)
  }
  cupAudio.transport()
}
function sfx(name = 'tap', x) {
  if (!ac || fast || document.hidden || !p?.sound || !audible) return
  cueSerial++
  cupAudio.cue(name, x)
}
function spellSound(style, x) {
  sfx('spell.' + style, x)
}
