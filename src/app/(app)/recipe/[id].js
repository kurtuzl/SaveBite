// Recipe details from TheMealDB, highlighting ingredients you already have.
import { useEffect, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { getMealDetails, ingredientKeyword } from '../../../lib/recipes';
import { getActiveIngredientNames } from '../../../lib/pantry';
import { Badge, Button, Card, EmptyState, Loading } from '../../../components/ui';
import { colors, radius, spacing } from '../../../theme';

export default function RecipeDetailScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const { id } = useLocalSearchParams();
  const [meal, setMeal] = useState(undefined);
  const [have, setHave] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [m, names] = await Promise.all([getMealDetails(id), getActiveIngredientNames(db, user.id)]);
        setMeal(m);
        setHave(names.map(ingredientKeyword).filter(Boolean));
      } catch {
        setMeal(null);
      }
    })();
  }, [db, id, user.id]);

  if (meal === undefined) return <Loading />;
  if (!meal) return <EmptyState icon="cloud-offline-outline" title="Could not load recipe" message="Check your internet connection." />;

  const inPantry = (name) => {
    const k = ingredientKeyword(name);
    return have.some((h) => k.includes(h) || h.includes(k));
  };
  const matched = meal.ingredients.filter((i) => inPantry(i.name)).length;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: meal.name }} />
      <Image source={{ uri: meal.image }} style={styles.image} />
      <Text style={styles.title}>{meal.name}</Text>
      <View style={styles.badges}>
        {meal.category ? <Badge label={meal.category} color={colors.primary} bg={colors.primaryLight} /> : null}
        {meal.area ? <Badge label={meal.area} color={colors.info} bg={colors.infoLight} /> : null}
        <Badge label={`You have ${matched}/${meal.ingredients.length}`} color={colors.accent} bg={colors.accentLight} icon="basket" />
      </View>

      <Text style={styles.section}>Ingredients</Text>
      <Card>
        {meal.ingredients.map((ing, i) => {
          const ok = inPantry(ing.name);
          return (
            <View key={`${ing.name}-${i}`} style={styles.ingRow}>
              <Ionicons
                name={ok ? 'checkmark-circle' : 'ellipse-outline'}
                size={18}
                color={ok ? colors.primary : colors.textMuted}
              />
              <Text style={[styles.ingName, ok && { color: colors.primary, fontWeight: '700' }]}>{ing.name}</Text>
              <Text style={styles.ingMeasure}>{ing.measure}</Text>
            </View>
          );
        })}
      </Card>

      <Text style={styles.section}>Instructions</Text>
      <Card>
        <Text style={styles.instructions}>{meal.instructions}</Text>
      </Card>

      {meal.youtube ? (
        <Button title="Watch video" icon="logo-youtube" variant="danger" style={{ marginTop: spacing.lg }}
          onPress={() => Linking.openURL(meal.youtube)} />
      ) : null}
      <Text style={styles.credit}>Recipe data from TheMealDB.com</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xxl, maxWidth: 640, width: '100%', alignSelf: 'center' },
  image: { width: '100%', aspectRatio: 16 / 10, borderRadius: radius.lg, backgroundColor: colors.border },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginTop: spacing.lg },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  section: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: spacing.xl, marginBottom: spacing.md },
  ingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
  ingName: { flex: 1, color: colors.text, fontSize: 15 },
  ingMeasure: { color: colors.textMuted, fontSize: 14 },
  instructions: { color: colors.text, fontSize: 15, lineHeight: 24 },
  credit: { textAlign: 'center', color: colors.textMuted, fontSize: 12, marginTop: spacing.lg },
});
