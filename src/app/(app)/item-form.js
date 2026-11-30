// CREATE / UPDATE a pantry item. Opened as /item-form (new) or /item-form?id=5 (edit).
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../../context/AuthContext';
import { createItem, getItem, updateItem } from '../../lib/pantry';
import { addDays, isValidISODate, toISODate } from '../../lib/dates';
import DateField from '../../components/DateField';
import PhotoField from '../../components/PhotoField';
import { Button, ChipRow, Input, Label, Loading, notify } from '../../components/ui';
import { CURRENCY } from '../../config';
import { CATEGORIES, UNITS, spacing } from '../../theme';

const EMPTY_FORM = {
  name: '',
  category: 'Vegetables',
  quantity: '1',
  unit: 'pcs',
  price: '',
  expiry_date: toISODate(addDays(new Date(), 7)),
  image_uri: null,
  notes: '',
};

export default function ItemFormScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const { id } = useLocalSearchParams();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      const item = await getItem(db, Number(id), user.id);
      if (item) {
        setForm({
          name: item.name,
          category: item.category,
          quantity: String(item.quantity),
          unit: item.unit,
          price: item.price ? String(item.price) : '',
          expiry_date: item.expiry_date,
          image_uri: item.image_uri,
          notes: item.notes || '',
        });
      }
      setLoading(false);
    })();
  }, [db, id, isEdit, user.id]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Food name is required.';
    if (!(Number(form.quantity) > 0)) e.quantity = 'Enter a quantity greater than 0.';
    if (form.price && !(Number(form.price) >= 0)) e.price = 'Enter a valid amount.';
    if (!isValidISODate(form.expiry_date)) e.expiry_date = 'Enter a valid date (YYYY-MM-DD).';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (isEdit) await updateItem(db, Number(id), user.id, form);
      else await createItem(db, user.id, form);
      goBack();
    } catch (e) {
      notify('Could not save', e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: isEdit ? 'Edit Item' : 'Add Food Item' }} />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Input label="Food name *" value={form.name} onChangeText={set('name')} placeholder="e.g. Chicken breast" error={errors.name} />

        <Label>Category</Label>
        <ChipRow options={CATEGORIES} value={form.category} onChange={set('category')} style={{ marginBottom: spacing.md }} />

        <View style={styles.row}>
          <Input
            label="Quantity *"
            value={form.quantity}
            onChangeText={set('quantity')}
            keyboardType="decimal-pad"
            style={{ flex: 1 }}
            error={errors.quantity}
          />
          <Input
            label={`Price (${CURRENCY})`}
            value={form.price}
            onChangeText={set('price')}
            keyboardType="decimal-pad"
            placeholder="0"
            style={{ flex: 1 }}
            error={errors.price}
          />
        </View>
        <Label>Unit</Label>
        <ChipRow options={UNITS} value={form.unit} onChange={set('unit')} style={{ marginBottom: spacing.md }} />

        <DateField value={form.expiry_date} onChange={set('expiry_date')} error={errors.expiry_date} />
        <PhotoField value={form.image_uri} onChange={set('image_uri')} />
        <Input label="Notes" value={form.notes} onChangeText={set('notes')} placeholder="Where is it stored? Opened?" multiline />

        <Button title={isEdit ? 'Save Changes' : 'Add to Pantry'} icon="checkmark" onPress={onSave} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, maxWidth: 640, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', gap: spacing.md },
});
