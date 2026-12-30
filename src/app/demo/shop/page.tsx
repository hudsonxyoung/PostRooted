import { ready, sqlOne } from "@/lib/db";
import { DEMO_BUSINESS } from "@/lib/marketing";
import { DemoShopForm } from "./shop-form";

export const dynamic = "force-dynamic";

export default async function DemoShopPage() {
  await ready();
  const business = await sqlOne<{ conversion_key: string }>(
    "select conversion_key from businesses where id = $1",
    [DEMO_BUSINESS],
  );
  return <DemoShopForm conversionKey={business?.conversion_key ?? ""} />;
}
