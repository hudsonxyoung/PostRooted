type Env = Record<string, string | undefined>;

/** The hosted site takes waitlist entries until the owner sets SIGNUPS_OPEN=1. Elsewhere sign-ups are open unless it is 0. */
export function signupsOpen(env: Env = process.env): boolean {
  const setting = env.SIGNUPS_OPEN?.trim();
  return env.RENDER === "true" ? setting === "1" : setting !== "0";
}

export function startLabel(): string {
  return signupsOpen() ? "Start free" : "Join the waitlist";
}
