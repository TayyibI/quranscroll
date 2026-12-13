import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { AboutModel, AboutSectionId } from '@/data/about';
import { layout, maxFontSizeMultiplier, radius, spacing, typeScale, usePalette } from '@/theme';

const SECTION_TITLE_KEYS = {
  quranText: 'about.sections.quranText',
  searchText: 'about.sections.searchText',
  metadata: 'about.sections.metadata',
  translation: 'about.sections.translation',
  tafsir: 'about.sections.tafsir',
} as const satisfies Record<AboutSectionId, string>;

type Props = { model: AboutModel };

/**
 * About & Licences (stub, PLAN Slice 1a). Renders a model built from the content DB
 * (`buildAboutModel`); loading it from the bundled DB and the route are Slice 1b.
 * Attribution and notice text is legal text, shown exactly as stored, never translated.
 */
export function AboutScreen({ model }: Props) {
  const { t } = useTranslation();
  const palette = usePalette();
  const open = (url: string) => () => void Linking.openURL(url);

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.content}
      testID="about-screen"
    >
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        style={[styles.title, { color: palette.ink }]}
      >
        {t('about.title')}
      </Text>
      {model.sections.map((section) => (
        <View key={section.id} style={styles.section} testID={`about-section-${section.id}`}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            style={[styles.heading, { color: palette.ink }]}
          >
            {t(SECTION_TITLE_KEYS[section.id])}
          </Text>
          <Text
            accessibilityRole="link"
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            onPress={open(section.attributionUrl)}
            style={[styles.body, { color: palette.primary }]}
          >
            {section.attribution}
          </Text>
          {section.note ? (
            <Text
              maxFontSizeMultiplier={maxFontSizeMultiplier}
              style={[styles.body, { color: palette.ink2 }]}
            >
              {section.note}
            </Text>
          ) : null}
          <Text
            accessibilityRole="link"
            accessibilityLabel={t('about.licenceLink', { name: section.licence.label })}
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            onPress={open(section.licence.url)}
            style={[styles.caption, { color: palette.primary }]}
          >
            {section.licence.label}
          </Text>
          {section.notice ? (
            <Text
              maxFontSizeMultiplier={maxFontSizeMultiplier}
              selectable
              style={[styles.notice, { color: palette.muted, backgroundColor: palette.surface }]}
              testID={`about-notice-${section.id}`}
            >
              {section.notice}
            </Text>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: layout.sheetGutter,
    paddingVertical: spacing.s24,
    gap: spacing.s24,
  },
  title: typeScale.display,
  section: { gap: spacing.s8 },
  heading: typeScale.headline,
  body: typeScale.body,
  caption: typeScale.caption,
  notice: { ...typeScale.caption, padding: spacing.s12, borderRadius: radius.field },
});
