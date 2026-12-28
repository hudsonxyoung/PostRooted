import { sql, sqlOne } from "./db";
import { sendProviderEmail, sharedFromAddress } from "./email-provider";
import { planLimits } from "./platforms";
import { appPublicUrl } from "./public-url";

export async function deliverScheduledReports(): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const businesses = await sql<{ id: string; name: string; plan: string | null; is_demo: boolean; report_token: string }>(
    `select id, name, plan, is_demo, report_token from businesses
     where plan_status = 'active' and (report_emailed_on is null or report_emailed_on < $1::date - 6)`,
    [today],
  );
  for (const business of businesses) {
    if (!planLimits(business.plan, business.is_demo).scheduledReports) continue;
    const owner = await sqlOne<{ email: string }>(
      `select u.email from memberships m join users u on u.id = m.user_id
       where m.business_id = $1 and m.role = 'owner' limit 1`,
      [business.id],
    );
    if (!owner?.email || business.is_demo) {
      await sql("update businesses set report_emailed_on = $2 where id = $1", [business.id, today]);
      continue;
    }
    const base = appPublicUrl() || "http://127.0.0.1:3000";
    await sendProviderEmail({
      from: sharedFromAddress(),
      to: owner.email,
      subject: `${business.name} weekly report`,
      html: `<p>Your weekly PostRooted report is ready.</p><p><a href="${base}/r/${business.report_token}">Open the report</a></p>`,
      headers: {},
      tags: [{ name: "kind", value: "weekly-report" }],
    });
    await sql("update businesses set report_emailed_on = $2 where id = $1", [business.id, today]);
  }
}
