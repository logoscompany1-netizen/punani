
import { z } from 'zod';
import { insertUserSchema, insertTokenSchema, generateKeySchema, startVouchSchema, users, discordTokens, accessKeys, vouchJobs } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    signup: {
      method: 'POST' as const,
      path: '/api/auth/signup', // Generates random creds
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/auth/login',
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout',
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: z.null(),
      },
    },
  },
  admin: {
    listTokens: {
      method: 'GET' as const,
      path: '/api/admin/tokens',
      responses: {
        200: z.array(z.custom<typeof discordTokens.$inferSelect>()),
        403: errorSchemas.unauthorized,
      },
    },
    addToken: {
      method: 'POST' as const,
      path: '/api/admin/tokens',
      input: z.object({ token: z.string() }),
      responses: {
        201: z.custom<typeof discordTokens.$inferSelect>(),
        403: errorSchemas.unauthorized,
      },
    },
    listKeys: {
      method: 'GET' as const,
      path: '/api/admin/keys',
      responses: {
        200: z.array(z.custom<typeof accessKeys.$inferSelect>()),
        403: errorSchemas.unauthorized,
      },
    },
    generateKey: {
      method: 'POST' as const,
      path: '/api/admin/keys',
      input: generateKeySchema,
      responses: {
        201: z.custom<typeof accessKeys.$inferSelect>(),
        403: errorSchemas.unauthorized,
      },
    },
  },
  vouch: {
    start: {
      method: 'POST' as const,
      path: '/api/vouch/start',
      input: startVouchSchema,
      responses: {
        201: z.object({ message: z.string(), jobId: z.number() }),
        400: errorSchemas.validation,
        403: errorSchemas.unauthorized,
      },
    },
    listJobs: {
      method: 'GET' as const,
      path: '/api/vouch/jobs',
      responses: {
        200: z.array(z.custom<typeof vouchJobs.$inferSelect>()),
      },
    },
  },
};
