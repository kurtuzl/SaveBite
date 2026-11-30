// "Cook what's expiring": suggests recipes from TheMealDB web service based on pantry items.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useAuth } from '../../../context/AuthContext';
import { getActiveIngredientNames } from '../../../lib/pantry';
import { findMealsByIngredient, searchMealsByName } from '../../../lib/recipes';
import { Button, ChipRow, EmptyState, SearchBar } from '../../../components/ui';
import { colors, radius, spacing } from '../../../theme';

export default function RecipesScreen() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [ingredients, setIngredients] = useState([]);
  const [query, setQuery] = useState(''); // text in the search box
  const [searchTerm, setSearchTerm] = useState(''); // submitted search
  const [result, setResult] = useState({ key: null, meals: [], error: '' });

  useFocusEffect(
    useCallback(() => {
      getActiveIngredientNames(db, user.id).then((names) => setIngredients([...new Set(names)].slice(0, 15)));
    }, [db, user.id])
  );

  // The selected ingredient lives in the URL (?ingredient=...) so other screens can link here.
  const selected = params.ingredient || ingredients[0] || '';
  const key = searchTerm ? `search:${searchTerm}` : selected ? `ingredient:${selected}` : '';

  // Fetch recipes from the web service whenever the ingredient or search changes.
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    const request = searchTerm ? searchMealsByName(searchTerm) : findMealsByIngredient(selected);
    request
      .then((meals) => alive && setResult({ key, meals, error: '' }))
      .catch(() =>
        alive && setResult({ key, meals: [], error: 'Could not reach the recipe service. Check your internet connection.' })
      );
    return () => {
      alive = false;
    };
  }, [key, searchTerm, selected]);

  const loading = Boolean(key) && result.key !== key;
  const meals = result.key === key ? result.meals : [];
  const error = result.key === key ? result.error : '';

  const onSearch = () => setSearchTerm(query.trim());
  const pickIngredient = (v) => {
    setQuery('');
    setSearchTerm('');
    router.setParams({ ingredient: v });
  };

  const options = ingredients.includes(selected) || !selected ? ingredients : [selected, ...ingredients];

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.header}>
        <SearchBar
          value={query}
          onChangeText={(t) => {
            setQuery(t);
            if (!t) setSearchTerm('');
          }}
          placeholder="Search any recipe (e.g. adobo, soup)…"
        />
        {query ? <Button title="Search" icon="search" small onPress={onSearch} style={{ marginTop: spacing.sm }} /> : null}
        {options.length > 0 ? (
          <>
            <Text style={styles.hint}>Recipes using your pantry (soonest-expiring first):</Text>
            <ChipRow options={options} value={searchTerm ? '' : selected} onChange={pickIngredient} />
          </>
        ) : null}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xxl }} />
      ) : (
        <FlatList
          data={meals}
          keyExtractor={(m) => m.idMeal}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.md }}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => router.push(`/recipe/${item.idMeal}`)}>
              <Image source={{ uri: item.strMealThumb }} style={styles.image} resizeMode="cover" />
              <Text style={styles.name} numberOfLines={2}>
                {item.strMeal}
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={error ? 'cloud-offline-outline' : 'restaurant-outline'}
              title={
                error
                  ? 'Recipes unavailable'
                  : options.length === 0 && !searchTerm
                  ? 'Add food to your pantry'
                  : 'No recipes found'
              }
              message={
                error ||
                (options.length === 0 && !searchTerm
                  ? 'We will suggest recipes that use the food you already have.'
                  : 'Try another ingredient or search by dish name.')
              }
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  hint: { fontSize: 13, color: colors.textMuted, marginTop: spacing.md, marginBottom: spacing.sm },
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: '50%',
  },
  image: { width: '100%', height: 150, backgroundColor: colors.border },
  name: { padding: spacing.sm, fontWeight: '700', color: colors.text, fontSize: 14 },
});
