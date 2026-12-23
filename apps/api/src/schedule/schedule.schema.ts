import { z } from 'zod';
import { operationFields } from '../operation.js';

function isTimeZone(timeZone: string) {
  // Intl also accepts numeric offsets, which are not IANA names.
  if (!/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(timeZone)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const interval = z
  .object({ start: time, end: z.union([time, z.literal('24:00')]) })
  .refine(({ start, end }) => start < end);
const intervals = z
  .array(interval)
  .transform((items) => items.sort((a, b) => a.start.localeCompare(b.start)))
  .refine((items) =>
    items.every((item, i) => i === 0 || items[i - 1].end <= item.start),
  );
const week = z
  .array(
    z.object({
      dayOfWeek: z.int().min(1).max(7),
      intervals,
    }),
  )
  .length(7)
  .refine((days) => new Set(days.map((day) => day.dayOfWeek)).size === 7)
  .transform((days) => days.sort((a, b) => a.dayOfWeek - b.dayOfWeek));

export type Week = z.infer<typeof week>;
const date = z.iso.date().refine((value) => !value.startsWith('0000'));
const exception = z.object({ date, intervals });
export type ScheduleException = z.infer<typeof exception>;

export const scheduleQuery = z.object({
  month: z.string().regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/),
});

export const scheduleChange = z
  .object({
    ...operationFields,
    version: z.int().positive(),
    timeZone: z.string().refine(isTimeZone),
    minNoticeMinutes: z.int().min(0).max(10080),
    week,
    upsertExceptions: z.array(exception),
    deleteDates: z.array(date),
  })
  .superRefine(({ upsertExceptions, deleteDates }, ctx) => {
    const seen = new Set<string>();
    function check(value: string, path: (string | number)[]) {
      if (seen.has(value)) ctx.addIssue({ code: 'custom', path });
      seen.add(value);
    }
    upsertExceptions.forEach(({ date }, i) =>
      check(date, ['upsertExceptions', i, 'date']),
    );
    deleteDates.forEach((value, i) => check(value, ['deleteDates', i]));
  });
