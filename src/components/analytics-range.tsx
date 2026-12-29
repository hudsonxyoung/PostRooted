"use client";

import { TabPill } from "@/components/motion";

export function AnalyticsRange({
  days,
  platform,
  options,
}: {
  days: number;
  platform?: string;
  options: { id: string; label: string }[];
}) {
  return (
    <TabPill
      label="Analytics range"
      value={String(days)}
      items={options.map((option) => ({
        id: option.id,
        label: option.label,
        href: `/app/analytics?range=${option.id}${platform ? `&platform=${platform}` : ""}`,
      }))}
    />
  );
}
