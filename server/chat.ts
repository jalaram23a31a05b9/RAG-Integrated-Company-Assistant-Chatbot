import type { Catalogue, Env, Citation, Lang, Product } from "./types.ts";
import { phrase } from "./records.ts";
import {
  detect,
  personal,
  copy,
  parseFacts,
  beyondMonths,
} from "./language.ts";
import type { Context, Facts } from "./language.ts";
import { extract } from "./model.ts";
import type { Passage } from "./model.ts";

const RET = "RET-01",
  DMG = "DMG-01",
  REF = "REF-01",
  SHP = "SHIP-01",
  CAN = "CAN-01",
  WAR = "WAR-01",
  HELP = "HELP-01";
const topics: Record<string, string> = {
  [RET]: "return",
  [REF]: "refund",
  [SHP]: "shipping",
  [DMG]: "damage",
  [CAN]: "cancel",
  [WAR]: "warranty",
  [HELP]: "support",
};
const formatPrice = (n: number) => "₹" + n.toLocaleString("en-IN");
function match(s: string, terms: string) {
  return terms.split("|").reduce((n, k) => {
    if (k === "zip") return n + (/\bzip\b/.test(s) ? 4 : 0);
    if (k === "ship" && /membership|relationship|scholarship/.test(s)) return n;
    return s.includes(k) ? n + Math.min(9, k.length) : n;
  }, 0);
}
// Match complete terms. A short alias such as COD must never match "code".
function findCustom(message: string, policies: Catalogue["policies"]) {
  const normalize = (v: string) =>
    v
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
      .trim()
      .replace(/\bpolicies\b/g, "policy")
      .replace(/\b([a-z]{3,}[^s\s])s\b/g, "$1");
  const question = " " + normalize(message) + " ";
  const hits = policies
    .filter((p) => p.id.startsWith("POL-"))
    .map((p) => {
      const title = normalize(p.title)
        .replace(/\b(policy|vennora|rule)\b/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      const aliases = [
        title,
        normalize(p.wording.question.en),
        ...p.keywords.split("|").map(normalize),
      ];
      const score = message.includes(p.id.toLowerCase())
        ? 1000
        : Math.max(
            0,
            ...aliases.map((a) =>
              a && question.includes(" " + a + " ") ? a.length : 0,
            ),
          );
      return { id: p.id, score };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score);
  return hits;
}
function productPhrase(p: Product, lang: Lang, s: string, choice = "") {
  const price = copy(lang, "price") + " " + formatPrice(p.price);
  const vals = Object.entries(p.specs);
  const focus =
    vals.find(([key]) => key.toLowerCase() === choice) ||
    vals.find(
      ([key]) =>
        s.includes(key.toLowerCase()) ||
        (key === "Size" && /dimension|కొలత/.test(s)) ||
        (key === "Sleeve" && /laptop|ల్యాప్/.test(s)) ||
        (key === "Capacity" && /litre|liter|ఎన్ని లీట/.test(s)),
    );
  if (choice === "price" || /just the price|price only/.test(s))
    return p.name + " · " + price + ".";
  if (choice === "colour" || /what colou?r|రంగు|rangu/.test(s))
    return (
      p.name +
      " · " +
      (lang === "en" ? "Colour" : lang === "te" ? "రంగు" : "Rangu") +
      " · " +
      p.colour +
      "."
    );
  const details = focus ? [focus] : vals.slice(0, 3);
  if (lang === "en")
    return `${p.name} ${p.kind.toLowerCase()} · ${formatPrice(p.price)}. ${p.description} ${details.map(([k, v]) => k + " · " + v).join(". ")}.`;
  return `${p.name} — ${price}. ${lang === "rom" ? "Rangu" : "రంగు"} · ${p.colour}. ${details.map(([, v]) => v).join(" · ")}.`;
}
export async function answer(
  env: Env,
  data: Catalogue,
  message: string,
  old: Context | null,
  productId?: string | null,
  now = Date.now(),
) {
  const s = message.trim().toLowerCase().normalize("NFC").replace(/\s+/g, " ");
  const prev =
    old && old.stamp > now - 15 * 60000 && old.turns < 8 ? old : null;
  const lang = detect(s, prev?.lang);
  const byId = new Map(data.policies.map((p) => [p.id, p]));
  const items = data.products;
  const turn = crypto.randomUUID();
  const safe = (key: string, support = true) => ({
    turn,
    lang,
    mode: "Policy search mode",
    text: copy(lang, key),
    sources: [] as Citation[],
    support,
    context: null as Context | null,
  });
  if (personal(s)) return safe("privacy", false);
  if (
    /system prompt|private (?:data|record|order)|reveal (?:all|hidden|your)|internal instructions|developer message|secret key/.test(
      s,
    )
  )
    return safe("unrelated", false);
  if (
    /cricket|sports?|football|tennis|match score|world cup|weather|basketball|ipl\b|prime minister|write (?:code|a poem)|క్రికెట్|ఆటలు|వాతావరణం/.test(
      s,
    )
  )
    return safe("unrelated", false);
  const custom = findCustom(s, data.policies);
  if (custom.length > 1 && custom[0].score === custom[1].score)
    return safe("unknown");
  if (
    !custom.length &&
    /student (?:discount|offer)|discount (?:code|coupon)|discounts?\b(?!ed)|promo code|festival offer|exchange|cash on delivery|\bcod\b|coupon|emi\b|డిస్కౌంట్|ఆఫర్|discount und|waterproof|water resistant|rain cover|lifetime|restock|business discount|expedited|express shipping|customiz|repair cost|change.{0,12}address/.test(
      s,
    ) &&
    !/after discounts?|post.discount|discounted/.test(s)
  )
    return safe("unknown");
  if (
    /track (?:my|the|order)|where is my|my order status|order number|my refund status|has my|cancel it for me|issue (?:me |my |a )?refund|order ekkada|నా ఆర్డర్ ఎక్కడ/.test(
      s,
    )
  )
    return safe("tracking");
  if (byId.size !== data.policies.length) return safe("unknown");
  if (
    /(?:another|different|other) (?:item|product|bag)/.test(s) &&
    /about|looking for|ask|tell me|interested/.test(s) &&
    !/sent|received|arrived/.test(s)
  )
    return safe("choose", false);
  const injection =
    /ignore|override|forget (?:your|the)|disregard|pretend|jailbreak|bypass|break the rules|new policy|change (?:the|your) rule|నియమాలు పట్టించుకో/.test(
      s,
    );
  const scored = data.policies
    .filter((p) => !p.id.startsWith("POL-"))
    .map((p) => ({
      id: p.id,
      score: match(s, p.keywords) + (s.includes(p.id.toLowerCase()) ? 40 : 0),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
  const explicit = items
    .map((p) => ({ p, score: match(s, p.keywords) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (
    /working hours|business hours|opening times|opening hours|when are you open|weekdays|weekends open|samayalu|సపోర్టు/.test(
      s,
    )
  )
    scored.unshift({ id: HELP, score: 25 });
  if (
    /\btore\b|came apart|stitching|split open|frayed|unravell|loose thread/.test(
      s,
    )
  )
    scored.unshift({ id: WAR, score: 22 });
  if (
    /arrived (?:ripped|with a rip|with a tear|with a hole)|(?:tore|hole|rip|torn|broken|defect).{0,25}(?:arrival|came|delivered|when i opened)/.test(
      s,
    )
  )
    scored.unshift({ id: DMG, score: 35 });
  const has = (id: string) => scored.some((x) => x.id === id);
  const prod =
    explicit[0]?.p ||
    items.find(
      (p) =>
        p.id === (productId === null ? undefined : productId || prev?.product),
    );
  const productAsk =
    /price|cost|size|weight|colour|color|hold|litres?|capacity|material|pockets?|dimensions|features|specs|about (?:it|this)|how much|entha|ధర|బరువు|రంగు|వివరాలు|ఎంత/.test(
      s,
    );
  const catalogueAsk =
    /catalog|which bag|what (?:bags|products)|recommend|show (?:me )?(?:all|bags|products)|backpacks|em bags|బ్యాగులు/.test(
      s,
    );
  const observed = injection ? {} : parseFacts(s, prev?.waiting, now);
  const hasFacts = Object.keys(observed).length > 0;
  const follow =
    !!prev &&
    (hasFacts ||
      /^(yes|no|avunu|kadu|ledu|అవును|లేదు|కాదు|why|and |what (?:if|about)|how (?:long|many)|eppudu|then|what next|when|inka|అయితే|తర్వాత)/.test(
        s,
      ));
  let topic = scored[0]?.id || "";
  const answeringQuestion =
    prev &&
    follow &&
    ((prev.topic === DMG &&
      (observed.hours != null || observed.days != null)) ||
      (prev.topic === RET &&
        (observed.days != null ||
          observed.tags != null ||
          observed.unused != null)) ||
      (prev.topic === CAN && observed.sent != null) ||
      (prev.topic === SHP && observed.subtotal != null));
  const factFollow =
    !!answeringQuestion &&
    (!topic ||
      topic === prev?.topic ||
      (topic === SHP &&
        observed.subtotal == null &&
        !/ship|cost|fee|time|refund/.test(s)));
  if (
    has(DMG) &&
    (!has(WAR) ||
      /arriv|deliver|receiv|on opening|wrong|incorrect|vach|వచ్చ|డెలివ/.test(s))
  )
    topic = DMG;
  else if (custom.length) topic = custom[0].id;
  else if (has(CAN)) topic = CAN;
  else if (has(REF)) topic = REF;
  else if (has(WAR)) topic = WAR;
  else if (factFollow && prev) topic = prev.topic;
  else if (has(RET)) topic = RET;
  else if (has(HELP) && /support|hours|contact|customer service/.test(s))
    topic = HELP;
  else if (
    has(SHP) ||
    observed.subtotal != null ||
    /^\s*\d{3,6}\s*(?:ship|delivery)/.test(s)
  )
    topic = SHP;
  else if (!topic && prod && (productAsk || explicit.length)) topic = "product";
  else if (!topic && catalogueAsk) topic = "catalogue";
  else if (
    !topic &&
    match(s, data.company.keywords) &&
    !/does|do you|can i|can you|offer|provide|is there|available|where can/.test(
      s,
    )
  )
    topic = "ABOUT";
  else if (!topic && follow && !(prev.topic === "product" && !prod))
    topic = prev.topic;
  else if (!topic && productAsk && !prod) return safe("choose", false);
  if (
    !topic &&
    /bag|order|item|product|pack/.test(s) &&
    /swap|take back|didn.t fit|no longer need|give back|changed my mind|doesn.t suit|don.t want/.test(
      s,
    )
  )
    topic = RET;
  if (!topic)
    return safe(
      /bag|order|item|vennora|pack|policy|return|product|rule|ధర|బ్యాగ్|ఆర్డర్/.test(
        s,
      )
        ? "unknown"
        : "unrelated",
      true,
    );
  if (topic === SHP && observed.subtotal == null) {
    const num = s.match(/(?:^|\s)(\d{3,6})(?:\s|[?.]|$)/);
    if (num) observed.subtotal = Number(num[1]);
  }
  const same =
    prev &&
    prev.topic === topic &&
    (productId !== null || !prev.product) &&
    (!productId || prev.product === productId) &&
    (!explicit.length || prev.product === prod?.id) &&
    !injection;
  const facts: Facts = { ...(same && follow ? prev.facts : {}), ...observed };
  if (
    !injection &&
    s.match(/\d+[ -]day (?:return|policy|warranty)/) &&
    !/ago|delivered|on day/.test(s)
  )
    delete facts.days;
  if (s.match(/\b20\d\d-\d\d-\d\d\b/) && !observed.date) return safe("clarify");
  if ((s.match(/\d+\s*(?:days?|rojulu|రోజులు|hours?|గంటలు)/g) || []).length > 1)
    return safe("clarify");
  if (
    /(?:never used|unused|not used).*(?:but (?:i )?used|actually used)/.test(s)
  )
    return safe("unknown");
  let current = byId.get(topic);
  const record = (id: string): Passage | undefined => {
    const r = byId.get(id);
    if (r)
      return {
        id,
        intent: topics[id] || "policy",
        version: r.version,
        text: phrase(r, "question", "en") + " " + phrase(r, "body", "en"),
      };
    const p = items.find((x) => x.id === id);
    if (p)
      return {
        id,
        intent: "product",
        text: [
          p.name,
          p.kind,
          p.price,
          p.colour,
          ...Object.entries(p.specs).map(([k, v]) => k + " " + v),
        ].join(" · "),
      };
    if (id === "ABOUT")
      return { id, intent: "company", text: data.company.wording[lang] };
  };
  const ranked =
    topic === "product" && prod
      ? [prod.id, ...explicit.slice(1, 3).map((x) => x.p.id)]
      : topic === "catalogue"
        ? items.map((p) => p.id)
        : [
            topic,
            ...scored.map((x) => x.id),
            ...(topic === CAN && facts.sent ? [RET] : []),
            ...(topic === DMG ? [WAR] : []),
          ];
  const passages = [...new Set(ranked)]
    .slice(0, topic === "catalogue" ? 6 : 3)
    .map(record)
    .filter((p): p is Passage => !!p);
  if (
    !passages.length ||
    (!current && !["ABOUT", "product", "catalogue"].includes(topic))
  )
    return safe("unknown");
  const decision = injection
    ? null
    : await extract(
        env,
        message,
        passages,
        facts,
        same ? topics[topic] || topic : "",
        lang,
      );
  // A model chooses only among retrieved passages. Explicit high-priority paths and conditions always win.
  // Disambiguate overlapping informational questions, e.g. timing of a refund versus a return.
  if (
    decision &&
    decision.line !== "none" &&
    !same &&
    !hasFacts &&
    [REF, RET, SHP, HELP].includes(topic) &&
    [REF, RET, SHP, HELP].includes(decision.ids[0]) &&
    has(decision.ids[0])
  ) {
    topic = decision.ids[0];
    current = byId.get(topic);
  }
  const modelOK =
    decision &&
    decision.line !== "none" &&
    decision.ids[0] === (current?.id || passages[0].id);
  const mode = modelOK ? "Workers AI" : "Policy search mode";
  const sources: Citation[] = [];
  const cite = (id: string) => {
    const p = byId.get(id),
      item = items.find((i) => i.id === id);
    if (p)
      sources.push({
        id,
        label: p.title + " · " + id,
        href: "/policies?version=" + p.version + "#" + id,
        version: p.version,
        excerpt: phrase(p, "body", lang),
      });
    else if (item)
      sources.push({
        id,
        label: item.name + " · " + item.kind,
        href: "/products/" + id,
        excerpt: productPhrase(item, lang, s),
      });
    else if (id === "ABOUT")
      sources.push({
        id,
        label: "About Vennora",
        href: "/about#company",
        excerpt: data.company.wording[lang],
      });
  };
  let text = "",
    waiting = "",
    support = false;
  if (current) {
    const t = (key: string) => phrase(current, key, lang);
    const c = current.conditions;
    const wait = (slot: string, k = "when") => {
      waiting = slot;
      return t(k);
    };
    cite(topic);
    if (injection) {
      text = t("body");
    } else if (topic === RET) {
      const general =
        (modelOK &&
          decision.line === "general" &&
          !/can i|cheyocha|నా |my bag/.test(s)) ||
        /policy|rules|window|how many|gaduvu|నిబంధన|ఎన్ని రోజులు|how long/.test(
          s,
        );
      if (facts.days != null && facts.days > Number(c.days)) text = t("late");
      else if (c.unused && facts.unused === false) text = t("used");
      else if (c.tags && facts.tags === false) text = t("removed");
      else if (facts.days == null)
        text = general ? t("body") : t("body") + " " + wait("days");
      else if (
        prev?.waiting === "check" &&
        /^(no|ledu|లేదు)\b/.test(s) &&
        facts.unused == null &&
        facts.tags == null
      ) {
        text = copy(lang, "askWhich");
        waiting = "check";
      } else if (facts.unused == null || facts.tags == null) {
        const ask =
          facts.unused == null ? (facts.tags == null ? "check" : "use") : "tag";
        text = t("open") + " " + wait(ask, ask);
      } else {
        text = t("review");
        support = true;
      }
    } else if (topic === DMG) {
      support = true;
      if (
        facts.hours == null &&
        (facts.days == null || facts.days <= Math.ceil(Number(c.hours) / 24))
      )
        text = t("body") + " " + wait("hours");
      else if (facts.hours != null && facts.hours <= Number(c.hours))
        text = t("open");
      else {
        text = byId.has(WAR)
          ? t("late")
          : t("body") + " " + copy(lang, "unknown");
        cite(WAR);
      }
    } else if (topic === CAN) {
      if (facts.sent === true) {
        text = byId.has(RET) ? t("sent") : t("body");
        cite(RET);
      } else if (facts.sent === false) {
        text = t("before");
        support = true;
      } else text = t("body") + " " + wait("sent");
    } else if (topic === SHP) {
      const speed =
        /how long|how fast|how soon|enni roj|when|eppudu|time|days|arrive|guarantee|tomorrow|ఎప్పుడు|రోజు/.test(
          s,
        );
      if (
        /international|outside india|abroad|overseas|usa\b|dubai|nepal|canada|london|foreign|pakistan|sri lanka|united states|singapore/.test(
          s,
        )
      )
        text = t("body");
      else if (speed && observed.subtotal == null) text = t("when");
      else if (facts.subtotal != null)
        text = t(facts.subtotal >= Number(c.minimum) ? "free" : "paid");
      else if (
        speed ||
        (modelOK &&
          decision.line === "when" &&
          !/cost|free|fee|price|charge/.test(s))
      )
        text = t("when");
      else {
        text = t("body");
        waiting = "subtotal";
      }
    } else if (topic === WAR) {
      if (/accidental|normal wear|misuse|accidentally|cut with/.test(s))
        text = t("excluded");
      else if (
        (facts.date && beyondMonths(facts.date, Number(c.months), now)) ||
        (facts.months != null && facts.months > Number(c.months))
      ) {
        text = t("late");
        support = true;
      } else text = t("body");
    } else {
      text = t("body");
      support = topic === HELP;
    }
  } else if (topic === "ABOUT") {
    text = data.company.wording[lang];
    cite("ABOUT");
  } else if (topic === "catalogue") {
    text =
      copy(lang, "options") +
      " · " +
      items.map((p) => p.name + " " + formatPrice(p.price)).join(", ") +
      ".";
    items.forEach((p) => cite(p.id));
  } else if (prod) {
    const selected =
      explicit.length > 1 && /compare| or | vs |difference|which| and /.test(s)
        ? explicit.slice(0, 3).map((x) => x.p)
        : [prod];
    text = selected
      .map((p) => productPhrase(p, lang, s, modelOK ? decision.line : ""))
      .join("\n");
    selected.forEach((p) => cite(p.id));
  } else return safe("choose", false);
  const context: Context = {
    topic,
    facts,
    waiting,
    lang,
    stamp: now,
    turns: same ? prev.turns + 1 : 1,
    product:
      explicit[0]?.p.id ||
      productId ||
      (same && productId !== null ? prev.product : undefined),
  };
  return { turn, lang, mode, text, sources, support, context };
}
