import { HealthResponse } from '@quranscroll/contracts';

export type Env = Record<string, never>;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/v1/health') {
      return json(HealthResponse.parse({ ok: true, service: 'quranscroll-worker', api: 'v1' }));
    }

    return json({ error: 'not_found' }, 404);
  },
} satisfies ExportedHandler<Env>;
