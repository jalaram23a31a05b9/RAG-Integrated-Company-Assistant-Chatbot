import { personal } from "./language.ts";
import type {
  Policy,
  Lang,
  Catalogue,
  Database,
  Product,
  Company,
} from "./types.ts";
export function hydrate(row: any): Policy {
  return {
    ...row,
    conditions: JSON.parse(row.conditions),
    wording: JSON.parse(row.wording),
  };
}
export async function getCatalogue(db: Database): Promise<Catalogue> {
  const [rules, items, biz] = await Promise.all([
    db.prepare("SELECT * FROM visible_policies ORDER BY id").all(),
    db.prepare("SELECT * FROM products ORDER BY rowid").all(),
    db.prepare("SELECT * FROM company WHERE id=?").bind("ABOUT").first(),
  ]);
  if (!biz || !items.results.length) throw Error("No active catalogue");
  return {
    policies: rules.results.map(hydrate),
    products: items.results.map(
      (r: any): Product => ({ ...r, specs: JSON.parse(r.specs) }),
    ),
    company: { ...biz, wording: JSON.parse(biz.wording) } as Company,
  };
}
const hour = (n: number) => String(n % 12 || 12) + (n < 12 ? " AM" : " PM");
export function phrase(rule: Policy, key = "body", lang: Lang = "en") {
  const fields: Record<string, unknown> = {
    ...rule.conditions,
    startTime: hour(Number(rule.conditions.start)),
    endTime: hour(Number(rule.conditions.end)),
  };
  const line = rule.wording[key];
  return (line[lang] || line.en).replace(/\{(\w+)\}/g, (_s, k) =>
    String(fields[k]),
  );
}
export function publicRule(r: Policy) {
  const { id, title, version, effective } = r;
  return {
    id,
    title,
    version,
    effective,
    question: phrase(r, "question"),
    body: phrase(r),
    rom: phrase(r, "body", "rom"),
    te: phrase(r, "body", "te"),
  };
}
// Free-text policies cannot set rule conditions or introduce template variables.
export function customPolicy(input: any) {
  const clean = (v: unknown, max: number) => {
    if (
      typeof v !== "string" ||
      v.length > max ||
      /[<>{}]|\bcredit card\b/i.test(v) ||
      personal(v)
    )
      return null;
    return v.trim();
  };
  const title = clean(input.title, 65);
  const terms = clean(input.keywords ?? "", 500);
  if (!title || !/[\p{L}\p{N}]/u.test(title) || terms === null) return null;
  const keywords = [
    ...new Set(
      terms
        .toLowerCase()
        .normalize("NFC")
        .split(/[,|]/)
        .map((k) => k.trim().replace(/\s+/g, " "))
        .filter(Boolean),
    ),
  ];
  if (
    keywords.length > 25 ||
    keywords.some((k) => k.length > 80 || !/[\p{L}\p{N}]/u.test(k))
  )
    return null;
  const body = input.wording?.body;
  const en = clean(body?.en, 520),
    te = clean(body?.te ?? "", 520),
    rom = clean(body?.rom ?? "", 520);
  const question = clean(input.wording?.question?.en ?? "", 160);
  if (!en || te === null || rom === null || question === null) return null;
  return {
    title,
    keywords: keywords.join("|"),
    conditions: {},
    wording: {
      question: { en: question || title, te: "", rom: "" },
      body: { en, te, rom },
    },
  };
}
export const cleanPolicy = (r: Policy, base: Policy) => {
  if (
    !r ||
    !base ||
    !r.conditions ||
    !r.wording ||
    typeof r.title !== "string" ||
    !r.title.trim() ||
    r.title.length > 65 ||
    /[<>{}@]|https?:/i.test(r.title)
  )
    return false;
  const sameKeys = (a: object, b: object) =>
    a &&
    typeof a === "object" &&
    !Array.isArray(a) &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(b).every((k) => Object.hasOwn(a, k));
  if (
    !sameKeys(r.conditions, base.conditions) ||
    !sameKeys(r.wording, base.wording)
  )
    return false;
  for (const [k, v] of Object.entries(base.conditions)) {
    const field = r.conditions[k];
    if (typeof v === "number") {
      const upper =
        k === "end"
          ? 24
          : k === "start"
            ? 23
            : ["minimum", "fee"].includes(k)
              ? 100000
              : 730;
      if (
        typeof field !== "number" ||
        !Number.isInteger(field) ||
        field < (["start", "fee"].includes(k) ? 0 : 1) ||
        field > upper
      )
        return false;
    } else if (field !== v) return false;
  }
  const c = r.conditions;
  if (c.minDays > c.maxDays || c.start >= c.end) return false;
  const fields = (s: string) =>
    s
      .match(/\{\w+\}/g)
      ?.sort()
      .join(" ") || "";
  for (const key of Object.keys(base.wording)) {
    const line = r.wording[key];
    if (!line || !sameKeys(line, base.wording[key])) return false;
    for (const lang of ["en", "te", "rom"] as const) {
      const v = line[lang];
      if (
        typeof v !== "string" ||
        !v.trim() ||
        v.length > 520 ||
        /[<>@]|https?:|www\.|\b(?:OTP|password|credit card)\b/i.test(v) ||
        fields(v) !== fields(base.wording[key][lang])
      )
        return false;
      // Keep all variable numbers in the structured fields.
      if (
        (v.match(/\d+/g) || []).join() !==
        (base.wording[key][lang].match(/\d+/g) || []).join()
      )
        return false;
    }
  }
  return true;
};
