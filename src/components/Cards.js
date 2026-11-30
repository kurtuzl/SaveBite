// List cards for pantry items and shared posts.
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Card } from './ui';
import { expiryStatus, formatDate, timeAgo } from '../lib/dates';
import { POST_STATUS } from '../lib/share';
import { categoryIcon, colors, radius, spacing } from '../theme';

function Thumb({ uri, category }) {
  if (uri) return <Image source={{ uri }} style={styles.thumb} />;
  return (
    <View style={[styles.thumb, styles.thumbPlaceholder]}>
      <Ionicons name={categoryIcon(category)} size={28} color={colors.primary} />
    </View>
  );
}

const ITEM_STATUS = {
  used: { label: 'Used', color: colors.primary, bg: colors.primaryLight, icon: 'checkmark-circle' },
  shared: { label: 'Shared', color: colors.info, bg: colors.infoLight, icon: 'heart' },
  wasted: { label: 'Wasted', color: colors.danger, bg: colors.dangerLight, icon: 'trash' },
};

export function PantryItemCard({ item, onPress }) {
  const exp = expiryStatus(item.expiry_date);
  const done = ITEM_STATUS[item.status];
  return (
    <Card onPress={onPress} style={styles.row}>
      <Thumb uri={item.image_uri} category={item.category} />
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {item.quantity} {item.unit} · {item.category}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
          {done ? <Badge {...done} /> : <Badge label={exp.label} color={exp.color} bg={exp.bg} icon="time-outline" />}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Card>
  );
}

export function PostCard({ post, onPress, currentUid }) {
  const st = POST_STATUS[post.status] || POST_STATUS.available;
  const mine = post.owner_uid === currentUid;
  return (
    <Card onPress={onPress} style={styles.row}>
      <Thumb uri={post.image_uri} category={post.category} />
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {post.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          <Ionicons name="location-outline" size={12} /> {post.pickup_location}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {mine ? 'You' : post.owner_name} · {timeAgo(post.created_at)}
          {post.expiry_date ? ` · best before ${formatDate(post.expiry_date)}` : ''}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
          <Badge label={st.label} color={st.color} bg={st.bg} />
          {mine ? <Badge label="Your post" color={colors.info} bg={colors.infoLight} /> : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.md, marginBottom: spacing.md },
  thumb: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.border },
  thumbPlaceholder: { backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
});
