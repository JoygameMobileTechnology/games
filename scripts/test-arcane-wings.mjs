// Run with node scripts/test-arcane-wings.mjs. No browser or network required.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../arcane-wings/index.html', import.meta.url), 'utf8');
function section(name, end) {
  const start = html.indexOf('// ─── ' + name + ' ───');
  const stop = html.indexOf('// ─── ' + end + ' ───', start);
  assert.ok(start > 0 && stop > start, 'Missing game section ' + name);
  return html.slice(start, stop);
}

// Run the production game logic against an isolated save, without loading its art.
const boot = new Function('document', 'location', 'localStorage', [
  '"use strict";',
  section('CATALOG', 'SOUND'),
  section('ROUTES', 'BOSSES'),
  section('ENGINE', 'MAGIC'),
  'return { save, restore, isComplete, slotCount, unlocked, rank, lockReason, maxDifficulty,',
  '  campaignRoutes, createWaves, campaignHonor, rewards, clearReward, stageGifts, foeNames };',
].join('\n'));
const document = { getElementById: () => ({ getContext: () => ({}) }) };
const load = hash => boot(document, { hash }, { getItem: key => key.endsWith('.active') ? 'true' : null });
const game = load('');
const { save, campaignRoutes, createWaves } = game;
assert.equal(game.isComplete(), false);
assert.equal(load('#tam-guc').isComplete(), true);
assert.equal(load('#sefer').isComplete(), false);
assert.equal(game.slotCount(), 1);
assert.equal(game.unlocked(), 1);
assert.equal(save.owned.filter(Boolean).length, 1);
assert.ok([...save.familiars, ...save.spells, ...save.gear, ...save.potions].every(n => !n));
assert.deepEqual([save.preferred, save.gold, save.crystal, save.honor, save.mana], [0, 0, 0, 0, 150]);
assert.deepEqual(game.stageGifts[3], [[1, 0], [2, 0]]);
assert.ok(game.lockReason('gifts'));
assert.deepEqual(game.clearReward(1, 0), { gold: 500, crystal: 1, scroll: 5, dust: 0, elder: 0 });
assert.equal(game.maxDifficulty(1), 0);
save.stars[0] = 1;
assert.equal(game.lockReason('gifts'), '');
assert.deepEqual(game.clearReward(1, 0), {});
assert.equal(game.maxDifficulty(1), 1);
assert.equal(game.maxDifficulty(2), 0);
save.stars[0] = 2;
assert.equal(game.maxDifficulty(1), 2);
for (const [honor, rank] of [[0, 0], [5, 1], [15, 2], [30, 3], [45, 4]]) {
  save.honor = honor;
  assert.equal(game.rank(), rank);
  assert.equal(Boolean(game.lockReason('trials')), rank < 1);
  assert.equal(Boolean(game.lockReason('gear')), rank < 3);
  assert.equal(Boolean(game.lockReason('orderHall')), rank < 4);
}
const migrated = game.restore({ ...save, v: 4, honor: 27, crystal: 56, activeSlot: 1 });
assert.deepEqual([migrated.honor, migrated.openSlots, migrated.crystal, migrated.activeSlot], [49, 2, 56, 1]);
assert.deepEqual(game.restore(migrated), migrated);

// Digests of the three ordered columns in EnemyCounterSheet, the grouped
// scene waves, and LevelRewardSheet [gold, gem, honor, module] respectively.
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
assert.equal(campaignRoutes.length, 100);
const column = field => campaignRoutes.map(modes => modes.map(field));
assert.equal(digest(column(route => route.total)), 'fef8df07dc69fb90a6d718fe47d2035d972035d00cd335a1fff3bba14d45f1d9');
assert.equal(digest(column(route => route.waves.length)), '28e17eb4c1d0e8f2493c63f3f5c6936e4831af00ad584906f3e3ca4e33075be1');
const payouts = campaignRoutes.map((modes, i) => modes.map((_, h) => {
  const gift = game.rewards(i + 1, h);
  return [gift.gold, gift.crystal, game.campaignHonor(i + 1, h, h), gift.scroll];
}));
assert.equal(digest(payouts), '049a70ec2abbd5581dccc37e2fc2d400467ed3e9b53616aff79f4e3efd7c1d5e');

// Test both escape and defeat, including the brood's two reserved bats.
for (const [i, modes] of campaignRoutes.entries()) {
  for (const [hard, route] of modes.entries()) {
    const expected = {};
    for (const [, roster] of route.waves) {
      for (const [kind, count] of Object.entries(roster)) {
        assert.ok(game.foeNames[kind] && Number.isInteger(count) && count > 0);
        expected[kind] = (expected[kind] || 0) + count;
      }
    }
    for (const shoot of [false, true]) {
      const kills = {};
      const field = createWaves(i + 1, {
        hard, player: { x: 225, y: 660 }, hurt() {},
        bullet(...args) { assert.ok(args.every(Number.isFinite)); },
        kill(x, y, r, kind) { kills[kind] = (kills[kind] || 0) + 1; }
      });
      for (let frame = 0; frame < 6000 && !field.done; frame++) {
        field.step(1 / 24);
        if (shoot) for (const e of field.targets) field.hit(e.x, e.y, 1, Infinity);
      }
      assert.ok(field.done && field.progress === 1, 'Unresolved enemies on level ' + (i + 1));
      assert.equal(field.wave, route.waves.length);
      assert.deepEqual(kills, shoot ? expected : {});
    }
  }
}
console.log('Passed campaign saves, unlocks, 300 reward rows, and 600 wave simulations.');
