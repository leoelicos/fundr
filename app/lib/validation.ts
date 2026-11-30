import { z } from 'zod';
import { CATEGORIES } from './categories';

export const LIMITS = {
  nameMax: 60,
  emailMax: 254,
  passwordMin: 8,
  passwordMax: 128,
  projectName: 80,
  tagline: 140,
  description: 5_000,
  goalMin: 100,
  goalMax: 1_000_000,
  durationMin: 1,
  durationMax: 90,
  pledgeMin: 1,
  pledgeMax: 10_000,
  message: 280,
} as const;

const trimmed = (label: string, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, { error: `${label} is required.` })
    .max(max, { error: `${label} must be ${max.toLocaleString('en-AU')} characters or fewer.` });

/** Accepts "5000", "5,000" or "$5,000" from a text input and returns whole dollars. */
const dollars = (label: string, min: number, max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' ? value.replace(/[$,\s]/g, '') : value),
    z
      .string({ error: `${label} is required.` })
      .min(1, { error: `${label} is required.` })
      .regex(/^\d+$/, { error: `${label} must be a whole number of dollars.` })
      .transform(Number)
      .pipe(
        z
          .number()
          .min(min, { error: `${label} must be at least $${min.toLocaleString('en-AU')}.` })
          .max(max, {
            error: `${label} must be $${max.toLocaleString('en-AU')} or less.`,
          }),
      ),
  );

const email = z
  .string({ error: 'Email is required.' })
  .trim()
  .min(1, { error: 'Email is required.' })
  .max(LIMITS.emailMax, { error: 'Email is too long.' })
  .pipe(z.email({ error: 'Enter an email address like name@example.com.' }))
  .transform((value) => value.toLowerCase());

export const signupSchema = z.object({
  name: trimmed('Name', LIMITS.nameMax),
  email,
  password: z
    .string({ error: 'Password is required.' })
    .min(LIMITS.passwordMin, {
      error: `Password must be at least ${LIMITS.passwordMin} characters.`,
    })
    .max(LIMITS.passwordMax, {
      error: `Password must be ${LIMITS.passwordMax} characters or fewer.`,
    }),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required.' }).min(1, { error: 'Password is required.' }),
});

export const projectSchema = z.object({
  name: trimmed('Project name', LIMITS.projectName),
  tagline: trimmed('Tagline', LIMITS.tagline),
  description: trimmed('Description', LIMITS.description),
  category: z.enum(CATEGORIES, { error: 'Choose a category.' }),
  neededFunding: dollars('Funding goal', LIMITS.goalMin, LIMITS.goalMax),
  durationDays: z.coerce
    .number({ error: 'Choose how long the campaign runs.' })
    .int({ error: 'Choose how long the campaign runs.' })
    .min(LIMITS.durationMin, { error: 'Choose how long the campaign runs.' })
    .max(LIMITS.durationMax, { error: `Campaigns can run for up to ${LIMITS.durationMax} days.` }),
});

export const pledgeSchema = z.object({
  amount: dollars('Pledge', LIMITS.pledgeMin, LIMITS.pledgeMax),
  message: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z
      .string()
      .trim()
      .max(LIMITS.message, { error: `Message must be ${LIMITS.message} characters or fewer.` })
      .optional(),
  ),
});

export type FieldErrors<T> = Partial<Record<keyof T & string, string>>;

export type ParseResult<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors<T> };

/** Validate FormData-shaped input and flatten zod issues to one message per field. */
export function parseWith<S extends z.ZodType>(
  schema: S,
  input: unknown,
): ParseResult<z.output<S>> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    errors[key] ??= issue.message;
  }
  return { ok: false, errors: errors as FieldErrors<z.output<S>> };
}

/** Convert FormData into a plain object; repeated keys (checkbox groups) become arrays. */
export function formToObject(form: FormData, arrayKeys: readonly string[] = []) {
  const out: Record<string, FormDataEntryValue | FormDataEntryValue[]> = {};
  for (const key of new Set(form.keys())) {
    out[key] = arrayKeys.includes(key) ? form.getAll(key) : (form.get(key) ?? '');
  }
  for (const key of arrayKeys) out[key] ??= [];
  return out;
}
