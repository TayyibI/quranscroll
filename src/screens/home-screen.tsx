import { StyleSheet, Text, View } from 'react-native';

// Placeholder home screen until the feed lands (Slice 3a).
// Colours and type sizes move to the DESIGN §2 tokens in Slice 0a's app-setup step.
export function HomeScreen() {
  return (
    <View style={styles.container} testID="home-screen">
      <Text accessibilityRole="header" style={styles.title}>
        Quran Scroll
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
  },
});
