// Newsletter signup. Provider-agnostic: the form posts here, and this route
// hands the address to whichever email provider is connected. The provider is
// expected to run double opt-in (send a confirmation email first) and to add
// an unsubscribe link and the postal address to every letter.
//
// Until a provider is connected (NEWSLETTER_PROVIDER is not set):
//   - on previews the route answers as if it worked, so the form can be tried,
//     and stores nothing;
//   - in production it answers that signups are not open yet.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Body = { email?: unknown; company?: unknown; source?: unknown };

async function addToProvider(email: string, source: string): Promise<boolean> {
  // Connect the chosen provider here. Each one has an API call that adds a
  // contact as "pending" and sends the confirmation email; the API key goes
  // into a Vercel environment variable, never into the code.
  void email;
  void source;
  return false;
}

export async function POST(request: Request) {
  let body: Body = {};
  try {
    body = (await request.json()) as Body;
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  // Honeypot: a hidden field people never see. Bots fill it; pretend success.
  if (typeof body.company === "string" && body.company.trim() !== "") {
    return Response.json({ ok: true });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) {
    return Response.json({ ok: false, error: "invalid_email" }, { status: 400 });
  }
  const source = typeof body.source === "string" ? body.source.slice(0, 40) : "site";

  if (!process.env.NEWSLETTER_PROVIDER) {
    if (process.env.VERCEL_ENV === "production") {
      return Response.json({ ok: false, error: "not_open" }, { status: 503 });
    }
    return Response.json({ ok: true, preview: true });
  }

  const added = await addToProvider(email, source);
  if (!added) {
    return Response.json({ ok: false, error: "provider" }, { status: 502 });
  }
  return Response.json({ ok: true });
}
