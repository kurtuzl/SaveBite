// Pick a food photo from the camera or gallery.
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Label, notify } from './ui';
import { colors, radius, spacing } from '../theme';

const OPTIONS = { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.5 };

export default function PhotoField({ value, onChange, label = 'Photo (optional)' }) {
  const pickFromLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync(OPTIONS);
    if (!result.canceled && result.assets?.[0]) onChange(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      notify('Camera permission needed', 'Please allow camera access to take a photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync(OPTIONS);
    if (!result.canceled && result.assets?.[0]) onChange(result.assets[0].uri);
  };

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Label>{label}</Label>
      {value ? (
        <View>
          <Image source={{ uri: value }} style={styles.preview} />
          <Pressable style={styles.remove} onPress={() => onChange(null)} hitSlop={8}>
            <Ionicons name="close" size={18} color={colors.white} />
          </Pressable>
        </View>
      ) : null}
      <View style={styles.row}>
        {Platform.OS !== 'web' ? (
          <Pressable style={styles.btn} onPress={takePhoto}>
            <Ionicons name="camera" size={20} color={colors.primary} />
            <Text style={styles.btnText}>Camera</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.btn} onPress={pickFromLibrary}>
          <Ionicons name="images" size={20} color={colors.primary} />
          <Text style={styles.btnText}>{value ? 'Change photo' : 'Gallery'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', height: 180, borderRadius: radius.md, marginBottom: spacing.sm, backgroundColor: colors.border },
  remove: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', gap: spacing.sm },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    backgroundColor: colors.primaryLight,
  },
  btnText: { color: colors.primaryDark, fontWeight: '600' },
});
