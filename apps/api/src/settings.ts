import { z } from 'zod';

const schema = z.object({
  PORT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.int().min(1).max(65535)),
  WEB_ORIGIN: z
    .url({ protocol: /^https?$/ })
    .transform((value) => new URL(value))
    .refine((url) => {
      return (
        url.pathname === '/' &&
        !url.search &&
        !url.hash &&
        !url.username &&
        !url.password
      );
    })
    .transform((url) => url.origin),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).refine((value) => {
    const url = URL.parse(value);
    return !!url?.hostname && url.pathname.length > 1;
  }),
  OWNER_EMAIL: z.email().max(254),
  MAIL_MODE: z.literal('simulator').default('simulator'),
});

export const SETTINGS = Symbol('settings');
export type Settings = z.infer<typeof schema>;

export function readSettings(env: NodeJS.ProcessEnv): Settings {
  const parsed = schema.safeParse(env);
  if (!parsed.success)
    throw new Error(`INVALID_${String(parsed.error.issues[0].path[0])}`);
  return parsed.data;
}
