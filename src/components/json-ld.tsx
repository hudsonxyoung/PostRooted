import { PLAN_LIMITS } from "@/lib/platforms";
import { siteUrl } from "@/lib/seo";

export function HomeJsonLd() {
  const url = siteUrl();
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "PostRooted",
        url,
        logo: `${url}/icon-512.png`,
        sameAs: [],
      },
      {
        "@type": "WebSite",
        name: "PostRooted",
        url,
      },
      {
        "@type": "SoftwareApplication",
        name: "PostRooted",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url,
        offers: [
          { "@type": "Offer", name: "Starter", price: String(PLAN_LIMITS.starter.price), priceCurrency: "USD", description: "Starter plan, billed monthly" },
          { "@type": "Offer", name: "Growth", price: String(PLAN_LIMITS.growth.price), priceCurrency: "USD", description: "Growth plan, billed monthly" },
          { "@type": "Offer", name: "Pro", price: String(PLAN_LIMITS.pro.price), priceCurrency: "USD", description: "Pro plan, billed monthly" },
        ],
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
