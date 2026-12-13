import { useColorScheme } from 'react-native';

import { colors, type Palette } from './tokens';

/** The palette for the current appearance. System is the default theme option (DESIGN §2). */
export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? colors.dark : colors.light;
}
