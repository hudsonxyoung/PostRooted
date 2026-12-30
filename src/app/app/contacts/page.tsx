import { plain } from "@/lib/plain";
import { Card } from "@/components/ui";
import { ContactForms } from "@/components/contact-forms";
import { RemoveContact, RemoveList } from "@/components/contact-deletes";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";

export default async function ContactsPage() {
  const ctx = await requireBusiness();
  const lists = await sql<{ id: string; name: string; members: number }>(
    `select l.id, l.name, count(m.contact_id)::int as members
     from email_lists l
     left join email_list_members m on m.list_id = l.id
     where l.business_id = $1
     group by l.id
     order by l.name`,
    [ctx.business.id],
  );
  const contacts = await sql<{
    id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    status: string;
    tags: string | null;
  }>(
    `select c.id, c.email, c.first_name, c.last_name, c.status,
            (select string_agg(t.name, ', ') from email_contact_tags ct join email_tags t on t.id = ct.tag_id where ct.contact_id = c.id) as tags
     from email_contacts c
     where c.business_id = $1
     order by c.created_at desc
     limit 200`,
    [ctx.business.id],
  );
  const suppressed = await sql<{ email: string; reason: string }>(
    "select email, reason from email_suppressions where business_id = $1 order by created_at desc limit 50",
    [ctx.business.id],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Contacts</h1>
        <p className="mt-1 text-[var(--muted)]">Lists, tags, and subscription status for {ctx.business.name}.</p>
      </div>
      <ContactForms lists={lists} readOnly={false} />
      <div className="grid gap-4 lg:grid-cols-3">
        {lists.map((list) => (
          <Card key={list.id}>
            <h2 className="serif text-2xl">{list.name}</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{list.members} contacts</p>
            <div className="mt-3"><RemoveList id={list.id} name={list.name} /></div>
          </Card>
        ))}
      </div>
      <Card>
        <h2 className="serif text-2xl">People</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {contacts.map((contact) => (
            <li key={contact.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>{contact.first_name} {contact.last_name} · {contact.email}</span>
              <span className="flex items-center gap-3">
                <span className="text-[var(--muted)]">{plain(contact.status)}{contact.tags ? ` · ${contact.tags}` : ""}</span>
                <RemoveContact id={contact.id} email={contact.email} />
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="serif text-2xl">Suppression list</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {suppressed.length === 0 ? <li className="text-[var(--muted)]">No unsubscribes, bounces, or complaints yet.</li> : null}
          {suppressed.map((row) => (
            <li key={row.email}>{row.email} · {row.reason}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
