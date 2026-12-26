import { ready, sqlOne } from "@/lib/db";
import { DemoShopForm } from "./shop-form";

export const dynamic = "force-dynamic";

export default async function DemoShopPage() {
  await ready();
  const business = await sqlOne<{ conversion_key: string }>(
    "select conversion_key from businesses where slug = $1",
    ["harbor-pine"],
  );
  return <DemoShopForm conversionKey={business?.conversion_key ?? ""} />;
}
