import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme';

function icon(name) {
  return function TabIcon({ color, size, focused }) {
    return <Ionicons name={focused ? name : `${name}-outline`} size={size} color={color} />;
  };
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', headerTitle: 'SaveBite', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="pantry" options={{ title: 'My Pantry', tabBarLabel: 'Pantry', tabBarIcon: icon('basket') }} />
      <Tabs.Screen name="share" options={{ title: 'Community Sharing', tabBarLabel: 'Share', tabBarIcon: icon('heart') }} />
      <Tabs.Screen name="recipes" options={{ title: 'Cook What Expires', tabBarLabel: 'Recipes', tabBarIcon: icon('restaurant') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
