import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { layout, maxFontSizeMultiplier, spacing, typeScale, usePalette } from '@/theme';

// Placeholder home screen until the feed lands (Slice 3a).
export function HomeScreen() {
  const { t } = useTranslation();
  const palette = usePalette();

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]} testID="home-screen">
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        style={[styles.title, { color: palette.ink }]}
        testID="home-title"
      >
        {t('home.title')}
      </Text>
      <Text
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        style={[styles.subtitle, { color: palette.muted }]}
      >
        {t('home.subtitle')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: layout.sheetGutter,
    gap: spacing.s8,
  },
  title: typeScale.display,
  subtitle: typeScale.body,
});
