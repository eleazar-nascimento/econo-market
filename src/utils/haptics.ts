import { Platform, Vibration } from 'react-native';

export function triggerSelectionHaptic() {
  if (Platform.OS !== 'web') {
    try {
      Vibration.vibrate(15);
    } catch {
      // Ignora em caso de não suporte
    }
  }
}

export function triggerSuccessHaptic() {
  if (Platform.OS !== 'web') {
    try {
      Vibration.vibrate([0, 20, 50, 30]);
    } catch {
      // Ignora
    }
  }
}

