import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { Button, Input } from '../../components/ui';
import { colors, spacing } from '../../theme';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', location: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const onSubmit = async () => {
    setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      await register(form);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.subtitle}>Join your neighbors in fighting food waste.</Text>

          <Input label="Full name *" value={form.name} onChangeText={set('name')} placeholder="Juan Dela Cruz" />
          <Input
            label="Email *"
            value={form.email}
            onChangeText={set('email')}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Input
            label="Area / Barangay / City"
            value={form.location}
            onChangeText={set('location')}
            placeholder="Used as your default pickup location"
          />
          <Input
            label="Contact number"
            value={form.phone}
            onChangeText={set('phone')}
            placeholder="So people can coordinate pickups"
            keyboardType="phone-pad"
          />
          <Input label="Password *" value={form.password} onChangeText={set('password')} placeholder="At least 6 characters" secureTextEntry />
          <Input label="Confirm password *" value={form.confirm} onChangeText={set('confirm')} placeholder="Repeat password" secureTextEntry />

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Button title="Sign Up" icon="person-add-outline" onPress={onSubmit} loading={busy} />

          <View style={styles.footer}>
            <Text style={{ color: colors.textMuted }}>Already have an account? </Text>
            <Link href="/login" style={styles.link}>
              Log in
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: spacing.xl, maxWidth: 480, width: '100%', alignSelf: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: colors.primaryDark, marginTop: spacing.lg },
  subtitle: { fontSize: 15, color: colors.textMuted, marginBottom: spacing.xl, marginTop: 4 },
  error: { color: colors.danger, marginBottom: spacing.sm, textAlign: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  link: { color: colors.primary, fontWeight: '700' },
});
