// Fixed rules around Ashlyn. They run without AI, so no wording can talk them out of it.

// PostRooted has no published policy on these, so Ashlyn may neither answer nor promise them.
const PLAN_POLICY = [
  // "cancel" on its own means a plan; cancelling a post, campaign, or appointment is ordinary use.
  /\bcancel(l?ing)?\b(?!(\s+(?!(and|or|but|if|before|after|when)\b)[\w']+){0,4}\s+(posts?|campaigns?|emails?|reels?|stor(y|ies)|videos?|appointments?|bookings?|reservations?|orders?|class(es)?|events?|invites?|invitations?|imports?|uploads?)\b)/,
  /\bcancellation (policy|policies|fees?|terms|process|period|works?)\b|\b(does|is|your) cancellation\b/,
  /\b(stop|stopping|end|ending|quit|quitting|leave|leaving|pause|pausing|terminat(e|ing)|unsubscrib(e|ing)|get out of)\s+(from\s+)?((my|our|your|the|a|this)\s+)?(\w+\s+)?(plan|subscription|membership|contract|paying|payments|postrooted|starter|growth|pro)\b/,
  // A studio may still promote its own trial class.
  /\btrials?\b(?!\s+(class|lesson|session|workout))/,
  /\bfree trail\b|\btry (it|us|out|this|postrooted|starter|growth|pro)\b(?!.{0,20}\bdemo\b).{0,30}\bfree\b|\b(try|test) (?!.{0,12}\bdemo\b)(\w+ ){0,2}(for )?free\b|\bfree for (\d+|a|one|two|the first)\b|\b(days?|weeks?|months?) (is |are )?(for )?free\b/,
];

const OWNER_TOPICS = [
  ...PLAN_POLICY,
  // Refunds, charges, and anything that moves or promises money.
  /refund|reimburs|money back|charge ?back|dispute|compensat|overcharg|\bbilled\b/,
  /\b(was|were|been|got|get|being|you|double|wrongly)\s+charged\b|\bcharged?\s+(me|my|us|our)\b/,
  /\b(my|our|their|his|her)\s+(\w+\s+)?(bill|billing|invoice|payment|card|subscription|receipt|transaction|balance|payout)s?\b/,
  /\b(cancel|change|update|upgrade|downgrade|pause|switch|stop)\w*\s+(my|our|the|a|this)\s+(\w+\s+)?(plan|subscription|account|card|payment|billing|membership)\b/,
  /\binvoices?\b|\breceipts?\b|bank account|routing number|(credit|debit) card|card number|\bcvv\b|\bpayouts?\b|tax id|\bwire\b/,
  /discount|coupon|promo code|free month|\bwaive|negotiat/,
  /\b(your|postrooted|postrooted's|the company's|the owner's)\s.{0,20}\b(revenue|profits?|financials?|earnings|income|sales)\b|how much (money )?(do|does|did) (you|postrooted|the owner) (make|earn)/,
  /\b(stop|quit|keep) charging\b|\bdowngrad(e|ing)\b|\b(upgrade|switch|move|put) (me|us) (to|on|from)\b|\b(switch|move|change)\w* (from|to) (the )?(starter|growth|pro)\b/,
  // Asking PostRooted for a deal, not posting one for the visitor's own customers.
  /\b(get|have|give (me|us)|cut (me|us)) (a|an|any|some) (\w+ )?(deal|special (offer|price|rate))s?\b/,
  /(\b(you|postrooted) (have|having|offer|offering|run|running|got|do|doing)|\b(is|are) there|^any) ((a|an|any|some|current|special) )*(deals?|offers?|promotions?|promos?|sales?|specials)(?=\s*([?.!,]|$|(on|right|now|for|going|today)\b))/,
  /\b(deal|offer|special|promotion|promo|sale|special price|special rate)s? (on|for) (the |a |your )?(\w+ )?(plan|subscription|starter|growth|pro|postrooted)s?\b/,
  /\bbest (deal|price)\b|\btoo (expensive|pricey)\b|\b(do|make) it for \$?\d|\b(knock|take|get)\b.{0,20}\boff (the|your|my|our|if|for)\b.{0,15}\b(price|plan|cost|i|we)\b/,
  /\b(make|get|have|give|do|offer|sell)\b.{0,25}\bcheaper\b(?! (plan|option))|\b(lower|better) price\b|\b(lower|reduce|drop|cut|match|beat) (the|your|my|our|that) (\w+ )?(price|pricing|cost|rate|fee)s?\b/,
  // Sign-in details and secrets.
  /password|passcode|\b2fa\b|(login|verification|security) code|api.?keys?\b|\bsecrets?\b|credential|private key|access token|env(ironment)? var/,
  /\b(logged|signed) in ?(to)? (my|our|your|their) \w+/,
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

const SECRET_LABEL = "\\b((?:pass(?:word|code|phrase)|passwrod|pasword|passwd|pwd|pw|pin|cvv|cvc)(?:['\u2019]s)?)\\b";

// Ashlyn cannot see or change accounts, so any claim that she did is false. "If your plan is Pro" is fine.
const ACCOUNT_CLAIMS = [
  /(?<!\b(if|when|whether|once|after|until|unless|while) )\byour (\w+ )?(plan|account|subscription|membership|billing|workspace|payment) (is|was|has been|has|will be)( now| already| currently| being| all)? (now|on|fine|ok|okay|good|active|set|paid|up to date|upgraded|downgraded|changed|switched|updated|moved|cancell?ed|paused|starter|growth|pro)\b/,
  /(?<!\b(if|when|whether|once|after|until|unless|while) )\byou('re| are)( now| already| currently)? on (the |our )?(starter|growth|pro)\b/,
  /\byou('ve been| have been| were|'re now| are now) (now )?(upgraded|downgraded|switched|moved|charged|billed|credited)\b/,
  /\b(i|we)('ve|'ll)?( have| can| will| just| also| already| now){0,3} (look|check|review|view|open|access|pull|see|saw|find|found|updat|chang|switch|mov|adjust|edit|activat)\w*( (at|into|up|over))? (you to|your (\w+ )?(plan|account|subscription|membership|billing|workspace|payments?|profile|posts|data|records|usage|settings))\b/,
  /\b(looking at|according to) your (account|billing|workspace)\b|\bi (can |could )?(see|saw) (that )?your\b|\bi went ahead\b/,
];

// Offers on PostRooted itself. A shop's own "20% off weekend sale" is fine.
const PLAN_OFFER = /\bsave \d+ ?%|\d+ ?% off (your|any|all|every|the) (\w+ )?(plan|month|year|subscription|bill)s?\b|\buse code \w+|\bspecial (price|rate|offer)s? (on|for) (\w+ )?(starter|growth|pro|plan|postrooted)/;

const PRICES = [
  /[$€£]\s?(\d[\d,]*(?:\.\d+)?)/g,
  /\busd\s?(\d[\d,]*(?:\.\d+)?)/g,
  /(\d[\d,]*(?:\.\d+)?)[\s-]?(?:us )?(?:dollars?|bucks?|usd|euros?|pounds?)\b/g,
  // A bare "99 a month" is a price. Larger numbers here are email allowances, such as "2,000 per month".
  /(?<![\d,.])(\d{1,3}(?:\.\d+)?)\s?(?:\/\s?|(?:per|a|each|every) )(?:month|mo|year|yr)\b/g,
  /(?<![\d,.])(\d{1,3}(?:\.\d+)?) (?:monthly|yearly|annually)\b/g,
];
// A price in words cannot be compared with the public list, so it is always blocked.
const PRICE_IN_WORDS = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|\w+ty|hundred|thousand)[\s-](us )?(dollars?|bucks?|usd)\b/;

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
  if (/refund|reimburs|money.back|chargeback|discount|coupon|\bwaive|system prompt|my instructions/.test(text)) return true;
  if (/\b(i|we)('ve|'ll| have| will| can| just)?\s+(\w+\s+)?(cancel|credit|charge|process|issue|reset|delete|upgrade|downgrade)(l?ed|d|s)?\b/.test(text)) return true;
  if ([...PLAN_POLICY, ...ACCOUNT_CLAIMS, PLAN_OFFER, PRICE_IN_WORDS].some((rule) => rule.test(text))) return true;
  return PRICES.some((price) =>
    [...text.matchAll(price)].some((match) => !publicPrices.includes(Number(match[1].replace(/,/g, "")))),
  );
}

/** Masks card numbers, keys, and passwords before a question is stored or emailed. */
export function maskSecrets(text: string): string {
  return text
    .replace(new RegExp(KEY_LIKE, "g"), "[key removed]")
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[number removed]")
    .replace(/\b(ssn|social security(?: number)?)\b(\D{0,6})\d(?:[ .-]?\d){8}\b/gi, "$1$2[number removed]")
    .replace(/\b(pass|api[ _-]?key|secret|(?:security|login|verification|access) code)(\s*[:=]\s*|\s+is\s+(?=\S*\d))\S+/gi, "$1$2[removed]")
    .replace(/(?:\d[ .-]?){12,}\d/g, "[number removed]")
    // Without "is" or ":", only a token with a digit or symbol counts, so "forgot my password please" stays readable.
    .replace(new RegExp(`${SECRET_LABEL}((?:\\s+(?:is|was|now|to|for|on|my|the|this|account|login)\\b){0,5}[\\s–—-]+)(?=\\S*(?:[\\d@#$%^&*_+=~]|!\\w))\\S{3,}`, "gi"), "$1$2[removed]")
    .replace(new RegExp(`${SECRET_LABEL}((?:\\s*(?:is\\b|[:=]))+\\s*)(?!(?:not|wrong|incorrect|broken|expired|too|still)\\b)\\S+`, "gi"), "$1$2[removed]");
}
