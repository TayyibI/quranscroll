import type { ErrorEvent } from '@sentry/react-native';

import { isEuDsn, scrubEvent, sentryOptions } from '@/observability/sentry';

const EU = 'https://abc123@o4500000000000000.ingest.de.sentry.io/4500000000000001';
const US = 'https://abc123@o4500000000000000.ingest.us.sentry.io/4500000000000001';

describe('Sentry configuration (EU, no PII)', () => {
  it('accepts only EU-region DSNs', () => {
    expect(isEuDsn(EU)).toBe(true);
    expect(isEuDsn(US)).toBe(false);
    expect(isEuDsn('https://abc@evil.example/ingest.de.sentry.io/1')).toBe(false);
    expect(isEuDsn('not a url')).toBe(false);
  });

  it('is off without a DSN, in the e2e profile, and for non-EU DSNs', () => {
    expect(sentryOptions(undefined, 'production')).toBeNull();
    expect(sentryOptions(EU, 'e2e')).toBeNull();
    expect(sentryOptions(US, 'production')).toBeNull();
  });

  it('never sends default PII, screenshots, view hierarchies or failed-request bodies', () => {
    const options = sentryOptions(EU, 'production');
    expect(options).toMatchObject({
      dsn: EU,
      environment: 'production',
      sendDefaultPii: false,
      attachScreenshot: false,
      attachViewHierarchy: false,
      enableCaptureFailedRequests: false,
    });
    expect(options?.beforeSend).toBe(scrubEvent);
  });

  it('scrubs user, request, server and device-name data from events', () => {
    const event = {
      type: undefined,
      user: { id: 'u1', ip_address: '1.2.3.4' },
      request: { url: 'https://x', data: 'typed text' },
      server_name: 'phone-of-someone',
      contexts: { device: { name: "Someone's iPhone", model: 'iPhone17,1' } },
      message: 'boom',
    } as unknown as ErrorEvent;

    const out = scrubEvent(event);
    expect(out.user).toBeUndefined();
    expect(out.request).toBeUndefined();
    expect(out.server_name).toBeUndefined();
    expect(out.contexts?.device).toEqual({ model: 'iPhone17,1' });
    expect(out.message).toBe('boom');
  });
});
