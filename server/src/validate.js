import { z } from "zod";
import { badRequest } from "./errors.js";

/* Length caps come straight from the security contract. */
export const LIMITS = {
  title: 120,
  description: 5000,
  comment: 1000,
  playlistName: 80,
  handle: 30,
  displayName: 60,
  email: 254,
  passwordMin: 8,
  passwordMax: 200,
};

const COMMON_PASSWORDS = new Set([
  "password", "password1", "password123", "12345678", "123456789", "1234567890",
  "qwertyui", "qwerty123", "iloveyou", "admin123", "letmein1", "welcome1",
  "abc12345", "football", "baseball", "sunshine", "princess", "dragon12",
  "monkey12", "shadow12", "master12", "superman", "trustno1", "passw0rd",
]);

export const idSchema = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export const emailSchema = z
  .string()
  .trim()
  .min(3)
  .max(LIMITS.email)
  .email("Enter a valid email address")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(LIMITS.passwordMin, `Password must be at least ${LIMITS.passwordMin} characters`)
  .max(LIMITS.passwordMax)
  .refine((value) => !COMMON_PASSWORDS.has(value.toLowerCase()), "That password is too common");

export const handleSchema = z
  .string()
  .trim()
  .min(3)
  .max(LIMITS.handle)
  .regex(/^[a-z0-9_-]+$/i, "Handle may only contain letters, numbers, underscores and hyphens")
  .transform((value) => value.toLowerCase());

export const displayNameSchema = z.string().trim().min(1).max(LIMITS.displayName);

export const commentSchema = z.string().trim().min(1).max(LIMITS.comment);

export const playlistNameSchema = z.string().trim().min(1).max(LIMITS.playlistName);

export const voteSchema = z.object({
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    displayName: displayNameSchema,
    handle: handleSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).max(LIMITS.passwordMax),
  })
  .strict();

export const commentBodySchema = z
  .object({
    body: commentSchema,
    parentId: idSchema.optional(),
  })
  .strict();

export const playlistBodySchema = z.object({ name: playlistNameSchema }).strict();

export const playlistItemSchema = z
  .object({ videoId: idSchema, action: z.enum(["add", "remove"]) })
  .strict();

export const historyBodySchema = z
  .object({ positionSeconds: z.coerce.number().int().min(0).max(60 * 60 * 24) })
  .strict();

export const paginationSchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.coerce.number().int().min(0).optional(),
  })
  .strip();

/* Parses and throws a single 400 with field-level details — never leaks the
   zod internals beyond field + message. */
export const parse = (schema, payload) => {
  const result = schema.safeParse(payload);
  if (result.success) return result.data;

  const details = result.error.issues.map((issue) => ({
    field: issue.path.join(".") || "(root)",
    message: issue.message,
  }));

  throw badRequest("Validation failed", details);
};
