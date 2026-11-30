// Post details: reserve / cancel (UPDATE), confirm pickup, edit, or DELETE.
import { useCallback, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { POST_STATUS, cancelReservation, completePost, deletePost, getPost, reservePost } from '../../../lib/share';
import { setItemStatus } from '../../../lib/pantry';
import { expiryStatus, formatDate, timeAgo } from '../../../lib/dates';
import { Badge, Button, Card, EmptyState, Loading, confirm, notify } from '../../../components/ui';
import { categoryIcon, colors, radius, spacing } from '../../../theme';

function Row({ icon, children }) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <Text style={styles.rowText}>{children}</Text>
    </View>
  );
}

export default function PostDetailScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const { id } = useLocalSearchParams();
  const [post, setPost] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      setPost(await getPost(db, id));
    } catch (e) {
      setError(e.message);
      setPost(null);
    }
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (e) {
      notify('Something went wrong', e.message);
    } finally {
      setBusy(false);
    }
  };

  if (post === undefined) return <Loading />;
  if (!post)
    return (
      <EmptyState
        icon="alert-circle-outline"
        title={error ? 'Could not load post' : 'Post not found'}
        message={error || 'It may have been removed by the owner.'}
      />
    );

  const isOwner = post.owner_uid === user.uid;
  const isClaimer = post.claimed_by_uid === user.uid;
  const st = POST_STATUS[post.status] || POST_STATUS.available;
  const exp = post.expiry_date ? expiryStatus(post.expiry_date) : null;

  const onReserve = () =>
    run(async () => {
      await reservePost(db, post.id, user);
      notify('Reserved! 🎉', 'Contact the owner to arrange the pickup.');
    });

  const onCancel = async () => {
    const ok = await confirm(
      isOwner ? 'Release reservation?' : 'Cancel reservation?',
      'The food will become available to others again.',
      'Yes'
    );
    if (ok) run(() => cancelReservation(db, post.id));
  };

  const onComplete = async () => {
    const ok = await confirm('Confirm pickup', 'Mark this food as picked up?', 'Confirm');
    if (ok) run(() => completePost(db, post.id, user));
  };

  const onDelete = async () => {
    const ok = await confirm('Delete post?', 'This post will be removed from the community feed.', 'Delete', true);
    if (!ok) return;
    setBusy(true);
    try {
      await deletePost(db, post.id, user);
      // If the food came from the pantry and was never given away, put it back in the pantry.
      if (post.pantry_item_id && post.status !== 'completed') {
        await setItemStatus(db, post.pantry_item_id, user.id, 'active');
      }
      goBack();
    } catch (e) {
      notify('Could not delete', e.message);
      setBusy(false);
    }
  };

  const callContact = () => {
    const digits = (post.contact || '').replace(/[^\d+]/g, '');
    if (digits.length >= 7) Linking.openURL(`tel:${digits}`);
    else notify('Contact', post.contact);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {post.image_uri ? (
        <Image source={{ uri: post.image_uri }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Ionicons name={categoryIcon(post.category)} size={64} color={colors.primary} />
        </View>
      )}

      <Text style={styles.title}>{post.title}</Text>
      <View style={styles.badges}>
        <Badge label={st.label} color={st.color} bg={st.bg} />
        <Badge label={post.category} color={colors.textMuted} bg={colors.border} />
        {exp ? <Badge label={exp.label} color={exp.color} bg={exp.bg} icon="time-outline" /> : null}
      </View>

      <Card style={{ marginTop: spacing.lg }}>
        <Row icon="person-circle-outline">
          Shared by {isOwner ? 'you' : post.owner_name} · {timeAgo(post.created_at)}
        </Row>
        <Row icon="location-outline">{post.pickup_location}</Row>
        {post.quantity ? <Row icon="cube-outline">{post.quantity}</Row> : null}
        {post.expiry_date ? <Row icon="calendar-outline">Best before {formatDate(post.expiry_date)}</Row> : null}
        {post.contact && (isOwner || isClaimer) ? <Row icon="call-outline">{post.contact}</Row> : null}
        {post.claimed_by_name ? (
          <Row icon="hand-left-outline">
            {post.status === 'completed' ? 'Picked up by ' : 'Reserved by '}
            {isClaimer ? 'you' : post.claimed_by_name}
          </Row>
        ) : null}
      </Card>

      {post.description ? (
        <Card style={{ marginTop: spacing.md }}>
          <Text style={styles.desc}>{post.description}</Text>
        </Card>
      ) : null}

      <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
        {/* Visitor actions */}
        {!isOwner && post.status === 'available' ? (
          <Button title="Reserve this food" icon="hand-left" onPress={onReserve} loading={busy} />
        ) : null}
        {isClaimer && post.status === 'reserved' ? (
          <>
            {post.contact ? <Button title="Contact owner" icon="call" variant="accent" onPress={callContact} /> : null}
            <Button title="Cancel my reservation" icon="close-circle" variant="dangerOutline" onPress={onCancel} loading={busy} />
          </>
        ) : null}
        {!isOwner && !isClaimer && post.status === 'reserved' ? (
          <Text style={styles.note}>Someone already reserved this food. Check back later!</Text>
        ) : null}

        {/* Owner actions */}
        {isOwner && post.status === 'reserved' ? (
          <>
            <Button title="Confirm picked up" icon="checkmark-done" onPress={onComplete} loading={busy} />
            <Button title="Release reservation" icon="arrow-undo" variant="outline" onPress={onCancel} loading={busy} />
          </>
        ) : null}
        {isOwner && post.status !== 'completed' ? (
          <Button title="Edit post" icon="create-outline" variant="outline"
            onPress={() => router.push({ pathname: '/post-form', params: { id: post.id } })} />
        ) : null}
        {isOwner ? <Button title="Delete post" icon="trash" variant="danger" onPress={onDelete} loading={busy} /> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, maxWidth: 640, width: '100%', alignSelf: 'center' },
  image: { width: '100%', height: 220, borderRadius: radius.lg, backgroundColor: colors.border },
  placeholder: { backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginTop: spacing.lg },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: 6 },
  rowText: { flex: 1, color: colors.text, fontSize: 15 },
  desc: { color: colors.text, fontSize: 15, lineHeight: 22 },
  note: { textAlign: 'center', color: colors.textMuted, marginVertical: spacing.md },
});
