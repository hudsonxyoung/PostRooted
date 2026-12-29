import { Mark } from "@/components/ui";
import { VerifyEmailForm } from "./verify-form";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Verify your email</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
        Publishing, larger uploads, connected accounts, campaigns, and signed-in Ashlyn answers stay locked until this email is verified.
      </p>
      <VerifyEmailForm token={token ?? ""} />
    </main>
  );
}
