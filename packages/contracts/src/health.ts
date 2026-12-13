import { z } from 'zod';

/** `GET /v1/health`: liveness probe. The first shared contract; real endpoints follow ARCHITECTURE §3.2. */
export const HealthResponse = z.object({
  ok: z.literal(true),
  service: z.literal('quranscroll-worker'),
  api: z.literal('v1'),
});
export type HealthResponse = z.infer<typeof HealthResponse>;
