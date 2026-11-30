// Expiry date input: quick-pick chips + native date picker (text input on web).
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { addDays, formatDate, parseISODate, toISODate } from '../lib/dates';
import { Chip, Label } from './ui';
import { colors, radius, spacing } from '../theme';

const QUICK = [
  { label: 'Today', days: 0 },
  { label: '+3 days', days: 3 },
  { label: '+1 week', days: 7 },
  { label: '+2 weeks', days: 14 },
  { label: '+1 month', days: 30 },
];

export default function DateField({ label = 'Expiry date', value, onChange, error }) {
  const current = parseISODate(value) || new Date();
  const setDate = (date) => date && onChange(toISODate(date));

  const openAndroid = () =>
    DateTimePickerAndroid.open({
      value: current,
      mode: 'date',
      onValueChange: (_event, date) => setDate(date),
    });

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Label>{label}</Label>

      {Platform.OS === 'web' ? (
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textMuted}
          style={[styles.box, error && { borderColor: colors.danger }]}
        />
      ) : Platform.OS === 'ios' ? (
        <View style={[styles.box, styles.row, error && { borderColor: colors.danger }]}>
          <Ionicons name="calendar" size={20} color={colors.primary} />
          <DateTimePicker
            value={current}
            mode="date"
            display="compact"
            onValueChange={(_e, date) => setDate(date)}
            style={{ marginLeft: 'auto' }}
          />
        </View>
      ) : (
        <Pressable onPress={openAndroid} style={[styles.box, styles.row, error && { borderColor: colors.danger }]}>
          <Ionicons name="calendar" size={20} color={colors.primary} />
          <Text style={styles.value}>{value ? formatDate(value) : 'Pick a date'}</Text>
          <Ionicons name="chevron-down" size={18} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
        </Pressable>
      )}

      <View style={styles.quick}>
        {QUICK.map((q) => (
          <Chip
            key={q.label}
            label={q.label}
            selected={value === toISODate(addDays(new Date(), q.days))}
            onPress={() => setDate(addDays(new Date(), q.days))}
          />
        ))}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 50 },
  value: { fontSize: 16, color: colors.text },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  error: { color: colors.danger, fontSize: 13, marginTop: 4 },
});
