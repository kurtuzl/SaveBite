// READ: community feed of free food shared by other users.
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../../../context/AuthContext';
import { listPosts } from '../../../lib/share';
import { PostCard } from '../../../components/Cards';
import { Button, ChipRow, EmptyState, FAB, SearchBar } from '../../../components/ui';
import { isCloudEnabled } from '../../../config';
import { CATEGORIES, colors, spacing } from '../../../theme';

const STATUS_FILTERS = [
  { key: 'available', label: 'Available now', icon: 'checkmark-circle-outline' },
  { key: 'all', label: 'All posts', icon: 'list-outline' },
];

export default function ShareFeedScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState('available');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setPosts(await listPosts(db, { search, category, status }));
    } catch (e) {
      setError(e.message);
    }
  }, [db, search, category, status]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search food or location…" />
        <ChipRow options={STATUS_FILTERS} value={status} onChange={setStatus} style={{ marginTop: spacing.md }} />
        <ChipRow
          options={[{ key: 'All', icon: 'apps' }, ...CATEGORIES]}
          value={category}
          onChange={setCategory}
          style={{ marginTop: spacing.sm }}
        />
      </View>
      {!isCloudEnabled() ? (
        <Text style={styles.banner}>Local mode: posts are saved on this phone. Add Supabase keys to share across phones.</Text>
      ) : null}
      <FlatList
        data={posts}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        renderItem={({ item }) => (
          <PostCard post={item} currentUid={user.uid} onPress={() => router.push(`/post/${item.id}`)} />
        )}
        ListEmptyComponent={
          error ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Could not load posts"
              message={error}
              action={<Button title="Try again" icon="refresh" onPress={load} />}
            />
          ) : (
            <EmptyState
              icon="heart-outline"
              title="No food shared yet"
              message="Have extra food you can't finish? Share it with your neighbors instead of throwing it away."
              action={<Button title="Share food" icon="gift" onPress={() => router.push('/post-form')} />}
            />
          )
        }
      />
      <FAB icon="gift" label="Share food" onPress={() => router.push('/post-form')} />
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
  banner: {
    backgroundColor: colors.infoLight,
    color: colors.info,
    fontSize: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
});
