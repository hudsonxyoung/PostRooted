import { SiteFooter } from "@/components/site-footer";
import { Mark } from "@/components/ui";

export default async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Unsubscribe</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
        Stop campaign email from this business. This does not change a PostRooted login.
      </p>
      <form action="/api/email/unsubscribe" method="post" className="mt-6">
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="rounded-full bg-[var(--pine)] px-4 py-2 text-sm text-white">
          Unsubscribe
        </button>
      </form>
      <SiteFooter />
    </main>
  );
}
