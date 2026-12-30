type Env = Record<string, string | undefined>;

/** One IPv6 customer controls a whole /64, so those addresses count as one visitor. */
function visitor(address: string): string {
  if (!address.includes(":") || address.includes(".")) return address.slice(0, 80);
  const [start, end] = address.toLowerCase().split("::");
  const head = start ? start.split(":") : [];
  const tail = end ? end.split(":") : [];
  const groups = end === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail];
  return `${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":")}::/64`.slice(0, 80);
}

/** Returns "direct" when the visitor's address is unknown. */
export function clientIp(request: Request, env: Env = process.env): string {
  if (env.RENDER === "true") {
    // Render sits behind Cloudflare, which sets this header and refuses requests that arrive with their own.
    const address = request.headers.get("cf-connecting-ip")?.trim();
    if (address) return visitor(address);
  }
  if (env.TRUST_PROXY_HEADERS === "1") {
    const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim();
    if (address) return visitor(address);
  }
  return "direct";
}
