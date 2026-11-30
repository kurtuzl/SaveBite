import { router } from 'expo-router';

/** Go back if possible, otherwise go to the given fallback screen (e.g. after opening a deep link). */
export function goBack(fallback = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
