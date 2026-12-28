const ALLOWED = /^(p|br|h1|h2|h3|strong|em|ul|ol|li|a|blockquote)$/i;

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function safeBrandColor(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#1f6b4a";
}

export function sanitizeEmailHtml(input: string): string {
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (full, tag: string, attrs: string) => {
      if (!ALLOWED.test(tag)) return "";
      if (tag.toLowerCase() !== "a") return full.startsWith("</") ? `</${tag.toLowerCase()}>` : `<${tag.toLowerCase()}>`;
      const href = attrs.match(/href\s*=\s*("([^"]*)"|'([^']*)')/i);
      const url = href?.[2] || href?.[3] || "";
      if (!/^https?:\/\//i.test(url)) return full.startsWith("</") ? "</a>" : "<a>";
      return full.startsWith("</") ? "</a>" : `<a href="${url.replace(/"/g, "")}">`;
    })
    .slice(0, 20000);
}
