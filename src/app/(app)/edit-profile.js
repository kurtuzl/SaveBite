// UPDATE the user's profile and password.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { goBack } from '../../lib/nav';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, notify } from '../../components/ui';
import { colors, spacing } from '../../theme';

export default function EditProfileScreen() {
  const { user, updateProfile, changePassword } = useAuth();
  const [form, setForm] = useState({ name: user.name, location: user.location || '', phone: user.phone || '' });
  const [pw, setPw] = useState({ current: '', next: '' });
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const onSave = async () => {
    setSaving(true);
    try {
      await updateProfile(form);
      goBack();
    } catch (e) {
      notify('Could not save', e.message);
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async () => {
    setSavingPw(true);
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: '', next: '' });
      notify('Password changed', 'Use your new password next time you log in.');
    } catch (e) {
      notify('Could not change password', e.message);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Input label="Full name" value={form.name} onChangeText={set('name')} />
        <Input label="Area / Barangay / City" value={form.location} onChangeText={set('location')} />
        <Input label="Contact number" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <Button title="Save Profile" icon="checkmark" onPress={onSave} loading={saving} />

        <Text style={styles.section}>Change password</Text>
        <Input label="Current password" value={pw.current} onChangeText={(v) => setPw((p) => ({ ...p, current: v }))} secureTextEntry />
        <Input label="New password" value={pw.next} onChangeText={(v) => setPw((p) => ({ ...p, next: v }))} secureTextEntry />
        <Button title="Change Password" icon="key-outline" variant="outline" onPress={onChangePassword} loading={savingPw}
          disabled={!pw.current || !pw.next} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, maxWidth: 640, width: '100%', alignSelf: 'center' },
  section: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: spacing.xxl, marginBottom: spacing.md },
});
