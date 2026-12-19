'use strict';
/**
 * Regression: recordProgress must reject negative/zero/fractional/NaN/unsafe
 * deltas before any write so progress, claimed and streak stay unchanged.
 */
const { expect } = require('chai');
const QuestModel = require('../../../src/models/Quest.model');
const db = require('../../../src/config/database');

describe('QuestModel.recordProgress rejects invalid deltas', () => {
  before(async () => {
    await db('quests').where({ quest_id: 'delta-guard-test' }).del();
    await db('quests').insert({
      quest_id: 'delta-guard-test',
      title: 'Delta Guard',
      target: 5,
    });
    await db('user_quests').where({ user_id: 999001 }).del();
    await db('user_quests').insert({
      user_id: 999001,
      quest_id: (await db('quests').where({ quest_id: 'delta-guard-test' }).first()).id,
      progress: 2,
      claimed: false,
      streak: 1,
    });
  });

  after(async () => {
    await db('user_quests').where({ user_id: 999001 }).del();
    await db('quests').where({ quest_id: 'delta-guard-test' }).del();
  });

  async function snapshot() {
    return db('user_quests').where({ user_id: 999001 }).first();
  }

  const invalidDeltas = [
    ['negative', -1],
    ['zero', 0],
    ['fractional', 1.5],
    ['NaN', NaN],
    ['unsafe large', Number.MAX_SAFE_INTEGER + 1],
    ['Infinity', Infinity],
    ['string', '3'],
    ['null', null],
  ];

  for (const [label, delta] of invalidDeltas) {
    it(`rejects ${label} delta without changing progress/claimed/streak`, async () => {
      const before = await snapshot();
      const result = await QuestModel.recordProgress(999001, 'delta-guard-test', delta);
      expect(result).to.equal(null);
      const after = await snapshot();
      expect(after.progress).to.equal(before.progress);
      expect(after.claimed).to.equal(before.claimed);
      expect(after.streak).to.equal(before.streak);
    });
  }

  it('valid positive safe-integer delta still clamps and advances streak once', async () => {
    const result = await QuestModel.recordProgress(999001, 'delta-guard-test', 10);
    expect(result).to.not.equal(null);
    expect(result.progress).to.equal(5); // clamped to target
    expect(result.streak).to.equal(2); // advanced exactly once
    expect(result.claimed).to.equal(false);
  });
});
