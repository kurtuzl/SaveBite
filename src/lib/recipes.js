// "Cook what's expiring" — uses TheMealDB public web service (free, no API key).
import { MEALDB_BASE_URL } from '../config';

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Recipe service error (${res.status})`);
  return res.json();
}

/** Turns "2 Fresh Chicken Breasts" into "chicken breast"-like search terms. */
export function ingredientKeyword(name) {
  const cleaned = String(name || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\b(fresh|frozen|organic|sliced|chopped|whole|large|small|pack|of|the|leftover|cooked)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(' ').filter(Boolean).map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));
  return words.join(' ');
}

/** Search meals that use an ingredient. Falls back to the last word (e.g. "chicken breast" → "breast"/"chicken"). */
export async function findMealsByIngredient(ingredient) {
  const keyword = ingredientKeyword(ingredient);
  if (!keyword) return [];
  const attempts = [keyword.replace(/\s+/g, '_'), ...keyword.split(' ').reverse()];
  for (const term of [...new Set(attempts)]) {
    const data = await getJSON(`${MEALDB_BASE_URL}/filter.php?i=${encodeURIComponent(term)}`);
    if (data?.meals?.length) return data.meals;
  }
  return [];
}

export async function searchMealsByName(query) {
  const data = await getJSON(`${MEALDB_BASE_URL}/search.php?s=${encodeURIComponent(query.trim())}`);
  return data?.meals || [];
}

export async function getMealDetails(id) {
  const data = await getJSON(`${MEALDB_BASE_URL}/lookup.php?i=${encodeURIComponent(id)}`);
  const meal = data?.meals?.[0];
  if (!meal) return null;
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal[`strIngredient${i}`]?.trim();
    if (name) ingredients.push({ name, measure: meal[`strMeasure${i}`]?.trim() || '' });
  }
  return {
    id: meal.idMeal,
    name: meal.strMeal,
    category: meal.strCategory,
    area: meal.strArea,
    image: meal.strMealThumb,
    instructions: meal.strInstructions,
    youtube: meal.strYoutube,
    source: meal.strSource,
    ingredients,
  };
}
