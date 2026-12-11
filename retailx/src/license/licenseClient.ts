// License check for RetailX (offline, Ed25519) + RetailX License Hub + one-time demo. Storage: Android Keystore via expo-secure-store.
import * as SecureStore from "expo-secure-store";
import { hasFeature, Payload, Reason, verifyLicense, VerifyResult } from "./licenseCore";
import { getDeviceId, getLegacyDeviceId } from "./deviceId";
import { hubActivate, hubServerTime, hubSync, hubTrial, isHubBlocked } from "./hubClient";
import { isFreshLicense, issuedAt, serverConfirmsClock } from "./clockCore";
import { evalTrial, mergeStart, TrialState } from "./trialCore";
import { ACCEPT_LEGACY_DEVICE_ID, KEY_CONFIGURED, PROJECT_CODE, PUBLIC_KEY_HEX } from "./config";

export type CheckResult = VerifyResult | { ok: false; reason: "config" | "blocked" };

const K_LICENSE = "mpos_license";
const K_LASTSEEN = "mpos_lastseen";
const K_ISSUED = "mpos_lastissued";
const K_TRIAL = "mpos_trial_start";
const opts = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

const readNum = async (k: string) => parseInt((await SecureStore.getItemAsync(k, opts)) ?? "", 10) || undefined;
const writeNum = (k: string, v: number) => SecureStore.setItemAsync(k, String(v), opts);

async function verify(license: string, lastSeen: number | undefined): Promise<VerifyResult> {
  const base = { publicKeyHex: PUBLIC_KEY_HEX, projectCode: PROJECT_CODE, lastSeen };
  const r = verifyLicense(license, { ...base, machineId: await getDeviceId() });
  if (!r.ok && r.reason === "machine" && ACCEPT_LEGACY_DEVICE_ID) return verifyLicense(license, { ...base, machineId: await getLegacyDeviceId() });
  return r;
}

/** activating = the user is entering this key now (a newly issued key may then clear a wrong-date lock without internet). */
async function check(license: string, activating = false): Promise<CheckResult> {
  if (!KEY_CONFIGURED) return { ok: false, reason: "config" };
  let lastSeen = await readNum(K_LASTSEEN);
  let r = await verify(license, lastSeen);
  if (!r.ok && r.reason === "clock") {
    let trusted = false;
    if (activating) {
      const clean = await verify(license, undefined);
      if (clean.ok) {
        // installs from before this check have no K_ISSUED: use the saved license instead
        const saved = await SecureStore.getItemAsync(K_LICENSE, opts);
        const old = saved ? await verify(saved, undefined) : undefined;
        const lastIssued = (await readNum(K_ISSUED)) ?? (old?.ok ? issuedAt(old.payload.created_at) : undefined);
        trusted = isFreshLicense(issuedAt(clean.payload.created_at), lastIssued, Date.now());
      }
    }
    if (!trusted) trusted = serverConfirmsClock(await hubServerTime(), Date.now());
    if (trusted) { lastSeen = undefined; r = await verify(license, undefined); }
  }
  // The signing key is specific to this project, so a Hub key without project_code is valid; one with a different project_code is rejected inside verifyLicense.
  if (r.ok) await writeNum(K_LASTSEEN, Math.max(Date.now(), lastSeen ?? 0));
  return r;
}

/** User pasted a license: save it only if valid. */
export async function activateLicense(license: string): Promise<CheckResult> {
  const key = license.trim();
  const r = await check(key, true);
  if (!r.ok) return r;
  await SecureStore.setItemAsync(K_LICENSE, key, opts);
  const issued = issuedAt(r.payload.created_at);
  if (issued !== undefined) await writeNum(K_ISSUED, Math.max(issued, (await readNum(K_ISSUED)) ?? 0));
  // Tell the Hub (best effort, never blocks activation), then apply a kill switch if the Hub already blocked this device.
  const id = await getDeviceId();
  await hubActivate(id, key);
  await hubSync(id, key, true);
  if (await isHubBlocked()) return { ok: false, reason: "blocked" };
  return r;
}

/** Call on every app start and when the app returns to foreground. */
export async function checkSavedLicense(): Promise<CheckResult> {
  let saved: string | null = null;
  try { saved = await SecureStore.getItemAsync(K_LICENSE, opts); } catch { /* keystore unavailable */ }
  if (!saved) return { ok: false, reason: "format" };
  const r = await check(saved);
  if (r.ok && (await isHubBlocked())) return { ok: false, reason: "blocked" };
  return r;
}

/** Heartbeat + kill switch for the saved license. True when the Hub changed the blocked state (re-run checkSavedLicense). */
export async function refreshFromHub(force = false): Promise<boolean> {
  let saved: string | null = null;
  try { saved = await SecureStore.getItemAsync(K_LICENSE, opts); } catch { /* keystore unavailable */ }
  if (!saved) return false;
  return hubSync(await getDeviceId(), saved, force);
}

/** Saves the earliest known demo start locally (never moves it later). */
async function saveStart(local: number | undefined, server: number | undefined): Promise<number | undefined> {
  const start = mergeStart(local, server);
  if (start !== undefined && start !== local) await writeNum(K_TRIAL, start);
  return start;
}

/**
 * One-time demo state. Only meaningful while no license is saved.
 * The start time is kept on the device AND (once the Hub has the trial endpoint) on the server, so clearing data cannot restart it.
 */
export async function getTrialState(): Promise<TrialState> {
  let start = await readNum(K_TRIAL);
  let lastSeen = await readNum(K_LASTSEEN);
  if (start === undefined) start = await saveStart(start, await hubTrial(await getDeviceId(), false));
  let r = evalTrial(start, Date.now(), lastSeen);
  if (r.status === "clock" && serverConfirmsClock(await hubServerTime(), Date.now())) { lastSeen = undefined; r = evalTrial(start, Date.now()); }
  if (r.status !== "clock") await writeNum(K_LASTSEEN, Math.max(Date.now(), lastSeen ?? 0));
  return r;
}

/** Starts the one-time demo. Does nothing if it was already started (even if it has ended), here or on the server. */
export async function startTrial(): Promise<TrialState> {
  const local = await readNum(K_TRIAL);
  const server = await hubTrial(await getDeviceId(), true);
  await saveStart(local, server ?? (local === undefined ? Date.now() : undefined));
  return getTrialState();
}

export const can = (p: Payload, feature: string) => hasFeature(p, feature);

export const REASON_KEYS: Record<Reason | "config" | "blocked", string> = {
  format: "licFormat", signature: "licSignature", project: "licProject", machine: "licMachine", expired: "licExpired", clock: "licClock", config: "licConfig", blocked: "licBlocked",
};
