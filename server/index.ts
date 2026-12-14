import type { Database, Env, Policy } from "./types.ts";
import {
  getCatalogue,
  hydrate,
  cleanPolicy,
  customPolicy,
  publicRule,
} from "./records.ts";
import { personal, istDate } from "./language.ts";
import { answer } from "./chat.ts";

function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}
class Problem extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
const fail = (status: number, message: string): never => {
  throw new Problem(status, message);
};
const encoder = new TextEncoder();
async function digest(value: string) {
  const b = new Uint8Array(
    await crypto.subtle.digest("SHA-256", encoder.encode(value)),
  );
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
const uid = () => crypto.randomUUID().replaceAll("-", "");
async function equal(a: string, b: string) {
  const [left, right] = await Promise.all([digest(a), digest(b)]);
  let delta = 0;
  for (let i = 0; i < left.length; i++)
    delta |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return delta === 0;
}
async function quota(db: Database, key: string, max: number, period = 60) {
  const expiry = (Math.floor(Date.now() / 1000 / period) + 1) * period;
  const row = await db
    .prepare(
      "INSERT INTO rate_limits(bucket,hits,until_ts) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits",
    )
    .bind(key + ":" + expiry, expiry)
    .first();
  return row?.hits <= max;
}
async function body(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return fail(415, "Send JSON.");
  if (+(request.headers.get("content-length") || 0) > 26000)
    return fail(413, "Request too large.");
  const reader = request.body?.getReader();
  if (!reader) return fail(400, "JSON body required.");
  let bytes = 0,
    s = "";
  const decoder = new TextDecoder();
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    bytes += chunk.value.length;
    if (bytes > 26000) {
      await reader.cancel();
      return fail(413, "Request too large.");
    }
    s += decoder.decode(chunk.value, { stream: true });
  }
  let v;
  try {
    v = JSON.parse(s + decoder.decode());
  } catch {
    return fail(400, "Invalid JSON.");
  }
  if (!v || typeof v !== "object" || Array.isArray(v))
    return fail(400, "Use an object.");
  return v;
}
const field = (v: unknown, n: number, min = 1) =>
  typeof v === "string" && v.trim().length >= min && v.length <= n
    ? v.trim()
    : fail(400, "Please check the length of your input.");
const sessionKey = "vennora_session";
async function handle(req: Request, env: Env) {
  const db = env.DB,
    url = new URL(req.url),
    route = url.pathname.slice(4),
    write = req.method === "POST";
  if (!["GET", "POST"].includes(req.method))
    return fail(405, "Method not allowed.");
  if (
    write &&
    ((req.headers.has("origin") && req.headers.get("origin") !== url.origin) ||
      req.headers.get("sec-fetch-site") === "cross-site")
  )
    return fail(403, "Use this site to submit requests.");
  if (!write && ["/products", "/policies", "/catalogue"].includes(route)) {
    const data = await getCatalogue(db);
    const rules = data.policies.map(publicRule);
    if (route === "/products") return reply(data.products);
    if (route === "/policies") return reply(rules);
    return reply({
      products: data.products,
      policies: rules,
      about: data.company.wording.en,
    });
  }
  const published = route.match(
    /^\/policies\/([A-Z]+-01|POL-[0-9A-F]{8})\/(\d{1,6})$/,
  );
  if (published && !write) {
    const row = await db
      .prepare(
        "SELECT p.* FROM policies p JOIN policy_status s ON s.id=p.id WHERE p.id=? AND p.version=? AND p.state='published' AND p.effective<=? AND s.deleted_at IS NULL",
      )
      .bind(published[1], +published[2], istDate())
      .first();
    return row
      ? reply(publicRule(hydrate(row)))
      : fail(404, "No such published version.");
  }
  const now = Math.floor(Date.now() / 1000);
  const input = write ? await body(req) : {};
  const ip = req.headers.get("CF-Connecting-IP") || "local";
  if (write) {
    const cat =
      route === "/admin/login"
        ? "login"
        : route === "/tickets"
          ? "ticket"
          : route === "/chat"
            ? "chat"
            : "other";
    const cap = { login: 6, ticket: 6, chat: 25, other: 50 }[cat];
    if (
      !(await quota(
        db,
        cat + (await digest(ip + Math.floor(now / 86400))),
        cap,
      ))
    )
      return fail(429, "Too many requests. Please retry in a minute.");
  }
  const incoming = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)vennora_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  let token = incoming || "",
    hash = await digest(token);
  const session = incoming
    ? await db
        .prepare("SELECT * FROM sessions WHERE hash=? AND expires>?")
        .bind(hash, now)
        .first()
    : null;
  if (
    route.startsWith("/admin/") &&
    route !== "/admin/login" &&
    !(session?.admin_until > now && env.ADMIN_SECRET)
  )
    return fail(401, "Administrator sign-in required.");
  if (!session && !write)
    return route === "/tickets"
      ? reply([])
      : fail(404, "Not found in this session.");
  const renew = async (admin = false) => {
    token = uid() + uid();
    hash = await digest(token);
    await db
      .prepare("INSERT INTO sessions(hash,expires,admin_until) VALUES (?,?,?)")
      .bind(hash, now + 8 * 3600, admin ? now + 1800 : 0)
      .run();
  };
  if (!session && route !== "/admin/login") await renew();
  const result = (data: unknown, status = 200) => {
    const res = reply(data, status);
    if (token !== incoming)
      res.headers.append(
        "Set-Cookie",
        sessionKey +
          "=" +
          token +
          "; Path=/; HttpOnly; SameSite=Strict" +
          (url.protocol === "https:" ? "; Secure" : ""),
      );
    return res;
  };
  if (write && route === "/admin/login") {
    if (!env.ADMIN_SECRET || env.ADMIN_SECRET.length < 20)
      return fail(
        503,
        "Admin access is locked. Configure ADMIN_SECRET on the Worker.",
      );
    if (!(await equal(field(input.secret, 200), env.ADMIN_SECRET)))
      return fail(401, "Incorrect admin passphrase.");
    const previous = hash;
    await renew(true);
    if (session)
      await db.batch([
        db
          .prepare("UPDATE tickets SET owner=? WHERE owner=?")
          .bind(hash, previous),
        db.prepare("DELETE FROM sessions WHERE hash=?").bind(previous),
      ]);
    return result({ ok: true });
  }
  if (write && route === "/admin/logout") {
    await db
      .prepare("UPDATE sessions SET admin_until=0 WHERE hash=?")
      .bind(hash)
      .run();
    return result({ ok: true });
  }
  if (write && route === "/chat/new") {
    await db
      .prepare("UPDATE sessions SET context=NULL WHERE hash=?")
      .bind(hash)
      .run();
    return result({ ok: true });
  }
  if (write && route === "/chat") {
    const message = field(input.message, 600);
    const data = await getCatalogue(db);
    if (
      input.product != null &&
      !data.products.some((p) => p.id === input.product)
    )
      return fail(400, "Unknown item.");
    // A modest site-level cap sits below the separate account-wide Free plan limit.
    const ai =
      env.AI && !personal(message) && (await quota(db, "model", 120, 86400))
        ? env.AI
        : undefined;
    const prev = session?.context ? JSON.parse(session.context) : {};
    const { context, ...out } = await answer(
      { DB: db, AI: ai, MODEL: env.MODEL, MODEL_TIMEOUT: env.MODEL_TIMEOUT },
      data,
      message,
      prev.last || null,
      input.product,
    );
    const turns = [
      ...(prev.turns || []).slice(-9),
      {
        id: out.turn,
        source: out.sources.map((x) => x.id + ":" + (x.version || 1)).join(","),
      },
    ];
    await db
      .prepare("UPDATE sessions SET context=? WHERE hash=?")
      .bind(JSON.stringify({ last: context, turns }), hash)
      .run();
    // Time-bound storage maintenance. No request or model text is written to D1.
    if (crypto.getRandomValues(new Uint8Array(1))[0] < 5)
      await db.batch([
        db.prepare("DELETE FROM sessions WHERE expires<?").bind(now),
        db.prepare("DELETE FROM rate_limits WHERE until_ts<?").bind(now),
      ]);
    return result(out);
  }
  if (write && route === "/feedback") {
    const item =
      session?.context &&
      JSON.parse(session.context).turns.find((t: any) => t.id === input.turn);
    if (!item || typeof input.helpful !== "boolean")
      return fail(400, "Only recent replies in this chat accept feedback.");
    await db
      .prepare(
        "INSERT INTO feedback(owner,turn,helpful,source) VALUES(?,?,?,?) ON CONFLICT(owner,turn) DO UPDATE SET helpful=excluded.helpful",
      )
      .bind(hash, item.id, +input.helpful, item.source)
      .run();
    return result({ ok: true });
  }
  if (route === "/tickets" && write) {
    if (input.confirmed !== true)
      return fail(400, "Please review the summary and confirm submission.");
    const summary = field(input.summary, 240, 5);
    if (personal(summary))
      return fail(
        400,
        "Remove contact, account and payment details. Use a fictional issue.",
      );
    const ref = "VP-" + uid().slice(0, 12).toUpperCase();
    const ticket = {
      ref,
      summary,
      status: "Open",
      created_at: new Date().toISOString(),
    };
    await db
      .prepare(
        "INSERT INTO tickets(ref,owner,summary,status,created_at) VALUES(?,?,?,?,?)",
      )
      .bind(ref, hash, summary, ticket.status, ticket.created_at)
      .run();
    return result(ticket, 201);
  }
  if (route === "/tickets" && !write)
    return result(
      (
        await db
          .prepare(
            "SELECT ref,summary,status,created_at FROM tickets WHERE owner=? ORDER BY created_at DESC LIMIT 50",
          )
          .bind(hash)
          .all()
      ).results,
    );
  const ticket = route.match(/^\/tickets\/(VP-[A-F0-9]{12})$/);
  if (ticket && !write) {
    const row = await db
      .prepare(
        "SELECT ref,summary,status,created_at FROM tickets WHERE owner=? AND ref=?",
      )
      .bind(hash, ticket[1])
      .first();
    return row ? result(row) : fail(404, "Not found in this session.");
  }
  if (route === "/admin/tickets" && !write)
    return result(
      (
        await db
          .prepare(
            "SELECT ref,summary,status,created_at FROM tickets ORDER BY created_at DESC LIMIT 100",
          )
          .all()
      ).results,
    );
  if (route === "/admin/tickets" && write) {
    if (!["Open", "In review", "Resolved"].includes(input.status))
      return fail(400, "Invalid status.");
    const { meta } = await db
      .prepare("UPDATE tickets SET status=? WHERE ref=?")
      .bind(input.status, field(input.ref, 16))
      .run();
    return meta.changes ? result({ ok: true }) : fail(404, "Ticket not found.");
  }
  if (route === "/admin/policies" && !write)
    return result(
      (
        await db
          .prepare(
            `SELECT p.*,s.revision,s.deleted_at FROM policies p
       JOIN policy_status s ON s.id=p.id ORDER BY p.id, p.version DESC`,
          )
          .all()
      ).results.map(hydrate),
    );

  const conflict = () =>
    fail(
      409,
      "This policy changed. Reload the page and check the latest version.",
    );
  const invalidCustom = () =>
    fail(
      400,
      "Enter a title and policy text. Use up to 25 search terms. Leave out links, braces, contact details and payment information.",
    );
  if (route === "/admin/create" && write) {
    const p = customPolicy(input);
    if (!p) return invalidCustom();
    const id = "POL-" + uid().slice(0, 8).toUpperCase();
    const { meta } = await db
      .prepare(
        `INSERT OR IGNORE INTO policies(id, version, title, effective, state, conditions, wording, keywords)
       VALUES(?,1,?,?,'draft','{}',?,?)`,
      )
      .bind(id, p.title, istDate(), JSON.stringify(p.wording), p.keywords)
      .run();
    return meta.changes
      ? result({ id, version: 1, state: "draft", revision: 1 }, 201)
      : conflict();
  }
  if (
    write &&
    [
      "/admin/draft",
      "/admin/publish",
      "/admin/delete",
      "/admin/restore",
    ].includes(route)
  ) {
    const id = field(input.id, 16);
    const { version, revision } = input;
    if (!Number.isSafeInteger(version) || version < 1)
      return fail(400, "Version required.");
    if (!Number.isSafeInteger(revision) || revision < 0) return conflict();
    // The database checks revision at write time, including edits to the same draft.
    if (route === "/admin/delete" || route === "/admin/restore") {
      const remove = route === "/admin/delete";
      if (input.confirmed !== true)
        return fail(400, "Please confirm the policy change.");
      const { meta } = await db
        .prepare(
          `UPDATE policy_status SET deleted_at=?,revision=revision+1
         WHERE id=? AND revision=? AND deleted_at IS ${remove ? "" : "NOT"} NULL
         AND ?=(SELECT MAX(version) FROM policies WHERE id=?)`,
        )
        .bind(
          remove ? new Date().toISOString() : null,
          id,
          revision,
          version,
          id,
        )
        .run();
      return meta.changes
        ? result({ id, deleted: remove, revision: revision + 1 })
        : conflict();
    }
    if (route === "/admin/publish") {
      const { meta } = await db
        .prepare(
          `UPDATE policies SET state='published',effective=? WHERE id=? AND version=? AND state='draft'
         AND version=COALESCE((SELECT version FROM visible_policies WHERE id=?),0)+1
         AND EXISTS(SELECT 1 FROM policy_status WHERE id=? AND revision=? AND deleted_at IS NULL)`,
        )
        .bind(istDate(), id, version, id, id, revision)
        .run();
      return meta.changes
        ? result({ id, version, state: "published", revision: revision + 1 })
        : conflict();
    }
    const row = await db
      .prepare(
        `SELECT p.* FROM policies p JOIN policy_status s ON s.id=p.id
       WHERE p.id=? AND s.deleted_at IS NULL AND s.revision=? ORDER BY p.version DESC LIMIT 1`,
      )
      .bind(id, revision)
      .first();
    if (!row || version !== row.version) return conflict();
    const base = hydrate(row);
    const custom = id.startsWith("POL-");
    const p = custom
      ? customPolicy(input)
      : cleanPolicy(input as Policy, base)
        ? {
            title: input.title.trim(),
            conditions: input.conditions,
            wording: input.wording,
            keywords: base.keywords,
          }
        : null;
    if (!p)
      return custom
        ? invalidCustom()
        : fail(
            400,
            "Check the numeric limits, wording and variables in all three languages.",
          );
    const next = base.state === "draft" ? version : version + 1;
    const { meta } = await db
      .prepare(
        `INSERT INTO policies(id,title,version,effective,state,conditions,wording,keywords)
       SELECT ?,?,?,?,'draft',?,?,?
       WHERE EXISTS(SELECT 1 FROM policy_status WHERE id=? AND revision=? AND deleted_at IS NULL)
       ON CONFLICT(id,version) DO UPDATE SET conditions=excluded.conditions,wording=excluded.wording,
         title=excluded.title,keywords=excluded.keywords WHERE policies.state='draft'`,
      )
      .bind(
        id,
        p.title,
        next,
        istDate(),
        JSON.stringify(p.conditions),
        JSON.stringify(p.wording),
        p.keywords,
        id,
        revision,
      )
      .run();
    return meta.changes
      ? result({ id, version: next, state: "draft", revision: revision + 1 })
      : conflict();
  }
  return fail(404, "No such API route.");
}
export default {
  async fetch(req: Request, env: Env) {
    try {
      if (!new URL(req.url).pathname.startsWith("/api/"))
        return env.ASSETS
          ? env.ASSETS.fetch(req)
          : reply({ error: "Unknown path." }, 404);
      return await handle(req, env);
    } catch (e) {
      if (e instanceof Problem) return reply({ error: e.message }, e.status);
      return reply(
        { error: "The database is unavailable. Please retry." },
        503,
      );
    }
  },
};
