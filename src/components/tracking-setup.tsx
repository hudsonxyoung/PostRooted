import { Card } from "@/components/ui";

function Code({ children }: { children: string }) {
  return <pre className="mt-2 overflow-x-auto rounded-md bg-[var(--paper)] p-4 text-xs">{children}</pre>;
}

export function TrackingSetup({ origin, conversionKey }: { origin: string; conversionKey: string }) {
  const key = conversionKey || "YOUR-KEY";
  return (
    <Card>
      <h2 className="serif text-2xl">Track sales on your website</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
        Add these to your own site, or send them to whoever looks after it. Visitors who arrive from a PostRooted link are then matched to what they buy, for up to 30 days.
      </p>
      <details className="mt-4 text-sm">
      <summary className="cursor-pointer font-medium">Show the setup steps</summary>
      <ol className="mt-4 list-decimal space-y-5 pl-5 text-sm">
        <li>
          Put this on every page, before the closing <code>&lt;/head&gt;</code> tag.
          <Code>{`<script src="${origin}/track.js" data-key="${key}"></script>`}</Code>
        </li>
        <li>
          Run this when a visitor accepts cookies in your cookie banner. Nothing is stored or sent before that. Use <code>PostRooted.deny()</code> if they say no.
          <Code>{`PostRooted.allow()`}</Code>
        </li>
        <li>
          Run this on your thank-you page, with the real total and order number. The order number stops a page refresh from counting twice.
          <Code>{`PostRooted.track("purchase", { value: 14.50, orderId: "1001" })`}</Code>
        </li>
      </ol>
      <details className="mt-5 text-sm">
        <summary className="cursor-pointer font-medium">Send sales from a server instead</summary>
        <p className="mt-2 leading-6 text-[var(--muted)]">
          Save <code>PostRooted.clickId()</code> with the order, then post it once the order is paid. Only send <code>consent: true</code> for visitors who agreed to tracking. The value is in cents.
        </p>
        <Code>{`POST ${origin}/api/conversions
content-type: application/json

{ "key": "${key}", "goal": "purchase", "clickId": "clk_...", "valueCents": 1450, "orderId": "1001", "consent": true }`}</Code>
        <p className="mt-3 leading-6 text-[var(--muted)]">
          Image version: <code className="break-all">{`${origin}/api/conversions?key=${key}&goal=purchase&click=clk_...&value=1450&order=1001&consent=1`}</code>
        </p>
      </details>
      </details>
    </Card>
  );
}
