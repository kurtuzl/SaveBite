// Screens that require login. Logged-out users are redirected to /login.
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme';

export default function AppLayout() {
  const { user } = useAuth();
  if (!user) return <Redirect href="/login" />;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="item/[id]" options={{ title: 'Item Details' }} />
      <Stack.Screen name="item-form" options={{ title: 'Pantry Item', presentation: 'modal' }} />
      <Stack.Screen name="post/[id]" options={{ title: 'Food Post' }} />
      <Stack.Screen name="post-form" options={{ title: 'Share Food', presentation: 'modal' }} />
      <Stack.Screen name="my-posts" options={{ title: 'My Sharing' }} />
      <Stack.Screen name="recipe/[id]" options={{ title: 'Recipe' }} />
      <Stack.Screen name="edit-profile" options={{ title: 'Edit Profile', presentation: 'modal' }} />
    </Stack>
  );
}
