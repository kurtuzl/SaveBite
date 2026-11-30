// Profile: account info, sharing stats, settings, logout and account deletion.
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { countSharedStats } from '../../../lib/share';
import { getStats } from '../../../lib/pantry';
import { Button, Card, confirm, notify } from '../../../components/ui';
import { CURRENCY, isCloudEnabled } from '../../../config';
import { colors, radius, spacing } from '../../../theme';

function MenuItem({ icon, label, onPress, color = colors.text }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuItem, pressed && { backgroundColor: colors.background }]}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[styles.menuLabel, { color }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const db = useSQLiteContext();
  const { user, logout, deleteAccount } = useAuth();
  const [share, setShare] = useState({ posted: 0, given: 0, received: 0 });
  const [stats, setStats] = useState({});

  useFocusEffect(
    useCallback(() => {
      getStats(db, user.id).then(setStats);
      countSharedStats(db, user.uid).then(setShare).catch(() => {});
    }, [db, user.id, user.uid])
  );

  const onLogout = async () => {
    if (await confirm('Log out?', 'You can log back in anytime.', 'Log out')) logout();
  };

  const onDelete = async () => {
    const ok = await confirm(
      'Delete account?',
      'This permanently deletes your account and all pantry data on this phone. This cannot be undone.',
      'Delete',
      true
    );
    if (!ok) return;
    try {
      await deleteAccount();
    } catch (e) {
      notify('Could not delete account', e.message);
    }
  };

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.top}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>
        {user.location ? (
          <Text style={styles.email}>
            <Ionicons name="location-outline" size={13} /> {user.location}
          </Text>
        ) : null}
      </View>

      <Card style={styles.statsCard}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{share.posted}</Text>
          <Text style={styles.statLabel}>Posts</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{share.given}</Text>
          <Text style={styles.statLabel}>Given away</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{share.received}</Text>
          <Text style={styles.statLabel}>Received</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>
            {CURRENCY}
            {Math.round(stats.money_saved || 0)}
          </Text>
          <Text style={styles.statLabel}>Saved</Text>
        </View>
      </Card>

      <Card style={{ padding: 0, marginTop: spacing.lg, overflow: 'hidden' }}>
        <MenuItem icon="create-outline" label="Edit profile" onPress={() => router.push('/edit-profile')} />
        <MenuItem icon="gift-outline" label="My posts & reservations" onPress={() => router.push('/my-posts')} />
        <MenuItem icon="time-outline" label="Pantry history" onPress={() => router.push({ pathname: '/pantry', params: { filter: 'history' } })} />
        <MenuItem
          icon={isCloudEnabled() ? 'cloud-done-outline' : 'phone-portrait-outline'}
          label={isCloudEnabled() ? 'Sharing: Cloud mode (Supabase)' : 'Sharing: Local mode'}
          onPress={() =>
            notify(
              'Sharing mode',
              isCloudEnabled()
                ? 'Community posts are stored online in Supabase, so all phones see the same feed.'
                : 'Community posts are stored on this phone only. Add your Supabase URL and key in src/config.js to enable cloud sharing.'
            )
          }
        />
      </Card>

      <Button title="Log out" icon="log-out-outline" variant="outline" style={{ marginTop: spacing.xl }} onPress={onLogout} />
      <Button title="Delete account" icon="trash-outline" variant="dangerOutline" style={{ marginTop: spacing.sm }} onPress={onDelete} />
      <Text style={styles.version}>SaveBite v1.0 · Waste less, share more 🌱</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, maxWidth: 640, width: '100%', alignSelf: 'center' },
  top: { alignItems: 'center', marginVertical: spacing.lg },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: 30, fontWeight: '800' },
  name: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: spacing.md },
  email: { color: colors.textMuted, marginTop: 2 },
  statsCard: { flexDirection: 'row', paddingHorizontal: spacing.sm },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    borderRadius: radius.sm,
  },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '500' },
  version: { textAlign: 'center', color: colors.textMuted, fontSize: 12, marginTop: spacing.xl },
});
