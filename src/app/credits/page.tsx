import { SiteFooter } from "@/components/site-footer";
import { Mark } from "@/components/ui";
import { SAMPLE_LIBRARY } from "@/lib/sample-library";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/credits",
  "PostRooted Photo and Video Credits",
  "Credits for the free-license Pexels photos and video used in the PostRooted demo and marketing pages.",
);

const SOURCES: Record<string, string> = {
  coffee: "https://www.pexels.com/photo/312418/",
  cafe: "https://www.pexels.com/photo/a-coffee-shop-with-equipment-at-the-bar-13772699/",
  bakery: "https://www.pexels.com/photo/205961/",
  pastry: "https://www.pexels.com/photo/3892469/",
  restaurant: "https://www.pexels.com/photo/262978/",
  salon: "https://www.pexels.com/photo/3993449/",
  garden: "https://www.pexels.com/photo/1105019/",
  boutique: "https://www.pexels.com/photo/1884581/",
  "pets-puppies": "https://www.pexels.com/photo/1108099/",
  "pets-cat": "https://www.pexels.com/photo/close-up-shot-of-a-cat-13039726/",
  "coffee-pour": "https://www.pexels.com/video/pouring-fresh-coffee-into-a-ceramic-cup-14896136/",
};

export default function CreditsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Photo and video credits</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
        Example photos and the short coffee video are free-license files from Pexels. They are stored with the site so the demo can show real shop scenes.
      </p>
      <ul className="mt-6 space-y-3 text-sm">
        {SAMPLE_LIBRARY.map((item) => (
          <li key={item.id}>
            {item.label}: {item.credit.replace(" / ", " on ")}. <a className="underline" href={SOURCES[item.id]}>See the original</a>
          </li>
        ))}
      </ul>
      <SiteFooter />
    </main>
  );
}
