import { HealthResponse } from './health';

describe('HealthResponse contract', () => {
  it('accepts the canonical payload', () => {
    expect(HealthResponse.parse({ ok: true, service: 'quranscroll-worker', api: 'v1' })).toEqual({
      ok: true,
      service: 'quranscroll-worker',
      api: 'v1',
    });
  });

  it('rejects a payload with the wrong shape', () => {
    expect(HealthResponse.safeParse({ ok: false }).success).toBe(false);
  });
});
