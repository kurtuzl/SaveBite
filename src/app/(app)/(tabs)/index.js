// Home dashboard: alerts, expiring items, and the user's food-saving impact.
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { getExpiringItems, getStats } from '../../../lib/pantry';
import { setupNotifications } from '../../../lib/notifications';
import { PantryItemCard } from '../../../components/Cards';
import { Card, EmptyState, SectionTitle } from '../../../components/ui';
import { CURRENCY, isCloudEnabled } from '../../../config';
import { colors, radius, spacing } from '../../../theme';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function StatTile({ icon, value, label, color, bg, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.tile, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[styles.tileValue, { color }]}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </Pressable>
  );
}

function QuickAction({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.8 }]}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={24} color={colors.primary} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [s, e] = await Promise.all([getStats(db, user.id), getExpiringItems(db, user.id, 5)]);
    setStats(s);
    setExpiring(e);
  }, [db, user.id]);

  useFocusEffect(
    useCallback(() => {
      load();
      setupNotifications();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const s = stats || {};
  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <Text style={styles.hello}>
        {greeting()}, {user.name.split(' ')[0]} 👋
      </Text>
      <View style={styles.modeRow}>
        <Ionicons name={isCloudEnabled() ? 'cloud-done' : 'phone-portrait'} size={14} color={colors.textMuted} />
        <Text style={styles.mode}>{isCloudEnabled() ? 'Connected to community cloud' : 'Local mode (offline demo)'}</Text>
      </View>

      <View style={styles.tiles}>
        <StatTile icon="basket" value={s.active ?? 0} label="In pantry" color={colors.primary} bg={colors.primaryLight}
          onPress={() => router.push({ pathname: '/pantry', params: { filter: 'active' } })} />
        <StatTile icon="alarm" value={s.expiring ?? 0} label="Expiring soon" color={colors.warning} bg={colors.warningLight}
          onPress={() => router.push({ pathname: '/pantry', params: { filter: 'expiring' } })} />
        <StatTile icon="warning" value={s.expired ?? 0} label="Expired" color={colors.danger} bg={colors.dangerLight}
          onPress={() => router.push({ pathname: '/pantry', params: { filter: 'expired' } })} />
      </View>

      <Card style={styles.impact}>
        <Text style={styles.impactTitle}>🌱 Your Impact</Text>
        <View style={styles.impactRow}>
          <View style={styles.impactCol}>
            <Text style={styles.impactValue}>{(s.used ?? 0) + (s.shared ?? 0)}</Text>
            <Text style={styles.impactLabel}>items saved</Text>
          </View>
          <View style={styles.impactCol}>
            <Text style={styles.impactValue}>{s.shared ?? 0}</Text>
            <Text style={styles.impactLabel}>shared</Text>
          </View>
          <View style={styles.impactCol}>
            <Text style={styles.impactValue}>
              {CURRENCY}
              {Math.round(s.money_saved ?? 0)}
            </Text>
            <Text style={styles.impactLabel}>money saved</Text>
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${s.saveRate ?? 0}%` }]} />
        </View>
        <Text style={styles.impactFoot}>
          {s.used + s.shared + s.wasted > 0
            ? `You saved ${s.saveRate}% of the food you finished tracking. ${s.wasted} item(s) wasted.`
            : 'Mark items as used or shared to start tracking your impact.'}
        </Text>
      </Card>

      <View style={styles.actions}>
        <QuickAction icon="add-circle" label="Add food" onPress={() => router.push('/item-form')} />
        <QuickAction icon="gift" label="Share food" onPress={() => router.push('/post-form')} />
        <QuickAction icon="restaurant" label="Recipes" onPress={() => router.push('/recipes')} />
        <QuickAction icon="people" label="My sharing" onPress={() => router.push('/my-posts')} />
      </View>

      <SectionTitle title="⏰ Use these first" actionLabel="See pantry" onAction={() => router.push('/pantry')} />
      {expiring.length === 0 ? (
        <Card>
          <EmptyState
            icon="checkmark-done-circle-outline"
            title="Nothing expiring soon"
            message="Great job! Items expiring within 3 days will appear here."
          />
        </Card>
      ) : (
        expiring.map((item) => (
          <PantryItemCard key={item.id} item={item} onPress={() => router.push(`/item/${item.id}`)} />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hello: { fontSize: 24, fontWeight: '800', color: colors.text },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, marginBottom: spacing.lg },
  mode: { fontSize: 13, color: colors.textMuted },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: { flex: 1, borderRadius: radius.lg, padding: spacing.md, alignItems: 'flex-start' },
  tileValue: { fontSize: 26, fontWeight: '800', marginTop: 6 },
  tileLabel: { fontSize: 12, color: colors.text, fontWeight: '600' },
  impact: { marginTop: spacing.lg, backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  impactTitle: { color: colors.white, fontSize: 17, fontWeight: '700' },
  impactRow: { flexDirection: 'row', marginTop: spacing.md },
  impactCol: { flex: 1 },
  impactValue: { color: colors.white, fontSize: 24, fontWeight: '800' },
  impactLabel: { color: '#C8E6C9', fontSize: 12 },
  progressTrack: { height: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4, marginTop: spacing.lg, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: '#81C784', borderRadius: 4 },
  impactFoot: { color: '#C8E6C9', fontSize: 12, marginTop: spacing.sm },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg },
  action: { alignItems: 'center', flex: 1 },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 12, fontWeight: '600', color: colors.text, marginTop: 6 },
});
