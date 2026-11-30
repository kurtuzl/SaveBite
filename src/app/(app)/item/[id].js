// Pantry item details: mark used / wasted, share it, find recipes, edit (UPDATE) or DELETE.
import { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { deleteItem, getItem, setItemStatus } from '../../../lib/pantry';
import { expiryStatus, formatDate } from '../../../lib/dates';
import { Badge, Button, Card, EmptyState, Loading, confirm } from '../../../components/ui';
import { CURRENCY } from '../../../config';
import { categoryIcon, colors, radius, spacing } from '../../../theme';

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color={colors.textMuted} />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const STATUS_TEXT = { used: 'You used this item 🎉', shared: 'You shared this item ❤️', wasted: 'This item was wasted' };

export default function ItemDetailScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const { id } = useLocalSearchParams();
  const [item, setItem] = useState(undefined);

  const load = useCallback(async () => {
    setItem(await getItem(db, Number(id), user.id));
  }, [db, id, user.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (item === undefined) return <Loading />;
  if (!item) return <EmptyState icon="alert-circle-outline" title="Item not found" message="It may have been deleted." />;

  const exp = expiryStatus(item.expiry_date);
  const active = item.status === 'active';

  const changeStatus = async (status) => {
    await setItemStatus(db, item.id, user.id, status);
    if (status === 'active') load();
    else goBack();
  };

  const onDelete = async () => {
    const ok = await confirm('Delete item?', `"${item.name}" will be permanently removed.`, 'Delete', true);
    if (!ok) return;
    await deleteItem(db, item.id, user.id);
    goBack();
  };

  const onWasted = async () => {
    const ok = await confirm('Mark as wasted?', 'It will be counted as wasted food in your impact stats.', 'Mark wasted', true);
    if (ok) changeStatus('wasted');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {item.image_uri ? (
        <Image source={{ uri: item.image_uri }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Ionicons name={categoryIcon(item.category)} size={64} color={colors.primary} />
        </View>
      )}

      <Text style={styles.name}>{item.name}</Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
        {active ? <Badge label={exp.label} color={exp.color} bg={exp.bg} icon="time-outline" /> : null}
        <Badge label={item.category} color={colors.textMuted} bg={colors.border} />
      </View>
      {!active ? <Text style={styles.statusText}>{STATUS_TEXT[item.status]}</Text> : null}

      <Card style={{ marginTop: spacing.lg }}>
        <InfoRow icon="cube-outline" label="Quantity" value={`${item.quantity} ${item.unit}`} />
        <InfoRow icon="calendar-outline" label="Expires" value={formatDate(item.expiry_date)} />
        <InfoRow icon="pricetag-outline" label="Price" value={item.price ? `${CURRENCY}${item.price}` : '—'} />
        {item.notes ? <InfoRow icon="document-text-outline" label="Notes" value={item.notes} /> : null}
      </Card>

      {active ? (
        <>
          <Text style={styles.section}>What will you do with it?</Text>
          <Button title="I used it" icon="checkmark-circle" onPress={() => changeStatus('used')} />
          <Button
            title="Share with community"
            icon="gift"
            variant="accent"
            style={{ marginTop: spacing.sm }}
            onPress={() => router.push({ pathname: '/post-form', params: { itemId: item.id } })}
          />
          <Button
            title="Find recipes"
            icon="restaurant"
            variant="ghost"
            style={{ marginTop: spacing.sm }}
            onPress={() => router.push({ pathname: '/recipes', params: { ingredient: item.name } })}
          />
          <View style={styles.row}>
            <Button title="Edit" icon="create-outline" variant="outline" style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/item-form', params: { id: item.id } })} />
            <Button title="Wasted" icon="trash-bin-outline" variant="dangerOutline" style={{ flex: 1 }} onPress={onWasted} />
          </View>
        </>
      ) : (
        <Button title="Move back to pantry" icon="arrow-undo" variant="outline" style={{ marginTop: spacing.lg }}
          onPress={() => changeStatus('active')} />
      )}
      <Button title="Delete item" icon="trash" variant="danger" style={{ marginTop: spacing.sm }} onPress={onDelete} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, maxWidth: 640, width: '100%', alignSelf: 'center' },
  image: { width: '100%', height: 220, borderRadius: radius.lg, backgroundColor: colors.border },
  placeholder: { backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 26, fontWeight: '800', color: colors.text, marginTop: spacing.lg },
  statusText: { marginTop: spacing.sm, fontSize: 15, color: colors.textMuted, fontWeight: '600' },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: 8 },
  infoLabel: { color: colors.textMuted, width: 80 },
  infoValue: { flex: 1, color: colors.text, fontWeight: '600' },
  section: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.xl, marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});
