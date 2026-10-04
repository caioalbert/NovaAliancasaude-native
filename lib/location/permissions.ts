import { Platform } from 'react-native';
import * as Location from 'expo-location';

export async function requestLocationPermissionAfterLogin(): Promise<void> {
  // Browser location remains an explicit action on the pharmacy screen.
  if (Platform.OS === 'web') return;
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    // Respect a previous choice; the pharmacy screen can explain how to change it.
    if (permission.status === 'undetermined' && permission.canAskAgain) {
      await Location.requestForegroundPermissionsAsync();
    }
  } catch {
    // The authenticated session remains usable if the permission service fails.
  }
}
