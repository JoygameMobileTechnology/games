// Pop V2 size editor export. Keys are base art IDs, including both bee variants.
// Entries give the final percentage and [horizontal, top, bottom] for each side.
// A pair [px, percent] is a manual value at that size. A number is fixed in arena pixels.
const popSizes = {
  0: { percent: 126, blue: [[0, 127], 0.13, [0, 127]], red: [[0, 127], [0, 127], [0, 127]] }, // Şövalye
  1: { percent: 112, blue: [[0, 116], [1.94, 119], [0, 116]], red: [[0, 116], [0, 116], [0, 116]] }, // Okçu
  2: { percent: 132, blue: [[3.5, 134], [2.25, 134], [2.25, 134]], red: [[3.5, 134], [2.25, 134], [2.25, 134]] }, // Koç
  3: { percent: 127, blue: [[1.5, 128], [0, 128], [0, 128]], red: [[1.5, 128], [0, 128], [0, 128]] }, // Bomba
  4: { percent: 129, blue: [[4, 131], 2.6, [0, 131]], red: [[4, 131], [0, 131], [0, 131]] }, // Top
  5: { percent: 128, blue: [[2.64, 126], [0, 126], [0, 126]], red: [[0, 126], [0, 126], [3.53, 126]] }, // Ninja
  6: { percent: 104, blue: [[0, 126], [0, 126], [0, 126]], red: [[3.23, 126], [-6.88, 126], [3.98, 126]] }, // Balçık
  7: { percent: 131, blue: [0, 9.21, 0], red: [0, 3.6, 0] }, // Dev
  8: { percent: 114, blue: [0, 0, 0], red: [0, 0, 0] }, // Mantar
  9: { percent: 114, blue: [[0, 124], [0, 124], [0, 124]], red: [[0, 124], [0, 124], [0, 124]] }, // Kraliçe Arı
  10: { percent: 117, blue: [0, 0, 0], red: [[0, 116], [-5.64, 116], [1.01, 116]] }, // Köstebek
  11: { percent: 141, blue: [[4.87, 124], [-0.09, 124], [0, 124]], red: [[0, 103], [0, 103], [0, 103]] }, // Silahşor
  12: { percent: 95, blue: [[0, 101], [0, 101], [0, 101]], red: [[0, 91], [-6.5, 91], [0, 91]] }, // Kaplumbağa
  13: { percent: 133, blue: [[0, 123], [0.91, 123], [0, 123]], red: [[0, 117], [0, 117], [0, 117]] }, // Büyücü
  14: { percent: 133, blue: [0, 4.04, 0], red: [[0, 119], [-3.79, 119], [-2.5, 119]] }, // Mızrakçı
  15: { percent: 101, blue: [[0, 102], -1.86, -0.19], red: [[0, 102], [0, 102], [0, 102]] }, // Hayalet
  16: { percent: 129, blue: [3.69, 1.63, 0], red: [[0, 130], [0, 130], [0, 130]] }, // Şerif
  17: { percent: 101, blue: [[0, 97], [0, 97], [0, 97]], red: [[0, 98], [0, 98], [0, 98]] }, // Vampir
  18: { percent: 115, blue: [[0, 117], [0, 117], [0, 117]], red: [[0, 117], [0, 117], [0, 117]] }, // Haydut
  19: { percent: 114, blue: [[0, 109], [1.51, 108], [0, 109]], red: [[0, 108], [0, 108], [4.03, 108]] }, // Cadı
  20: { percent: 119, blue: [[4.58, 118], [0, 118], [0, 118]], red: [[0, 102], [0, 102], [0, 102]] }, // Kurbağa
  21: { percent: 128, blue: [[0, 111], [0, 111], [0, 111]], red: [[0, 111], [0, 111], [0, 111]] }, // Goblin
  22: { percent: 118, blue: [[0, 94], [0, 94], [0, 94]], red: [[0, 94], [0, 94], [0, 94]] }, // Mühendis
  23: { percent: 108, blue: [[0, 109], [0, 109], [0, 109]], red: [[0, 109], [0, 109], [0, 109]] }, // Örümcek
  24: { percent: 137, blue: [[0, 121], [0, 121], [0, 121]], red: [[0, 121], [0, 121], [0, 121]] }, // Ejderha
  25: { percent: 109, blue: [[0, 105], [0, 105], [0, 105]], red: [[0, 105], [0, 105], [0, 105]] }, // Korsan
  26: { percent: 139, blue: [9.68, [0, 136], [0, 136]], red: [[0, 136], [0, 136], [0, 136]] }, // Taret
  28: { percent: 145, blue: [[0, 110], [0, 110], [0, 110]], red: [[0, 110], [0, 110], [0, 110]] }, // İşçi Arı
  29: { percent: 128, blue: [[0, 118], [0, 118], [0, 118]], red: [[0, 118], [0, 118], [0, 118]] }, // Güçlü Arı
}

function popPercent(u) {
  return popSizes[baseArt(u.art)]?.percent ?? 100
}

// The archer's extra height is part of the frame the editor measured.
function popSpan(u) {
  return actorSpan(u) * (baseArt(u.art) === 1 ? 1.1 : 1)
}

function popGapAt(px, delta, horizontal) {
  return clamp(Math.round((px + (horizontal ? delta : delta / 2)) * 1e4) / 1e4, -8, 120)
}

function popGap(u, scale) {
  const preset = popSizes[baseArt(u.art)]
  if (!preset) return
  const frame = popSpan(u) * scale
  const [x, top, bottom] = (u.side ? preset.red : preset.blue).map((value, i) => {
    if (!Array.isArray(value)) return value
    const [px, percent] = value
    return popGapAt(px, frame * (preset.percent - percent) / 100, i === 0)
  })
  return { x, top, bottom }
}
