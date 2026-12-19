// node tools/build-pop-size.mjs /path/to/editor.html [previous-export.json]
// Produce a portable editor with the current Pop renderer and no live game state.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'

const [, , output, input] = process.argv
if (!output?.endsWith('.html')) throw Error('Specify an output .html file')
const read = (file, encoding = 'utf8') => readFileSync(new URL('../' + file, import.meta.url), encoding)
const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c')
const data = input ? JSON.parse(readFileSync(input, 'utf8')) : null

// Get form metadata from the same actors that play a match. Only ship the
// drawing fields and the functions needed to render a stationary formation.
const game = ['catalog.js', 'ledger.js', 'battle.js'].map((file) => read(file)).join('\n')
const { units, rows, functions } = runInNewContext(
  game +
    `
  P = fresh(true)
  M = {uid: 0}
  function describe({art, type, base, tier, sub, range, b}) {
    return {art, type, base, tier, sub, range, destruct: !!b.unitBehaviour?.selfDestruct,
      order: order[type]?.DeploymentOrder ?? order[base]?.DeploymentOrder}
  }
  const units = T.map(t => ({id:t.art, forms:t.forms.map(f => describe(actor(M,0,f,0,0))) }))
  for (const [name,type,base,strong] of [['Taret',103,89,false],['İşçi Arı',14,13,false],['Güçlü Arı',14,13,true]]) {
    const body = Object.values(types).find(b => b.unitType === type && (b.damageMultiplierToBaseClass > 1) === strong)
    const summon = describe(actor(M,0,type,0,0,base,{lv:1},body))
    units.push({name, id:baseArt(summon.art), forms:[summon]})
  }
  for (const unit of units) unit.cast = castScale[unit.id]
  ;({ units, rows:D.config[24].rows, functions:[baseArt, actorSize, actorSpan, crowdScale, rankRows, placeRows].map(String) })
`,
)
const stage = read('stage.js')
const draw = stage.match(/function actorPaint\([\s\S]*?(?=\nfunction paint\(m,)/)?.[0]
const sheet = "image.src = 'art/pop-' + pose + '.webp?v=cycles1'"
const cast = read('performers.js')
if (!draw || !cast.includes(sheet)) throw Error('Check the Pop renderer entry points')
const textures = Object.fromEntries(
  ['step', 'attack', 'stand', 'blink'].map((pose) => [
    pose,
    'data:image/webp;base64,' + read('art/pop-' + pose + '.webp', 'base64'),
  ]),
)
const source = [
  'const textures = ' + json(textures),
  'const D = {config:{24:{rows:' + json(rows) + '}}}',
  'const castScale = Object.fromEntries(roster.map(u => [u.id, u.cast]))',
  ...functions,
  read('pop-sizes.js'),
  draw,
  read('pop-fx.js'),
  cast.replace(sheet, 'image.src = textures[pose]'),
  'for (const u of roster) u.name ??= performers.roles[u.id][1]',
].join('\n')
const replacements = {
  GAME_FONT_LAT: read('type/CarnivalGroteskLatin.woff2', 'base64'),
  GAME_FONT_TR: read('type/CarnivalGrotesk.woff2', 'base64'),
  GAME_BG: read('art/pop-arena.svg', 'base64'),
  ROSTER_DATA: json(units),
  START_DATA: json(data),
  PRESET_KEY: json(createHash('sha256').update(json(data)).digest('hex').slice(0, 16)),
  '/*DRAW_CODE*/': source,
}
const page = read('tools/pop-size.template.html').replace(
  /GAME_FONT_LAT|GAME_FONT_TR|GAME_BG|ROSTER_DATA|START_DATA|PRESET_KEY|\/\*DRAW_CODE\*\//g,
  (key) => replacements[key],
)
writeFileSync(output, page)
