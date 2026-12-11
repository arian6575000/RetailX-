# Security & license notes (template)

## License (offline, Ed25519)
- `src/license/config.ts` holds `PROJECT_CODE` + `PUBLIC_KEY_HEX`. Until a valid 64-hex public key is present the app shows "build is missing its license key" (fail-closed).
- `npm run license:project` generates the keypair (`.license/<code>.keys.json`, git-ignored — back it up!), writes the Hub registration JSON, and fills `config.ts`.
- Device ID = hash(app prefix + Android ID + model) → `RetailX-XXXX-XXXX-XXXX`. Licenses are device-bound; a factory reset needs a new license.
- Android ID depends on the APK signing key: changing from the debug to a release keystore changes every Device ID.
- `ACCEPT_LEGACY_DEVICE_ID` also accepts the old 20-hex ID; turn it off when no such license is in use.
- Clock-rollback guard (`<slug>` SecureStore `mpos_lastseen`), 3-day expiry warning, re-check on foreground.
- Hub-format keys (`MPOS-LIC-`, `RETAILX-LIC-`, `DPOS-LIC-`) are accepted; the signature, not the prefix, is trusted. A license with a different `project_code` is rejected.
- Wrong-date lock clears when the Hub confirms the time, or when a newly issued key is activated.
- Hub (`HUB_URL`): activate + heartbeat/status every 6 h and kill switch. It only adds a block; unreachable Hub = offline license applies. A kill switch therefore needs the device to come online.
- Free demo: 7 days, once. Without the Hub trial routes (HUB_TRIAL_ENDPOINT.md) "Clear data" or a reinstall restarts it.
- Cannot stop a determined person who patches the APK.

## App security
- PIN: salted + stretched hash in the Android Keystore; lockout (5 wrong → 30 s, doubling, max 1 h) survives app restarts. A 4-digit PIN is a small key space, so the lockout is the real protection.
- Screenshots / screen recording blocked (FLAG_SECURE), recent-apps preview blank.
- `allowBackup=false`; unused permissions blocked.
- Backups can be password-protected (XSalsa20-Poly1305). Restore validates the file (app marker, table allow-list, column allow-list) and is atomic.
- SecureStore keys are prefixed with the app slug, so several apps never collide.
