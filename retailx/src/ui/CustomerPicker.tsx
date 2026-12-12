import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Field, IconButton, ListItem, Muted, Row, SearchBar, Sheet, T } from './kit';
import { useApp } from '../ctx/AppContext';
import { useCart } from '../ctx/Cart';
import { useCan } from '../license/LicenseGate';
import { Repo } from '../db/repo';
import type { Customer } from '../db/types';
import { errKey } from '../lib/errors';
import { C, RADIUS } from '../lib/theme';

/** "Customer on this bill" row: pick an existing customer, add a new one, or leave it as walk-in. */
export function CustomerPicker() {
  const { t, toast } = useApp();
  const { customer, setCustomer } = useCart();
  const can = useCan();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<Customer[]>([]);
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return list.filter((c) => !s || `${c.name} ${c.phone}`.toLowerCase().includes(s)).slice(0, 50); }, [list, q]);
  const show = () => { setQ(''); setName(''); setPhone(''); setOpen(true); Repo.listCustomers().then(setList).catch(() => {}); };
  const pick = (c: Customer | null) => { setCustomer(c ? { id: c.id, name: c.name } : null); setOpen(false); };
  const addNew = async () => {
    try {
      const id = await Repo.saveCustomer({ name, phone });
      setCustomer({ id, name: name.trim() }); setOpen(false);
    } catch (e) { toast(t(errKey(e).key), 'error'); }
  };

  if (!can('customers.manage')) return null;
  return (
    <>
      <Pressable onPress={show} style={{ backgroundColor: '#fff', borderRadius: RADIUS.md, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10 }}>
        <Row gap={10}>
          <Ionicons name={customer ? 'person' : 'person-add-outline'} size={20} color={C.primary} />
          <View style={{ flex: 1 }}>
            <Muted size={11.5}>{t('customer')}</Muted>
            <T bold size={14} numberOfLines={1}>{customer ? customer.name : t('walkIn')}</T>
          </View>
          {customer ? <IconButton icon="close" size={15} onPress={() => setCustomer(null)} style={{ width: 28, height: 28 }} /> : <T bold size={13} color={C.primary}>{t('attachCustomer')}</T>}
        </Row>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('customer')} scroll>
        <SearchBar value={q} onChangeText={setQ} placeholder={t('search')} />
        <ListItem title={t('walkIn')} onPress={() => pick(null)} />
        {shown.map((c) => <ListItem key={c.id} title={c.name} sub={c.phone || undefined} onPress={() => pick(c)} />)}
        <T bold size={14} style={{ marginTop: 16, marginBottom: 8 }}>{t('addNewCustomer')}</T>
        <Field label={t('name')} value={name} onChangeText={setName} />
        <Field label={t('phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" ltr />
        <Button icon="checkmark" label={t('attachCustomer')} onPress={addNew} disabled={!name.trim()} />
      </Sheet>
    </>
  );
}
