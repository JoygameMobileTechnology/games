// Small fixed pages keep every archive reachable on a phone, including
// 10,100 without loading a list of ten thousand buttons.
let selectedDeck = 0,
  pageStart = 0
function libraryMenu() {
  panel(
    'library',
    'Bölüm arşivi',
    330,
    548,
    398,
    box('copy', 180, 200, 284, 30, 'Koleksiyonunu seç') +
      decks
        .map((d, i) =>
          btn(
            'deck' + i,
            'collection',
            111 + 138 * (i % 2),
            251 + 65 * Math.floor(i / 2),
            130,
            57,
            d.title + '<small>' + d.count.toLocaleString('tr') + ' bölüm</small>',
          ),
        )
        .join('') +
      cta('levels', 'Başlangıca dön', 180, 612, 232, 52, 'secondary'),
  )
}
function firstOpen(d) {
  let n = d.offset
  while (profile.best[n] && n < d.offset + d.count - 1) n++
  return n
}
function collection(index, start, dir = 0) {
  const d = decks[index]
  selectedDeck = index
  const last = profile.last
  const recent = last && Library.group(last) === d ? last : firstOpen(d)
  pageStart = Math.max(0, Math.min(d.count - 1, start ?? recent - d.offset))
  pageStart -= pageStart % 3
  const html = Array.from({ length: Math.min(3, d.count - pageStart) }, (_, i) => {
    const n = d.offset + pageStart + i,
      open = unlocked(n)
    const tiles = Library.read(n),
      best = profile.best[n]
    const sub = !open
      ? 'Kilitli'
      : profile.runs[n]
        ? 'Devam et'
        : best
          ? 'Rekor ' + fmt(best)
          : tiles.length + ' taş'
    return btn(
      'level' + n,
      'row ' + (open ? '' : 'lock'),
      180,
      276 + i * 76,
      268,
      66,
      '<span class="souvenir">' +
        tile(tiles[0].ink, 21, 28, 40) +
        '</span><span>Bölüm ' +
        Library.local(n) +
        '<small>' +
        sub +
        '</small></span>' +
        (!open ? icon(6, 22) : best ? chip(1) : '<span class="go">' + icon(3, 18) + '</span>'),
    )
  }).join('')
  if (!dir) {
    panel(
      'collection',
      d.title,
      322,
      512,
      400,
      box('copy', 180, 213, 266, 30, d.count.toLocaleString('tr') + ' bölüm') +
        '<div id="rows"></div>' +
        mini('earlier', 65, 500, 3, 'Önceki sayfa') +
        box(
          'jump',
          155,
          500,
          131,
          44,
          '<input aria-label="Bölüm numarası" inputmode="numeric" maxlength="5"><span> / ' +
            d.count +
            '</span>',
        ) +
        btn('jump', 'goTo', 246, 500, 44, 44, 'Git') +
        mini('later', 295, 500, 3, 'Sonraki sayfa') +
        cta('library', 'Koleksiyonlar', 180, 565, 236, 52, 'secondary') +
        btn(
          'mode',
          'textbtn',
          180,
          614,
          232,
          44,
          mode === 'power' ? 'Normal oyuna dön' : 'Tam Güç • Tümünü aç',
        ),
    )
    const input = $('.jump input')
    input.addEventListener('focus', () => input.select())
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') jump()
    })
  }
  $('.jump input').value = pageStart + 1
  $('[data-do=earlier]').disabled = pageStart === 0
  $('[data-do=later]').disabled = pageStart + 3 >= d.count
  $('#rows').innerHTML = html
  for (const el of $$('.row'))
    anim(
      el,
      [
        { translate: dir * 60 + 'px 0', opacity: 0 },
        { translate: '0', opacity: 1 },
      ],
      260,
    )
  fitText()
}
function jump() {
  const field = $('.jump input'),
    value = Number(field.value),
    d = decks[selectedDeck]
  if (!Number.isInteger(value) || value < 1 || value > d.count)
    return toast('1 ile ' + d.count + ' arasında bir bölüm seç', 225)
  field.blur()
  collection(selectedDeck, value - 1, value - 1 < pageStart ? -1 : 1)
  $('.jump input').value = value
  $('[data-do=level' + (d.offset + value - 1) + ']').classList.add('located')
}
