export const OVERVIEW_DAYS = 30;

/** Percent change against the period before. Null when there is nothing fair to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Two full periods are needed, and the plan has to include history that goes back that far. */
export function canCompare(input: { createdAt: string | Date; analyticsDays: number | null; now?: number }): boolean {
  const needed = OVERVIEW_DAYS * 2;
  if (input.analyticsDays != null && input.analyticsDays < needed) return false;
  return (input.now ?? Date.now()) - new Date(input.createdAt).getTime() >= needed * 86400000;
}

export type SetupState = { verified: boolean; accounts: number; posts: number; links: number };
export type SetupStep = { id: string; title: string; detail: string; href: string; action: string; done: boolean };

export function setupSteps(state: SetupState): SetupStep[] {
  return [
    { id: "email", title: "Confirm your email", detail: "Open the link we sent you. You can send it again from Settings.", href: "/app/settings", action: "Open Settings", done: state.verified },
    { id: "account", title: "Connect a social account", detail: "Choose where your posts should go out.", href: "/app/accounts", action: "Connect", done: state.accounts > 0 },
    { id: "post", title: "Schedule your first post", detail: "Write it once and pick a time.", href: "/app/compose", action: "Write a post", done: state.posts > 0 },
    { id: "link", title: "Make a tracked link", detail: "See which posts bring people to your website.", href: "/app/links", action: "Make a link", done: state.links > 0 },
  ];
}

/** Worth a warning once a business has used 80% of its monthly posts. */
export function postLimitNear(used: number, cap: number | null): boolean {
  return cap != null && used >= cap * 0.8;
}
