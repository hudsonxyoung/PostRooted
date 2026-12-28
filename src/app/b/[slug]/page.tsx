import { notFound } from "next/navigation";
import { Mark } from "@/components/ui";
import { ready, sql, sqlOne } from "@/lib/db";

export default async function BioPage({ params }: { params: Promise<{ slug: string }> }) {
  await ready();
  const { slug } = await params;
  const business = await sqlOne<{ id: string; name: string; plan: string | null; is_demo: boolean }>(
    "select id, name, plan, is_demo from businesses where slug = $1",
    [slug],
  );
  if (!business) notFound();
  const { planLimits } = await import("@/lib/platforms");
  if (!planLimits(business.plan, business.is_demo).bio) notFound();
  const page = await sqlOne<{ headline: string; bio: string; accent: string }>(
    "select headline, bio, accent from bio_pages where business_id = $1",
    [business.id],
  );
  const links = await sql<{ label: string; code: string }>(
    `select b.label, l.code
     from bio_links b
     join short_links l on l.id = b.link_id
     where b.business_id = $1
     order by b.sort_order`,
    [business.id],
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-16">
      <div className="mb-6 flex justify-center"><Mark /></div>
      <div className="rounded-[2rem] border border-[var(--line)] bg-[var(--card)] p-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full text-xl text-white" style={{ background: page?.accent ?? "#1f6b4a" }}>
          {(page?.headline ?? business.name).slice(0, 1)}
        </div>
        <h1 className="serif mt-4 text-3xl">{page?.headline ?? business.name}</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{page?.bio}</p>
        <div className="mt-6 space-y-3">
          {links.map((link) => (
            <a
              key={link.code}
              href={`/l/${link.code}?src=bio`}
              className="block rounded-full px-4 py-3 text-sm"
              style={{ background: page?.accent ?? "#1f6b4a", color: "#fffdf9" }}
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </main>
  );
}
