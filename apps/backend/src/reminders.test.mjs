import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claim, resolveTap } from './reminders.mjs';
const now = Date.UTC(2026, 10, 27, 18);
const catalog = [
  { stories: [{ id: 'move', title: 'Moving', image: 'https://example.com/image.jpg' }] },
];
function reader() {
  return {
    reminder: { zone: 'UTC', hour: 18 },
    activity: { move: { reading: 'in_progress', lastSeenAt: now - 7200000 } },
  };
}
test('one reminder for recent unfinished activity at the chosen local time', () => {
  const user = reader();
  assert.equal(claim(user, catalog, now - 3600000), null);
  user.lastReminder = claim(user, catalog, now);
  assert.equal(user.lastReminder.id, 'move');
  assert.equal(claim(user, catalog, now), null);
  assert.equal(claim(user, catalog, now + 86400000), null);
  assert.equal(resolveTap(user, catalog, user.lastReminder.key, now), 'move');
  user.timeline = [{ kind: 'milestone', id: 'move' }];
  assert.equal(resolveTap(user, catalog, user.lastReminder.key, now), null);
});
test('skips completion, old activity, disabled reminders and brand-new readers', () => {
  const user = reader();
  user.activity.move.reading = 'completed';
  assert.equal(claim(user, catalog, now), null);
  user.activity.move.reading = 'in_progress';
  user.activity.move.lastSeenAt = 1;
  assert.equal(claim(user, catalog, now), null);
  assert.equal(claim({ activity: {} }, catalog, now), null);
});
