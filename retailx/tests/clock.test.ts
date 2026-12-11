import assert from 'node:assert/strict';
import { isFreshLicense, issuedAt, serverConfirmsClock } from '../src/license/clockCore';

const DAY = 86400000;
const t0 = Date.UTC(2026, 11, 11, 10);
assert.equal(issuedAt('2026-12-11T10:00:00.000000'), t0);
assert.equal(issuedAt('2026-12-11T10:00:00.000Z'), t0);
assert.equal(issuedAt(''), undefined);
assert.equal(serverConfirmsClock(t0, t0 + 3600000), true);
assert.equal(serverConfirmsClock(t0, t0 - 30 * DAY), false);
assert.equal(serverConfirmsClock(undefined, t0), false);
assert.equal(isFreshLicense(t0, undefined, t0 + DAY), true);
assert.equal(isFreshLicense(t0, t0 - DAY, t0), true);
assert.equal(isFreshLicense(t0, t0, t0), false); // same key again
assert.equal(isFreshLicense(t0 - DAY, t0, t0 - DAY), false); // older key with the clock turned back
assert.equal(isFreshLicense(t0, undefined, t0 + 10 * DAY), false);
console.log('clock tests passed');
