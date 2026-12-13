import '@/i18n';

import { Stack } from 'expo-router';

import { loadE2EHooks } from '@/e2e-hooks';
import { initSentry } from '@/observability/sentry';

initSentry();
loadE2EHooks();

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
