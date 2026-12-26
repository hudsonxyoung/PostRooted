import { Card } from "@/components/ui";
import { TeamForm } from "@/components/team-form";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";

export default async function TeamPage() {
  const ctx = await requireBusiness();
  const members = await sql<{ name: string; email: string; role: string }>(
    `select u.name, u.email, m.role
     from memberships m join users u on u.id = m.user_id
     where m.business_id = $1
     order by m.created_at`,
    [ctx.business.id],
  );
  const invites = await sql<{ email: string; role: string; token: string; accepted_at: string | null }>(
    "select email, role, token, accepted_at from invites where business_id = $1 order by created_at desc",
    [ctx.business.id],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Team</h1>
        <p className="mt-1 text-[var(--muted)]">Everyone here sees only {ctx.business.name}.</p>
      </div>
      <Card>
        <h2 className="serif text-2xl">Members</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {members.map((member) => (
            <li key={member.email} className="flex justify-between">
              <span>{member.name} · {member.email}</span>
              <span className="text-[var(--muted)]">{member.role}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="serif text-2xl">Invite a teammate</h2>
        <div className="mt-4"><TeamForm /></div>
        <ul className="mt-4 space-y-2 text-sm text-[var(--muted)]">
          {invites.map((invite) => (
            <li key={invite.token}>{invite.email} · {invite.role} · {invite.accepted_at ? "accepted" : `/invite/${invite.token}`}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
