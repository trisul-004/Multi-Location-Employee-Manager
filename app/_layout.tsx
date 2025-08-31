import { Stack } from 'expo-router';
import 'react-native-reanimated';
import { LocationProvider } from './LocationContext';
import { AuthProvider } from '/Users/trisul/Desktop/apps/Emp22/app/AuthContext.js';

export default function RootLayout() {
  return (
    <AuthProvider>
      <LocationProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            gestureEnabled: false
          }}
        />
      </LocationProvider>
    </AuthProvider>
  );
}





