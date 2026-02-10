import { z } from 'zod';
import { insertWalletSchema, wallets } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  wallets: {
    list: {
      method: 'GET' as const,
      path: '/api/wallets' as const,
      responses: {
        200: z.array(z.custom<typeof wallets.$inferSelect>()),
      },
    },
    generate: {
      method: 'POST' as const,
      path: '/api/wallets/generate' as const,
      input: z.object({
        count: z.number().min(1).max(100).default(1),
      }),
      responses: {
        201: z.array(z.custom<typeof wallets.$inferSelect>()),
        400: errorSchemas.validation,
      },
    },
    clear: {
      method: 'DELETE' as const,
      path: '/api/wallets' as const,
      responses: {
        204: z.void(),
      },
    },
    vanity: {
      method: 'POST' as const,
      path: '/api/wallets/vanity' as const,
      input: z.object({
        prefix: z.string().min(1).max(6).regex(/^[1-9A-HJ-NP-Za-km-z]+$/, "Only valid Base58 characters allowed (no 0, O, I, l)"),
        caseSensitive: z.boolean().default(true),
      }),
      responses: {
        200: z.custom<typeof wallets.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
};

export type GenerateWalletsRequest = z.infer<typeof api.wallets.generate.input>;

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
