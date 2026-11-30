// READ: list pantry items with search, filters and categories.
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../../../context/AuthContext';
import { listItems } from '../../../lib/pantry';
import { PantryItemCard } from '../../../components/Cards';
import { Button, ChipRow, EmptyState, FAB, SearchBar } from '../../../components/ui';
import { CATEGORIES, colors, spacing } from '../../../theme';

const FILTERS = [
  { key: 'active', label: 'All active' },
  { key: 'expiring', label: 'Expiring soon', icon: 'alarm-outline' },
  { key: 'expired', label: 'Expired', icon: 'warning-outline' },
  { key: 'history', label: 'History', icon: 'time-outline' },
];

const EMPTY = {
  active: ['Your pantry is empty', 'Add the food you buy so SaveBite can remind you before it expires.'],
  expiring: ['Nothing expiring soon', 'No items expire in the next 3 days.'],
  expired: ['No expired food', 'Nice! Keep using items before they expire.'],
  history: ['No history yet', 'Items you mark as used, shared or wasted appear here.'],
};

export default function PantryScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  // The filter lives in the URL (?filter=expiring) so the Home screen tiles can link to it.
  const filter = EMPTY[params.filter] ? params.filter : 'active';
  const setFilter = (f) => router.setParams({ filter: f });
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    setItems(await listItems(db, user.id, { search, category, filter }));
  }, [db, user.id, search, category, filter]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const [emptyTitle, emptyMsg] = EMPTY[filter];
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search your food…" />
        <ChipRow options={FILTERS} value={filter} onChange={setFilter} style={{ marginTop: spacing.md }} />
        <ChipRow
          options={[{ key: 'All', icon: 'apps' }, ...CATEGORIES]}
          value={category}
          onChange={setCategory}
          style={{ marginTop: spacing.sm }}
        />
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        renderItem={({ item }) => <PantryItemCard item={item} onPress={() => router.push(`/item/${item.id}`)} />}
        ListEmptyComponent={
          <EmptyState
            icon="basket-outline"
            title={search || category !== 'All' ? 'No matching items' : emptyTitle}
            message={search || category !== 'All' ? 'Try a different search or category.' : emptyMsg}
            action={
              filter === 'active' && !search ? (
                <Button title="Add your first item" icon="add" onPress={() => router.push('/item-form')} />
              ) : null
            }
          />
        }
      />
      <FAB label="Add food" onPress={() => router.push('/item-form')} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
