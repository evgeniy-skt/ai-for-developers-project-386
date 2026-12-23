import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { z } from 'zod';

const contact = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null);

export const guestDetails = {
  guestName: z
    .string()
    .regex(/^[^\0\r\n\u2028\u2029]*$/u)
    .trim()
    .min(1)
    .refine((value) => Array.from(value).length <= 100),
  guestEmail: contact.pipe(z.email().max(254).nullable()),
  guestPhone: contact.transform((value, ctx) => {
    if (value === null) return null;
    const phone = /^\+[0-9 ()-]+$/.test(value)
      ? parsePhoneNumberFromString(value, { extract: false })
      : undefined;
    if (phone?.isValid()) return phone.number;
    ctx.addIssue({ code: 'custom', message: 'INVALID_PHONE' });
    return z.NEVER;
  }),
};
