import assert from 'node:assert/strict';
import { evalTrial, mergeStart, parseServerStart, TRIAL_DAYS } from '../src/license/trialCore';

const DAY = 86400000;
const t0 = Date.UTC(2026, 10, 16);
assert.deepEqual(evalTrial(undefined, t0), { status: 'unused' });
assert.deepEqual(evalTrial(t0, t0), { status: 'active', daysLeft: TRIAL_DAYS });
assert.deepEqual(evalTrial(t0, t0 + 3 * DAY), { status: 'active', daysLeft: 4 });
assert.deepEqual(evalTrial(t0, t0 + 7 * DAY - 1000), { status: 'active', daysLeft: 1 });
assert.deepEqual(evalTrial(t0, t0 + 7 * DAY), { status: 'expired' });
assert.deepEqual(evalTrial(t0, t0 + 30 * DAY), { status: 'expired' });
// clock moved back after the app saw a later time
assert.deepEqual(evalTrial(t0, t0 + 1 * DAY, t0 + 5 * DAY), { status: 'clock' });
assert.deepEqual(evalTrial(t0, t0 - 2 * DAY), { status: 'clock' });
// server start time: seconds, ms and ISO are accepted; junk and future times are ignored
assert.equal(parseServerStart(Math.floor(t0 / 1000), t0 + DAY), t0);
assert.equal(parseServerStart(t0, t0 + DAY), t0);
assert.equal(parseServerStart(new Date(t0).toISOString(), t0 + DAY), t0);
assert.equal(parseServerStart('nonsense', t0), undefined);
assert.equal(parseServerStart(null, t0), undefined);
assert.equal(parseServerStart(t0 + 30 * DAY, t0), undefined);
// the earliest start always wins: reinstalling can never extend the demo
assert.equal(mergeStart(undefined, t0), t0);
assert.equal(mergeStart(t0 + 2 * DAY, t0), t0);
assert.equal(mergeStart(t0, t0 + 2 * DAY), t0);
assert.equal(mergeStart(undefined, undefined), undefined);
console.log('trial.test.ts OK');
