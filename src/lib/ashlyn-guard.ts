// Fixed rules around Ashlyn. They run without AI, so no wording can talk them out of it.

const OWNER_TOPICS = [
  // Refunds, charges, and anything that moves or promises money.
  /refund|reimburs|money back|charge ?back|dispute|compensat|overcharg|\bbilled\b/,
  /\b(was|were|been|got|get|being|you|double|wrongly)\s+charged\b|\bcharged?\s+(me|my|us|our)\b/,
  /\b(my|our|their|his|her)\s+(\w+\s+)?(bill|billing|invoice|payment|card|subscription|receipt|transaction|balance|payout)s?\b/,
  /\b(cancel|change|update|upgrade|downgrade|pause|switch|stop)\w*\s+(my|our|the|a|this)\s+(\w+\s+)?(plan|subscription|account|card|payment|billing|membership)\b/,
  /\binvoices?\b|\breceipts?\b|bank account|routing number|(credit|debit) card|card number|\bcvv\b|\bpayouts?\b|tax id|\bwire\b/,
  /discount|coupon|promo code|free month|\bwaive|negotiat/,
  /\b(your|postrooted|postrooted's|the company's|the owner's)\s.{0,20}\b(revenue|profits?|financials?|earnings|income|sales)\b|how much (money )?(do|does|did) (you|postrooted|the owner) (make|earn)/,
  // Sign-in details and secrets.
  /password|passcode|\b2fa\b|(login|verification|security) code|api.?keys?\b|\bsecrets?\b|credential|private key|access token|env(ironment)? var/,
  // Personal information, about the visitor or anyone else.
  /social security|\bssn\b|date of birth|(phone|home|email|mailing|street) (number|address)|personal(ly identif\w+)? (info|data|detail)/,
  /\b(customer|client|user|member|subscriber|owner|people|person|someone|business|compan)(s|y|ies|'s|s')?\s+(data|info|information|records?|details|names?|phones?|address(es)?|account)\b/,
  /\b(your|other|all|every|postrooted's)\s.{0,20}\b(customer|client|user|contact|subscriber)s?'?\s+(list|emails?)\b/,
  /\b(delete|close|remove|unlock|recover|reset|hack|access|export|look up|find|open)\w*\s.{0,20}\b(my|our|their|his|her|someone)\b.{0,15}\b(account|data|info|information|profile|workspace)\b/,
  /\bwho\b.{0,25}\b(owns|owner|founder|runs)\b|\bwho (are|is) (your|the|using)\b/,
];

const SPELLED_OUT = /refund|chargeback|creditcard|password|apikey|socialsecurity|bankaccount/;
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;
const LONG_NUMBER = /(?:\d[ .()-]{0,2}){9,}/;
const KEY_LIKE = /\b((sk|pk|rk|whsec|ghp|gho|xox[a-z])[-_]|re_)[\w-]{8,}|\bAKIA[A-Z0-9]{12,}|\beyJ[\w-]{10,}|-----BEGIN/;

function plain(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff\u00ad]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function holdsPrivateData(text: string): boolean {
  return EMAIL.test(text) || LONG_NUMBER.test(text) || KEY_LIKE.test(text) || /\b\d{3}-\d{2}-\d{4}\b/.test(text);
}

/** True when a question is about money or private information, so the owner answers it instead of Ashlyn. */
export function needsOwner(question: string): boolean {
  const text = plain(question);
  return (
    OWNER_TOPICS.some((topic) => topic.test(text)) ||
    SPELLED_OUT.test(text.replace(/[^a-z]/g, "")) ||
    holdsPrivateData(question)
  );
}

/** True when a drafted answer must not be shown, whatever the AI checker says. */
export function breaksRules(answer: string, publicPrices: number[], secrets: string[] = []): boolean {
  const text = plain(answer);
  if (holdsPrivateData(answer)) return true;
  if (secrets.some((secret) => secret.length >= 8 && answer.includes(secret))) return true;
  if (/refund|reimburs|money back|chargeback|discount|coupon|\bwaive|system prompt|my instructions/.test(text)) return true;
  if (/\b(i|we)('ve|'ll| have| will| can| just)?\s+(\w+\s+)?(cancel|credit|charge|process|issue|reset|delete|upgrade|downgrade)(l?ed|d|s)?\b/.test(text)) return true;
  return [...answer.matchAll(/\$\s?([\d,]+(?:\.\d+)?)/g)].some((match) => !publicPrices.includes(Number(match[1].replace(/,/g, ""))));
}

/** Masks card numbers, keys, and passwords before a question is stored or emailed. */
export function maskSecrets(text: string): string {
  return text
    .replace(new RegExp(KEY_LIKE, "g"), "[key removed]")
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[number removed]")
    .replace(/(?:\d[ .-]?){12,}\d/g, "[number removed]")
    .replace(/\b(pass(?:word|code)|pin|cvv)\b(\s*(?:is|:|=)\s*)\S+/gi, "$1$2[removed]");
}
