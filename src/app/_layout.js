// Root of the app: opens the SQLite database and provides login state.
// Logged-in screens live in (app)/, login/register screens live in (auth)/.
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { DATABASE_NAME, migrateDbIfNeeded } from '../lib/db';
import { Loading } from '../components/ui';

function Gate() {
  const { loading } = useAuth();
  if (loading) return <Loading />;
  return <Slot />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded}>
        <AuthProvider>
          <StatusBar style="light" />
          <Gate />
        </AuthProvider>
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}
