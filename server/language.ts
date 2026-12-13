import type { Lang } from "./types.ts";
export type Facts = {
  days?: number;
  hours?: number;
  months?: number;
  subtotal?: number;
  unused?: boolean;
  tags?: boolean;
  sent?: boolean;
  date?: string;
};
export type Context = {
  topic: string;
  lang: Lang;
  product?: string;
  facts: Facts;
  waiting?: string;
  stamp: number;
  turns: number;
};
export function detect(s: string, prior?: Lang): Lang {
  if (/[\u0c00-\u0c7f]/u.test(s)) return "te";
  if (
    /\b(naa|na|naaku|mee|mana|enni|en[tg]ha|eppudu|emiti|enti|avunu|ledu|kaadu|kadu|unnay\w*|undi|vach\w+|vachin\w+|vas[tu]\w+|padut\w+|chey\w*|cheyy\w*|kavali|kaavali|[vwh]aada\w*|vada\w*|roj\w+|ganta\w*|ayyi\w*|ayind\w*|ches\w+|mund[uoa]|adugu\w*|rav\w*|ela|tharvatha|nundi|ki|lo|ni|dabbulu|bagu|valla|chest\w+|chirig\w+|pamp\w+|untund\w+|kuda|vunda|undha|chepp\w+|ich\w+|inka|ivva\w+|kaav\w+)\b/.test(
      s,
    )
  )
    return "rom";
  return prior && /^\s*[\d?!. ₹,]+\s*$/.test(s) ? prior : "en";
}
const shift = 19800000,
  day = 86400000;
const istDay = (time: number) => Math.floor((time + shift) / day);
export const istDate = (time = Date.now()) =>
  new Date(time + shift).toISOString().slice(0, 10);
export function beyondMonths(date: string, months: number, now: number) {
  const [y, m, d] = date.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const end = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  target.setUTCDate(Math.min(end, d));
  return istDate(now) > target.toISOString().slice(0, 10);
}
export function parseFacts(
  text: string,
  waiting: string | undefined,
  now: number,
): Facts {
  const s = text
    .replace(/[౦-౯]/g, (c) => String(c.charCodeAt(0) - 0x0c66))
    .replace(/(\d),(\d)/g, "$1$2")
    .replace(/[’]/g, "'");
  const f: Facts = {};
  const dt = s.match(
    /\b(20\d\d-\d\d-\d\d)(?:[ t](\d{1,2}):(\d{2})(?:\s*(am|pm))?)?/,
  );
  if (dt) {
    let hour = Number(dt[2] || 0);
    if (dt[4]) hour = (hour % 12) + (dt[4] === "pm" ? 12 : 0);
    const t = Date.parse(
      dt[1] +
        "T" +
        String(hour).padStart(2, "0") +
        ":" +
        (dt[3] || "00") +
        ":00+05:30",
    );
    if (Number.isFinite(t) && t <= now && istDate(t) === dt[1]) {
      f.date = dt[1];
      f.days = istDay(now) - istDay(t);
      if (dt[2]) f.hours = (now - t) / 3600000;
    }
  }
  if (
    /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|okka|rendu|moodu|nalugu|aidu|aaru|edu|enimidi)\s+(?:days?|rojulu)\b/.test(
      s,
    )
  ) {
    const nums: Record<string, number> = {
      one: 1,
      two: 2,
      three: 3,
      four: 4,
      five: 5,
      six: 6,
      seven: 7,
      eight: 8,
      nine: 9,
      ten: 10,
      okka: 1,
      rendu: 2,
      moodu: 3,
      nalugu: 4,
      aidu: 5,
      aaru: 6,
      edu: 7,
      enimidi: 8,
    };
    f.days = nums[s.match(/(\w+)\s+(?:days?|rojulu)\b/)![1]];
  }
  const d = s.match(
    /(?:\bday\s*#?\s*|రోజు\s*)(\d+)|(\d+)\s*(?:calendar )?(?:days?\b|roj\w*|రోజు|వ రోజు)/,
  );
  const h = s.match(
    /(\d+(?:\.\d+)?)\s*(?:h(?:ours?|rs?)?\b|ganta\w*|గంట)|(?:hour)\s*(\d+)/,
  );
  const m = s.match(/(\d+)\s*(?:months?|nela\w*|నెల)/);
  if (d) f.days = Number(d[1] || d[2]);
  if (h) f.hours = Number(h[1] || h[2]);
  if (m) f.months = Number(m[1]);
  if (/yesterday|ninna|నిన్న/.test(s)) f.days = 1;
  else if (/today|ivala|eeroju|ఈ రోజు|ఈరోజు/.test(s)) f.days = 0;
  const sub = s.match(
    /(?:₹|inr\b|rs\.?\s*|(?:subtotal|cart|total|order value)(?:\s+(?:of|is))?\s*[:=]?)\s*(\d{1,7}(?:\.\d{1,2})?)|(\d{1,7}(?:\.\d{1,2})?)\s*(?:rupees|rs\b|రూపాయ)/,
  );
  if (sub) f.subtotal = Number(sub[1] || sub[2]);
  const bare = s.match(/^\s*(\d+(?:\.\d+)?)\s*[.?!]?\s*$/);
  if (bare && ["days", "hours", "subtotal"].includes(waiting || ""))
    f[waiting as "days" | "hours" | "subtotal"] = Number(bare[1]);
  const yes = /^(yes|yep|yeah|avunu|అవును|both)(?:\s|[.!,]|$)/.test(s);
  const no = /^(no|nope|ledu|కాదు|లేదు)(?:\s|[.!,]|$)/.test(s);
  if (yes && waiting === "check") {
    f.unused = true;
    f.tags = true;
  }
  if ((yes || no) && waiting === "sent") f.sent = yes;
  if ((yes || no) && waiting === "use") f.unused = yes;
  if ((yes || no) && waiting === "tag") f.tags = yes;
  if (
    /haven.t worn|haven.t (?:even )?used|never opened|unused|not used|haven't used|didn't use|never (?:used|worn|opened)|unworn|not worn|va?adaled|va?adale|va?adakunda|use cheyale|వాడలేదు|వాడలే|వాడకుండా/.test(
      s,
    )
  )
    f.unused = true;
  else if (
    /tried it on|carried it|took it to|\bused\b|\bwore\b|\bworn\b|been using|already use|va?adaanu|va?adanu|va?adina|వాడాను|వాడిన|use chesa/.test(
      s,
    )
  )
    f.unused = false;
  if (
    /untagged|no (?:original )?tags?|without (?:the )?(?:original )?tags?|(?:lost|removed|cut off|took off|missing|detached).{0,20}tags?|tags?.{0,15}(?:missing|torn|off|gone|not attached|levu|ledu|removed|detached|tees)|ట్యాగ్.{0,10}(?:లేవు|తీసి|లేదు)/.test(
      s,
    )
  )
    f.tags = false;
  else if (
    /\btagged\b|with (?:the |all )?(?:original )?tags?|tags?.{0,22}(?:attached|intact|still on|present|on\b|unn|alage)|has tags|ట్యాగ్.{0,15}(?:ఉన్న|అలాగే)/.test(
      s,
    )
  )
    f.tags = true;
  if (
    /not (?:been )?(?:dispatched|shipped|sent)|hasn't (?:been )?(?:dispatched|shipped)|before (?:dispatch|shipping)|yet to (?:ship|dispatch)|dispatch (?:avva|kale)|పంపలేదు/.test(
      s,
    )
  )
    f.sent = false;
  else if (
    /dispatched|shipped|already sent|out for delivery|in transit|after dispatch|dispatch (?:ayi|ai|ches)|పంపారు|పంపిన|డిస్పాచ్ అయి/.test(
      s,
    )
  )
    f.sent = true;
  return f;
}
// Keep payment data and other personal identifiers out of the chat provider and ticket table.
export function personal(text: string) {
  const withoutDates = text.replace(/\b20\d{2}-\d{2}-\d{2}\b/g, "[date]");
  return /నా పేరు|పాస్‌వర్డ్|ఓటీపీ|@|(?:\d[ .-]?){9,}|\b(?:otp|password|cvv|upi id|passcode|pin|card number|aadhaar|phone is|address is|my name is)(?:\b|\s|:)|https?:\/\/|www\./i.test(
    withoutDates,
  );
}
export function copy(lang: Lang, key: string) {
  const entries: Record<string, [string, string, string]> = {
    unknown: [
      "I can’t confirm that from our published information. You can ask for a review using the demo support form.",
      "Maa policies lo deeniki samacharam ledu. Demo support form lo review adagachu.",
      "ప్రచురించిన సమాచారంతో ఇది నిర్ధారించలేను. డెమో సహాయ ఫారమ్‌లో సమీక్ష కోరవచ్చు.",
    ],
    unrelated: [
      "I can help with Vennora bags, shipping, returns and support. What would you like to know about them?",
      "Vennora bags, delivery, returns, support gurinchi cheppagalanu. Meeku em teliyali?",
      "వెన్నోరా బ్యాగులు, డెలివరీ, రిటర్న్‌లు, సహాయం గురించి చెప్పగలను. మీకు ఏం తెలుసుకోవాలి?",
    ],
    privacy: [
      "Please leave out personal details, passwords, OTPs and payment information. Ask using a fictional example.",
      "Personal details, passwords, OTPlu, payment vivaralu pampakandi. Oka demo example tho adagandi.",
      "వ్యక్తిగత వివరాలు, పాస్‌వర్డ్‌లు, ఓటీపీలు, చెల్లింపు సమాచారం పంపకండి. కల్పిత ఉదాహరణతో అడగండి.",
    ],
    tracking: [
      "I can’t access or change orders. You can check the published rules or use the demo support form.",
      "Orders choodalenu, maarchalenu. Rules choodandi leda demo support form vaadandi.",
      "ఆర్డర్ వివరాలు చూడలేను, మార్చలేను. నిబంధనలు చూడండి లేదా డెమో సహాయ ఫారమ్ వాడండి.",
    ],
    choose: [
      "Which item do you mean?",
      "E item gurinchi aduguthunnaru?",
      "ఏ వస్తువు గురించి అడుగుతున్నారు?",
    ],
    askWhich: [
      "Was it used, or were the tags removed?",
      "Bag vaadara, leka tags teesara?",
      "బ్యాగ్ వాడారా లేదా ట్యాగ్‌లు తీసేశారా?",
    ],
    clarify: [
      "Please give the delivery date or elapsed time again, using just one value.",
      "Delivery date leda enni rojulaindo okate vivaram cheppandi.",
      "ఒకే డెలివరీ తేదీ లేదా గడిచిన సమయం చెప్పండి.",
    ],
    price: ["The price is", "Dhara", "ధర"],
    options: [
      "Our collection includes",
      "Maa collection lo unnavi",
      "మా ఉత్పత్తులు",
    ],
  };
  return entries[key][lang === "en" ? 0 : lang === "rom" ? 1 : 2];
}
