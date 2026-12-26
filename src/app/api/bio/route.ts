import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json().catch(() => null)) as { headline?: string; bio?: string } | null;
    const headline = body?.headline?.trim() ?? "";
    const bio = body?.bio?.trim() ?? "";
    if (headline.length < 2 || bio.length < 2) {
      return Response.json({ error: "Add a headline and a short bio." }, { status: 400 });
    }
    await sql(
      `insert into bio_pages (business_id, headline, bio)
       values ($1,$2,$3)
       on conflict (business_id) do update set headline = excluded.headline, bio = excluded.bio`,
      [ctx.business.id, headline.slice(0, 80), bio.slice(0, 280)],
    );
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not save the bio page." }, { status: 500 });
  }
}
