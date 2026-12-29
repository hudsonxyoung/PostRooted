"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ProgressButton } from "@/components/motion";

export function ContactForms({
  lists,
  readOnly,
}: {
  lists: { id: string; name: string }[];
  readOnly: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);

  async function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/email/contacts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        firstName: form.get("firstName"),
        lastName: form.get("lastName"),
        listId: form.get("listId"),
        tag: form.get("tag"),
        consent: form.get("consent") === "yes",
      }),
    });
    const data = await response.json().catch(() => null);
    setMessage(response.ok ? "Contact saved." : data?.error || "Could not save the contact.");
    if (response.ok) router.refresh();
  }

  async function addList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/email/lists", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: form.get("name") }),
    });
    const data = await response.json().catch(() => null);
    setMessage(response.ok ? "List created." : data?.error || "Could not create the list.");
    if (response.ok) router.refresh();
  }

  async function previewFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    const header = text.split(/\r?\n/)[0] ?? "";
    setHeaders(header.split(",").map((item) => item.replace(/^"|"$/g, "").trim()));
  }

  async function importCsv(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/email/import", { method: "POST", body: form });
    const data = await response.json().catch(() => null);
    setMessage(response.ok ? `Imported ${data.imported}. Skipped ${data.skipped}.` : data?.error || "Could not import.");
    if (response.ok) router.refresh();
  }

  if (readOnly) return <p className="text-sm text-[var(--muted)]">The demo workspace can show contacts, but it cannot import or edit them.</p>;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form onSubmit={addContact} className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
        <h2 className="serif text-2xl">Add a contact</h2>
        <input name="email" type="email" required placeholder="Email" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        <div className="grid gap-2 sm:grid-cols-2">
          <input name="firstName" placeholder="First name" className="rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
          <input name="lastName" placeholder="Last name" className="rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        </div>
        <label className="block text-sm">List
          <select name="listId" className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
            <option value="">No list</option>
            {lists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
          </select>
        </label>
        <input name="tag" placeholder="Tag" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="consent" value="yes" required />
          This person opted in to email from this business.
        </label>
        <ProgressButton type="submit">Save contact</ProgressButton>
      </form>
      <div className="space-y-4">
        <form onSubmit={addList} className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
          <h2 className="serif text-2xl">New list</h2>
          <input name="name" required placeholder="List name" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
          <button type="submit" className="rounded-full border border-[var(--line)] px-4 py-2 text-sm">Create list</button>
        </form>
        <form onSubmit={importCsv} className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
          <h2 className="serif text-2xl">Import CSV</h2>
          <label className="block text-sm">CSV file<input name="file" type="file" accept=".csv,text/csv" required onChange={(event) => void previewFile(event.target.files?.[0])} className="mt-1 block" /></label>
          {headers.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ["emailCol", "Email", true],
                ["firstCol", "First name", false],
                ["lastCol", "Last name", false],
                ["tagCol", "Tag", false],
              ].map(([name, label, required]) => (
                <label key={String(name)} className="text-sm">
                  {label}
                  <select name={String(name)} required={Boolean(required)} defaultValue={required ? "0" : "-1"} className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2">
                    {!required ? <option value="-1">Skip</option> : null}
                    {headers.map((header, index) => <option key={`${header}-${index}`} value={index}>{header || `Column ${index + 1}`}</option>)}
                  </select>
                </label>
              ))}
            </div>
          ) : null}
          <label className="block text-sm">List
            <select name="listId" className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
              <option value="">No list</option>
              {lists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
            </select>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="consent" value="yes" required />
            I confirm every imported contact opted in to email from this business.
          </label>
          <ProgressButton type="submit">Import</ProgressButton>
        </form>
      </div>
      {message ? <p className="text-sm text-[var(--muted)] lg:col-span-2">{message}</p> : null}
    </div>
  );
}
