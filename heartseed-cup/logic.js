function strategy() {
  if (!r.hand) {
    if (r.chests.length) input('chest', 0)
    return
  }
  if (r.kind == 'recruit') {
    let order = [1, 10, 13, 11, 8, 9, 2, 5],
      ix = r.hand.map((c) => order.indexOf(c.i))
    if (r.refresh && Math.min(...ix) > 3) return input('refresh')
    return input('pick', ix.indexOf(Math.min(...ix)))
  }
  if (r.all && r.kind == 'skill') return input('all')
  let keys = [
    6, 8, 10, 11, 7, 9, 902, 903, 904, 905, 906, 907, 914, 917, 873, 875, 883, 853, 849, 1077, 1085, 1087,
    1088, 1089, 1091, 1081, 1082, 1084, 996, 999, 1004, 77, 89, 731, 727, 814,
  ]
  let ix = r.hand.map((c) =>
    keys.includes(c.k) ? keys.indexOf(c.k) : 100 + [1, 10, 13, 8, 9, 2, 11, 5].indexOf(c.i),
  )
  input('pick', ix.indexOf(Math.min(...ix)))
}
function drive(goal = 31, afk = false, check) {
  for (let i = 0; i < 100000 && !r.done && r.w < goal; i++) {
    if (afk) {
      if (r.hand) input(r.party.length ? 'pass' : 'pick', 0)
    } else if (!r.setup.noFire) strategy()
    if (!r.hand) tick()
    if (check) check()
  }
}
