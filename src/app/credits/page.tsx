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

/** Photos on the marketing pages only. They are not in the demo's photo picker. */
const MARKETING_PHOTOS = [
  { id: "iced-latte", label: "Iced latte", credit: "solod_sha", source: "https://www.pexels.com/photo/coffee-with-ice-on-wooden-tray-8605909/" },
  { id: "donuts", label: "Donuts", credit: "Ana Lourenco", source: "https://www.pexels.com/photo/bake-baked-goods-bakery-chocolate-590771/" },
  { id: "cinnamon-rolls", label: "Cinnamon rolls", credit: "Lara K.", source: "https://www.pexels.com/photo/brown-breads-on-brown-wooden-tray-8651023/" },
  { id: "barbershop", label: "Barber pole", credit: "Chris F", source: "https://www.pexels.com/photo/red-brick-wall-with-barbershop-sign-9280243/" },
  { id: "fitting-room", label: "Clothing shop", credit: "Ksenia Chernaya", source: "https://www.pexels.com/photo/green-potted-plant-near-fitting-room-3965551/" },
  { id: "matcha", label: "Matcha latte", credit: "Maria Eduarda Godoi", source: "https://www.pexels.com/photo/heart-shaped-latte-art-on-matcha-green-tea-34334882/" },
  { id: "bread", label: "Fresh bread", credit: "Lauren Heaton", source: "https://www.pexels.com/photo/brown-breads-on-wooden-table-8633662/" },
  { id: "open-sign", label: "Open sign", credit: "Tim Mossholder", source: "https://www.pexels.com/photo/rustic-open-sign-on-shop-doorway-28726701/" },
  { id: "espresso", label: "Espresso machine", credit: "Ron Lach", source: "https://www.pexels.com/photo/green-ceramic-mug-on-espresso-machine-8429818/" },
  { id: "birthday-cake", label: "Birthday cake", credit: "Zeynep Ladin Üstündağ", source: "https://www.pexels.com/photo/elegant-pink-birthday-cake-with-white-icing-29192489/" },
  { id: "pasta", label: "Fresh pasta", credit: "Grooveland Designs", source: "https://www.pexels.com/photo/close-up-photo-of-fresh-pasta-6748860/" },
  { id: "wine", label: "Wine tasting", credit: "Pavel Danilyuk", source: "https://www.pexels.com/photo/clear-glasses-with-wine-8775400/" },
  { id: "greenhouse", label: "Greenhouse", credit: "Serena Koi", source: "https://www.pexels.com/photo/plants-in-a-greenhouse-12297509/" },
  { id: "tulips", label: "Tulips", credit: "Natalia Sevruk", source: "https://www.pexels.com/photo/vibrant-tulip-bouquets-in-paper-wraps-36945270/" },
  { id: "golden-retriever", label: "Golden retriever", credit: "Barnabas Davoti", source: "https://www.pexels.com/photo/golden-retriever-lying-on-green-grass-field-11106504/" },
];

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
        {MARKETING_PHOTOS.map((item) => (
          <li key={item.id}>
            {item.label}: {item.credit} on Pexels. <a className="underline" href={item.source}>See the original</a>
          </li>
        ))}
      </ul>
      <SiteFooter />
    </main>
  );
}
