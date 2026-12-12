// Wrap the app: children render only with a valid license. useLicense() gives plan / features / days left.
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Share, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../ctx/AppContext';
import { Button, Card, Credit, Field, Muted, Screen, T, TopBannerContext } from '../ui/kit';
import { C } from '../lib/theme';
import { getDeviceId } from './deviceId';
import { activateLicense, CheckResult, checkSavedLicense, getTrialState, REASON_KEYS, refreshFromHub, startTrial } from './licenseClient';
import type { TrialState } from './trialCore';
import type { Payload } from './licenseCore';
import { FeatureKey, featureOn } from './permissions';

type Info = { payload: Payload; daysLeft: number | null; isTrial?: boolean; openActivation?: () => void };
// max_users 0 = no staff limit during the demo; features fall back to the schema defaults.
const trialPayload = (): Payload => ({ machine_id: '', client_name: 'Demo', plan_name: 'Free demo', max_users: 0, created_at: '', expiry_date: '', is_lifetime: false, features: {} });
const Ctx = createContext<Info | null>(null);
export const useLicense = () => useContext(Ctx);
/** can('stock.manage') – license decides; keys the license does not mention use the schema default. */
export const useCan = () => { const i = useContext(Ctx); return (k: FeatureKey) => featureOn(i?.payload.features, k); };

export default function LicenseGate({ children }: { children: ReactNode }) {
  const { t, toast } = useApp();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<'loading' | 'ok' | 'locked'>('loading');
  const [info, setInfo] = useState<Info | null>(null);
  const [deviceId, setDeviceId] = useState('');
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [trial, setTrial] = useState<TrialState>({ status: 'unused' });
  const [entering, setEntering] = useState(false); // a demo user opened the activation screen to enter a bought license

  const apply = useCallback((r: CheckResult) => {
    if (r.ok) { setInfo({ payload: r.payload, daysLeft: r.daysLeft }); setState('ok'); setError(''); }
    else { setState('locked'); setInfo(null); setError(r.reason === 'format' ? '' : t(REASON_KEYS[r.reason])); }
  }, [t]);
  const recheck = useCallback(async () => {
    const r = await checkSavedLicense().catch((): CheckResult => ({ ok: false, reason: 'format' }));
    // No license saved -> the one-time demo may apply. A saved but expired/blocked license never falls back to the demo.
    if (!r.ok && r.reason === 'format') {
      const tr = await getTrialState().catch((): TrialState => ({ status: 'unused' }));
      setTrial(tr);
      if (tr.status === 'active') { setInfo({ payload: trialPayload(), daysLeft: tr.daysLeft, isTrial: true }); setState('ok'); setError(''); return; }
    }
    apply(r);
    // Hub heartbeat + kill switch, silent. Also runs while blocked, so unblocking on the Hub opens the app again.
    const blocked = !r.ok && r.reason === 'blocked';
    if (r.ok || blocked) refreshFromHub(blocked).then((changed) => { if (changed) checkSavedLicense().then(apply); }).catch(() => {});
  }, [apply]);
  const beginTrial = async () => {
    setBusy(true);
    try { await startTrial(); await recheck(); } finally { setBusy(false); }
  };

  useEffect(() => {
    getDeviceId().then(setDeviceId).catch(() => {});
    recheck();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') recheck(); });
    return () => sub.remove();
  }, [recheck]);

  const activate = async () => {
    if (!input.trim()) return;
    setBusy(true);
    try {
      const r = await activateLicense(input);
      if (r.ok) { toast(t('licActivated'), 'success'); setInput(''); setEntering(false); apply(r); }
      // show why the key was refused; this never ends a running demo
      else setError(t(REASON_KEYS[r.reason]));
    } finally { setBusy(false); }
  };
  const paste = async () => { try { setInput((await Clipboard.getStringAsync()).trim()); } catch { /* ignore */ } };
  const copyId = async () => { try { await Clipboard.setStringAsync(deviceId); toast(t('copied'), 'success'); } catch { /* ignore */ } };

  if (state === 'loading') return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.primary} /></View>;

  if (state === 'ok' && info && !entering) {
    const warn = info.isTrial || (info.daysLeft !== null && info.daysLeft <= 3);
    return (
      <Ctx.Provider value={{ ...info, openActivation: () => { setError(''); setEntering(true); } }}>
        {/* One thin line under the status bar; screens below must not add the status-bar space a second time. */}
        {warn ? <View style={{ backgroundColor: '#FFF3D6', paddingTop: insets.top, paddingHorizontal: 12 }}><T size={11} center color="#8A5300" style={{ lineHeight: 18 }}>{t(info.isTrial ? 'trialBanner' : 'licExpiring').replace('{n}', String(info.daysLeft))}</T></View> : null}
        <TopBannerContext.Provider value={warn}>
          <SafeAreaInsetsContext.Provider value={warn ? { ...insets, top: 0 } : insets}>{children}</SafeAreaInsetsContext.Provider>
        </TopBannerContext.Provider>
      </Ctx.Provider>
    );
  }

  const problem = error || (trial.status === 'expired' ? t('trialExpired') : trial.status === 'clock' ? t('licClock') : '');
  return (
    <Screen title={t('licTitle')} scroll>
      {trial.status === 'unused' && !error && !entering ? (
        <Card>
          <Muted style={{ marginBottom: 10 }}>{t('trialHint')}</Muted>
          <Button icon="time-outline" label={t('trialStart')} onPress={beginTrial} loading={busy} />
        </Card>
      ) : null}
      <Card>
        <T bold size={15}>{t('licDeviceId')}</T>
        <T selectable size={18} bold color={C.primary} style={{ marginTop: 8, letterSpacing: 0.5, textAlign: 'center' }}>{deviceId || '…'}</T>
        <Muted style={{ marginTop: 8 }}>{t('licHint')}</Muted>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Button block variant="ghost" icon="copy-outline" label={t('licCopy')} onPress={copyId} disabled={!deviceId} />
          <Button block variant="ghost" icon="share-outline" label={t('licShare')} onPress={() => Share.share({ message: deviceId })} disabled={!deviceId} />
        </View>
      </Card>
      <Card>
        <Field label={t('licPaste')} value={input} onChangeText={setInput} multiline autoCapitalize="none" autoCorrect={false} ltr
          placeholder="Paste your license key" />
        {problem ? <T size={13.5} bold color={C.danger} style={{ marginBottom: 10 }}>{problem}</T> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button block variant="ghost" icon="clipboard-outline" label={t('licPasteBtn')} onPress={paste} />
          <Button block icon="key" label={t('licActivate')} onPress={activate} loading={busy} disabled={!input.trim()} />
        </View>
      </Card>
      {entering ? <Button variant="ghost" icon="arrow-back" label={t('trialBack')} onPress={() => { setEntering(false); setError(''); }} /> : null}
      <Credit />
    </Screen>
  );
}
