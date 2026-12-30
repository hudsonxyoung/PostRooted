import { isSiteOwner } from "@/lib/site-owner";
import { waitlistEntries } from "@/lib/waitlist";
import { csvCell } from "@/lib/csv";

export async function GET() {
  if (!(await isSiteOwner())) return new Response("Not found", { status: 404 });
  const rows = await waitlistEntries();
  const lines = ["email,business,joined", ...rows.map((row) => [row.email, row.business, new Date(row.created_at).toISOString()].map(csvCell).join(","))];
  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="postrooted-waitlist.csv"',
      "cache-control": "private, no-store",
    },
  });
}
