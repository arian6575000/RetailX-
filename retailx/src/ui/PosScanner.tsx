import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Modal, Vibration, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, IconButton, Muted, Row, T } from './kit';
import { CustomerPicker } from './CustomerPicker';
import { ProductImage } from './ProductImage';
import { useApp } from '../ctx/AppContext';
import { useCart } from '../ctx/Cart';
import { lineTotal } from '../lib/calc';
import { Fmt } from '../lib/format';
import { C } from '../lib/theme';

export type ScanResult = { ok: boolean; message: string };
/** A code is added again only after it has been out of the camera view for this long. */
const REPEAT_MS = 1500;

interface Props {
  visible: boolean;
  onClose: () => void;
  onCheckout: () => void;
  /** Adds the product for this barcode to the cart and says what happened. */
  onScan: (code: string) => Promise<ScanResult>;
  /** + button on a bill line (the caller checks stock). Returns an error message when it cannot be added. */
  onIncrease: (productId: number) => string | null;
}

/** Split-screen register scanner: camera on the top half, the live bill on the bottom half. Stays open between items. */
export function PosScanner({ visible, onClose, onCheckout, onScan, onIncrease }: Props) {
  const { t } = useApp();
  const cart = useCart();
  const [perm, ask] = useCameraPermissions();
  const [status, setStatus] = useState<ScanResult | null>(null);
  const seen = useRef(new Map<string, number>());
  const busy = useRef(false);
  useEffect(() => { if (visible) { seen.current.clear(); busy.current = false; setStatus(null); } }, [visible]);

  const scanned = async (data: string) => {
    const code = data.trim();
    const now = Date.now(), last = seen.current.get(code) ?? 0;
    if (!code || (busy.current && !seen.current.has(code))) return;
    seen.current.set(code, now);
    if (now - last < REPEAT_MS || busy.current) return;
    busy.current = true;
    try {
      const r = await onScan(code);
      setStatus(r); Vibration.vibrate(r.ok ? 60 : [0, 80, 80, 80]);
    } finally { busy.current = false; }
  };
  const plus = (id: number) => { const err = onIncrease(id); if (err) setStatus({ ok: false, message: err }); };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ flex: 9, backgroundColor: '#000' }}>
          {perm?.granted ? (
            <CameraView style={{ flex: 1 }} facing="back" active={visible}
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'] }}
              onBarcodeScanned={(r) => { scanned(String(r.data)); }} />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
              <T color="#fff" center style={{ marginBottom: 14 }}>{t('cameraDenied')}</T>
              <Button label={t('enable')} onPress={() => ask()} />
            </View>
          )}
          {perm?.granted ? (
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: '70%', height: '46%', borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 14 }} />
            </View>
          ) : null}
          <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: 12, flexDirection: 'row' }}>
            <IconButton onDark icon="close" onPress={onClose} />
          </SafeAreaView>
        </View>

        <SafeAreaView edges={['bottom']} style={{ flex: 11, paddingHorizontal: 14, paddingTop: 10 }}>
          <View style={{ borderRadius: 10, paddingVertical: 7, paddingHorizontal: 12, marginBottom: 8, backgroundColor: !status ? C.fill : status.ok ? '#E7F7F0' : '#FDEBED' }}>
            <T size={13} bold={!!status} color={!status ? C.soft : status.ok ? '#0B7A55' : '#C0243A'} center numberOfLines={1}>{status ? status.message : t('scanStart')}</T>
          </View>
          <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <T bold size={15}>{`${t('bill')} · ${cart.count} ${t('items')}`}</T>
            <T bold size={17} color={C.primary}>{Fmt.money(cart.subtotal)}</T>
          </Row>
          <FlatList
            data={[...cart.lines].reverse()} keyExtractor={(l) => String(l.productId)} style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Muted center style={{ marginTop: 20 }}>{t('emptyCart')}</Muted>}
            renderItem={({ item: l }) => (
              <Row gap={10} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <ProductImage uri={l.image} style={{ width: 40, height: 40 }} iconSize={18} />
                <View style={{ flex: 1 }}>
                  <T bold size={14} numberOfLines={1}>{l.name}</T>
                  <Muted size={12}>{`${Fmt.money(l.price)} · ${Fmt.money(lineTotal(l.price, l.qty))}`}</Muted>
                </View>
                <IconButton icon="remove" size={15} onPress={() => cart.setQty(l.productId, l.qty - 1)} style={{ width: 30, height: 30 }} />
                <T bold style={{ minWidth: 22 }} center>{String(l.qty)}</T>
                <IconButton icon="add" size={15} solid onPress={() => plus(l.productId)} style={{ width: 30, height: 30 }} />
              </Row>
            )} />
          <View style={{ paddingTop: 8, paddingBottom: 8 }}>
            <CustomerPicker />
            <Row>
              <Button block variant="ghost" label={t('done')} onPress={onClose} />
              <Button block icon="cart" label={t('goCheckout')} onPress={onCheckout} disabled={!cart.lines.length} />
            </Row>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
