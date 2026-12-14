import { z } from 'zod'

const emptyToNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v)

export const optionalUrl = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(500)
    .refine((v) => {
      try {
        const u = new URL(v)
        return u.protocol === 'https:' || u.protocol === 'http:'
      } catch {
        return false
      }
    }, 'Enter a full URL starting with https://')
    .nullable(),
)

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(120, 'Name is too long'),
  email: z.string().trim().email('Enter a valid email address').max(254),
  subject: z.string().trim().min(3, 'Enter a subject').max(200, 'Subject is too long'),
  message: z.string().trim().min(10, 'Write at least 10 characters').max(5000, 'Message is too long'),
})
export type ContactInput = z.infer<typeof contactSchema>

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})

export type FieldErrors<T> = Partial<Record<keyof T, string>>

/** Runs a zod schema and returns either clean data or a flat map of field messages. */
export function validate<S extends z.ZodTypeAny>(
  schema: S,
  input: unknown,
): { ok: true; data: z.infer<S> } | { ok: false; errors: Record<string, string> } {
  const r = schema.safeParse(input)
  if (r.success) return { ok: true, data: r.data }
  const errors: Record<string, string> = {}
  for (const issue of r.error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!errors[key]) errors[key] = issue.message
  }
  return { ok: false, errors }
}

export const formatDate = (d: string | null | undefined, opts: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' }) =>
  d ? new Date(d).toLocaleDateString('en-IN', opts) : ''
