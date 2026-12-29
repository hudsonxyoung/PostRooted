import { AuthError } from "./auth";

/** AuthErrors explain themselves; anything else gets the generic message. */
export function routeError(error: unknown, fallback: string): Response {
  if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
  return Response.json({ error: fallback }, { status: 500 });
}

/** Like routeError, but passes any Error's own message through to the caller. */
export function detailedRouteError(error: unknown, fallback: string): Response {
  return routeError(error, error instanceof Error ? error.message : fallback);
}
