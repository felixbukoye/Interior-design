import { z } from "zod";

/**
 * Shared contract for the newsletter form and /api/subscribe.
 * The honeypot (`company`) must always parse — bots fill it, humans never
 * see it — so it is optional and checked separately by the route handler.
 */
export const newsletterSchema = z.object({
  firstName: z
    .string()
    .trim()
    .max(80, "invalid_first_name")
    .optional()
    .or(z.literal("")),
  email: z.string().trim().email("invalid_email").max(254),
  company: z.string().max(200).optional(),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;
