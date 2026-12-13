import * as Sentry from '@sentry/react-native';

import { appProfile, type AppProfile } from '@/config/profile';

/**
 * Crash reporting (ARCHITECTURE §5.5, D-023): Sentry in the EU data region, no PII.
 * Off unless a DSN is configured, off in the e2e profile, and refused for non-EU DSNs.
 */

/** Sentry's EU region ingests at `*.ingest.de.sentry.io`. */
export function isEuDsn(dsn: string): boolean {
  try {
    const host = new URL(dsn).hostname;
    return host === 'ingest.de.sentry.io' || host.endsWith('.ingest.de.sentry.io');
  } catch {
    return false;
  }
}

/** Removes anything that can identify a person. Explicit events add no user data (Q3). */
export function scrubEvent<T extends Sentry.ErrorEvent>(event: T): T {
  delete event.user;
  delete event.request;
  delete event.server_name;
  if (event.contexts) {
    delete event.contexts.device?.name;
  }
  return event;
}

export function sentryOptions(
  dsn: string | undefined,
  profile: AppProfile,
): Sentry.ReactNativeOptions | null {
  if (!dsn || profile === 'e2e' || !isEuDsn(dsn)) return null;
  return {
    dsn,
    environment: profile,
    sendDefaultPii: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    enableCaptureFailedRequests: false,
    tracesSampleRate: 0,
    beforeSend: scrubEvent,
  };
}

export function initSentry(): boolean {
  const options = sentryOptions(process.env.EXPO_PUBLIC_SENTRY_DSN, appProfile);
  if (options) Sentry.init(options);
  return options !== null;
}
