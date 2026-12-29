"use client";

import { useState } from "react";
import { SearchExpand } from "@/components/motion";
import { IntegrationLogo } from "@/components/integration-logo";
import { INTEGRATION_CATEGORIES, INTEGRATIONS, type IntegrationCategory } from "@/lib/integrations";

export function IntegrationsGrid() {
  const [category, setCategory] = useState<IntegrationCategory | "all">("all");
  const [query, setQuery] = useState("");
  const items = (category === "all" ? INTEGRATIONS : INTEGRATIONS.filter((item) => item.category === category))
    .filter((item) => `${item.name} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div>
      <div className="mt-6">
        <SearchExpand value={query} onChange={setQuery} placeholder="Search integrations" />
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={`rounded-full px-4 py-2 text-sm ${category === "all" ? "bg-[var(--pine)] text-white" : "border border-[var(--line)] bg-white"}`}
        >
          All
        </button>
        {INTEGRATION_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            className={`rounded-full px-4 py-2 text-sm ${category === item.id ? "bg-[var(--pine)] text-white" : "border border-[var(--line)] bg-white"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
            <div className="flex items-start justify-between gap-3">
              <IntegrationLogo logo={item.logo} />
              <span className={`rounded-full px-2.5 py-1 text-[11px] ${item.status === "available" ? "bg-[#e5f2ea] text-[var(--pine)]" : "bg-[var(--paper)] text-[var(--muted)]"}`}>
                {item.status === "available" ? "Available" : "Coming soon"}
              </span>
            </div>
            <h2 className="serif mt-4 text-2xl">{item.name}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
