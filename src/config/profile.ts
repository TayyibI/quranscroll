/**
 * The build profile (D-002): set per profile in eas.json as EXPO_PUBLIC_APP_PROFILE and inlined
 * into the bundle at build time. Local `expo start` / `expo run` builds default to development.
 */
export const appProfiles = ['development', 'e2e', 'preview', 'production'] as const;
export type AppProfile = (typeof appProfiles)[number];

export function parseAppProfile(value: string | undefined): AppProfile {
  return (appProfiles as readonly string[]).includes(value ?? '')
    ? (value as AppProfile)
    : 'development';
}

export const appProfile: AppProfile = parseAppProfile(process.env.EXPO_PUBLIC_APP_PROFILE);
