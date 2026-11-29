import { NextResponse } from "next/server";
import { newsletterSchema } from "@/lib/newsletter";

/**
 * Newsletter signup endpoint. Validates with zod and returns JSON.
 *
 * TODO(provider): Connect an email provider here — Mailchimp, Resend or
 * ConvertKit — using credentials from environment variables, e.g.
 *   Mailchimp:  process.env.MAILCHIMP_API_KEY / MAILCHIMP_LIST_ID
 *   Resend:     process.env.RESEND_API_KEY
 *   ConvertKit: process.env.CONVERTKIT_API_KEY / process.env.CONVERTKIT_FORM_ID
 * Until a provider is wired up, valid signups are accepted and logged so the
 * front-end flow can be tested end to end.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }

  const { firstName, email, company } = parsed.data;

  // Honeypot filled: almost certainly a bot. Pretend success, store nothing.
  if (company) {
    return NextResponse.json({ ok: true });
  }

  // TODO(provider): push { firstName, email } to the email provider here.
  console.info("[subscribe] signup accepted (no provider connected)", { firstName, email });

  return NextResponse.json({ ok: true });
}
