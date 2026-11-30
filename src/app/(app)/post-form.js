// CREATE / UPDATE a community food post.
//   /post-form            → new post
//   /post-form?itemId=3   → new post pre-filled from a pantry item
//   /post-form?id=7       → edit an existing post
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../../context/AuthContext';
import { createPost, getPost, updatePost } from '../../lib/share';
import { getItem, setItemStatus } from '../../lib/pantry';
import { isValidISODate } from '../../lib/dates';
import DateField from '../../components/DateField';
import PhotoField from '../../components/PhotoField';
import { Button, ChipRow, Input, Label, Loading, notify } from '../../components/ui';
import { CATEGORIES, colors, spacing } from '../../theme';

export default function PostFormScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const { id, itemId } = useLocalSearchParams();
  const isEdit = Boolean(id);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Cooked Food',
    quantity: '',
    expiry_date: '',
    pickup_location: user.location || '',
    contact: user.phone || '',
    image_uri: null,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(Boolean(id || itemId));
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    (async () => {
      try {
        if (id) {
          const p = await getPost(db, id);
          if (p) {
            setForm({
              title: p.title,
              description: p.description || '',
              category: p.category,
              quantity: p.quantity || '',
              expiry_date: p.expiry_date || '',
              pickup_location: p.pickup_location,
              contact: p.contact || '',
              image_uri: p.image_uri,
            });
          }
        } else if (itemId) {
          const item = await getItem(db, Number(itemId), user.id);
          if (item) {
            setForm((f) => ({
              ...f,
              title: item.name,
              category: item.category,
              quantity: `${item.quantity} ${item.unit}`,
              expiry_date: item.expiry_date,
              image_uri: item.image_uri,
              description: item.notes || '',
            }));
          }
        }
      } catch (e) {
        notify('Could not load', e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [db, id, itemId, user.id]);

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'What food are you sharing?';
    if (!form.pickup_location.trim()) e.pickup_location = 'Where can people pick it up?';
    if (form.expiry_date && !isValidISODate(form.expiry_date)) e.expiry_date = 'Enter a valid date (YYYY-MM-DD).';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      if (isEdit) {
        await updatePost(db, id, user, form);
        goBack();
      } else {
        const newId = await createPost(db, user, { ...form, pantry_item_id: itemId ? Number(itemId) : null });
        if (itemId) await setItemStatus(db, Number(itemId), user.id, 'shared');
        router.replace(`/post/${newId}`);
      }
    } catch (e) {
      notify('Could not save post', e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: isEdit ? 'Edit Post' : 'Share Food' }} />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {!isEdit ? (
          <Text style={styles.hint}>
            Share food that is still safe to eat. Neighbors can reserve it and pick it up from you for free.
          </Text>
        ) : null}
        <Input label="What are you sharing? *" value={form.title} onChangeText={set('title')}
          placeholder="e.g. 2 servings of adobo, 1kg rice" error={errors.title} />
        <Label>Category</Label>
        <ChipRow options={CATEGORIES} value={form.category} onChange={set('category')} style={{ marginBottom: spacing.md }} />
        <Input label="Quantity" value={form.quantity} onChangeText={set('quantity')} placeholder="e.g. 3 pcs, good for 2 people" />
        <Input label="Description" value={form.description} onChangeText={set('description')} multiline
          placeholder="Condition, when it was cooked, allergens…" />
        <DateField label="Best before (optional)" value={form.expiry_date} onChange={set('expiry_date')} error={errors.expiry_date} />
        <Input label="Pickup location *" value={form.pickup_location} onChangeText={set('pickup_location')}
          placeholder="Barangay / street / landmark" error={errors.pickup_location} />
        <Input label="Contact (phone / messenger)" value={form.contact} onChangeText={set('contact')} placeholder="How to reach you" />
        <PhotoField value={form.image_uri} onChange={set('image_uri')} />
        <Button title={isEdit ? 'Save Changes' : 'Post to Community'} icon="send" onPress={onSave} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, maxWidth: 640, width: '100%', alignSelf: 'center' },
  hint: {
    backgroundColor: colors.accentLight,
    color: colors.text,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
});
