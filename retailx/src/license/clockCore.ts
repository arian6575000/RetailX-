// Recovery from a "device date is wrong" lock. The app remembers the latest time it has seen (rollback guard); if the phone date was
// once set ahead, that memory is in the future. It is only reset on trusted evidence: the Hub's clock, or a newly issued license.
const DAY = 86400000;

/** License created_at ("2026-11-07T10:56:35.015707" or with Z) read as UTC ms. */
export function issuedAt(createdAt: string | undefined): number | undefined {
  const t = Date.parse(`${(createdAt ?? '').slice(0, 19)}Z`);
  return Number.isNaN(t) ? undefined : t;
}

/** The Hub says the device date is right (within a day). */
export const serverConfirmsClock = (server: number | undefined, device: number) => server !== undefined && Math.abs(server - device) < DAY;

/** A signed license newer than any activated before, issued within the last 3 days by this device's date. An old key can't be replayed. */
export function isFreshLicense(issued: number | undefined, lastIssued: number | undefined, now: number): boolean {
  if (issued === undefined || (lastIssued !== undefined && issued <= lastIssued)) return false;
  return now >= issued - DAY && now <= issued + 3 * DAY;
}
