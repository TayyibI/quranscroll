import { parseAppProfile } from '@/config/profile';

describe('parseAppProfile', () => {
  it.each(['development', 'e2e', 'preview', 'production'] as const)('accepts %s', (p) => {
    expect(parseAppProfile(p)).toBe(p);
  });

  it('defaults unknown or missing values to development', () => {
    expect(parseAppProfile(undefined)).toBe('development');
    expect(parseAppProfile('staging')).toBe('development');
  });
});
