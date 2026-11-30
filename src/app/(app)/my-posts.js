// My sharing: posts I created and food I reserved.
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../../context/AuthContext';
import { listMyClaims, listMyPosts } from '../../lib/share';
import { PostCard } from '../../components/Cards';
import { Button, ChipRow, EmptyState } from '../../components/ui';
import { colors, spacing } from '../../theme';

const TABS = [
  { key: 'mine', label: 'My posts', icon: 'gift-outline' },
  { key: 'claims', label: 'My reservations', icon: 'hand-left-outline' },
];

export default function MyPostsScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const [tab, setTab] = useState('mine');
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setPosts(tab === 'mine' ? await listMyPosts(db, user.uid) : await listMyClaims(db, user.uid));
    } catch (e) {
      setError(e.message);
    }
  }, [db, tab, user.uid]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <ChipRow options={TABS} value={tab} onChange={setTab} />
      </View>
      <FlatList
        data={posts}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ padding: spacing.lg }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        renderItem={({ item }) => <PostCard post={item} currentUid={user.uid} onPress={() => router.push(`/post/${item.id}`)} />}
        ListEmptyComponent={
          <EmptyState
            icon={tab === 'mine' ? 'gift-outline' : 'hand-left-outline'}
            title={error ? 'Could not load' : tab === 'mine' ? "You haven't shared food yet" : 'No reservations yet'}
            message={error || (tab === 'mine' ? 'Share extra food with your community.' : 'Reserve free food from the Share tab.')}
            action={
              tab === 'mine' ? (
                <Button title="Share food" icon="gift" onPress={() => router.push('/post-form')} />
              ) : (
                <Button title="Browse food" icon="search" onPress={() => router.push('/share')} />
              )
            }
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
});
