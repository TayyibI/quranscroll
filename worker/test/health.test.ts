import { HealthResponse } from '@quranscroll/contracts';
import { exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

describe('GET /v1/health', () => {
  it('returns the shared HealthResponse contract', async () => {
    const res = await exports.default.fetch('https://worker.test/v1/health');

    expect(res.status).toBe(200);
    expect(HealthResponse.parse(await res.json())).toEqual({
      ok: true,
      service: 'quranscroll-worker',
      api: 'v1',
    });
  });

  it('returns 404 for an unknown route', async () => {
    const res = await exports.default.fetch('https://worker.test/v1/nope');

    expect(res.status).toBe(404);
  });
});
