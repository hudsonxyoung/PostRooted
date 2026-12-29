import { Mark } from "@/components/ui";
import { ConfirmContactForm } from "./confirm-form";

export default async function ConfirmContactPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Confirm your subscription</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
        Campaign email is sent only after you confirm. You can unsubscribe later from any message.
      </p>
      <ConfirmContactForm token={token ?? ""} />
    </main>
  );
}
