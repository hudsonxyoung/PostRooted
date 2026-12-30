import { SignupForm } from "@/components/signup-form";
import { SiteFooter } from "@/components/site-footer";
import { Card, Mark } from "@/components/ui";
import { WaitlistForm } from "@/components/waitlist-form";
import { signupsOpen } from "@/lib/signups";

export default function SignupPage() {
  return (
    <>
      <main className="mx-auto flex min-h-[85vh] max-w-md flex-col justify-center px-6 py-10">
        <Mark />
        <Card className="mt-8">{signupsOpen() ? <SignupForm /> : <WaitlistForm />}</Card>
      </main>
      <SiteFooter />
    </>
  );
}
