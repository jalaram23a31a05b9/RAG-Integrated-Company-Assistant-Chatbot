import assert from "node:assert/strict";
const origin = process.argv[2];
if (!origin || !/^https?:\/\/[^/]+\/?$/.test(origin))
  throw Error("Pass your deployed origin as the only argument");
let cookie = "";
async function hit(p, data, status = 200) {
  const res = await fetch(new URL(p, origin), {
    signal: AbortSignal.timeout(30000),
    headers: { cookie, "content-type": "application/json" },
    ...(data ? { method: "POST", body: JSON.stringify(data) } : {}),
  });
  const text = await res.text();
  if (res.headers.has("set-cookie"))
    cookie = res.headers.get("set-cookie").split(";")[0];
  assert.equal(res.status, status, p + " " + text.slice(0, 140));
  console.log(res.status, p);
  if (p.startsWith("/api/")) return JSON.parse(text);
  assert.ok(text.includes('id="root"'));
}
const products = await hit("/api/products");
assert.equal(products.length, 6);
const policies = await hit("/api/policies");
assert.equal(policies.length, 7);
const ret = policies.find((p) => p.id === "RET-01");
assert.match(ret.body, /day 7,/);
assert.equal(ret.version, 1);
console.log("RET-01", ret.version, ret.body);
await Promise.all(
  [
    "/",
    "/about",
    "/products",
    "/help",
    "/policies",
    "/contact",
    "/admin",
    ...products.map((p) => "/products/" + p.id),
  ].map((p) => hit(p)),
);
await hit("/api/admin/policies", undefined, 401);
await hit("/api/chat/new", {});
let used = 0;
for (const [message, id, expected] of [
  [
    "Naa bag 5 rojula mundu vachindi. Return cheyocha?",
    "RET-01",
    /7 rojula.*tags/,
  ],
  ["Avunu, vaadaledu. Tags unnayi.", "RET-01", /inspection/],
  ["Refund eppudu vasthundi?", "REF-01", /approve.*5–7/],
  ["నా రిఫండ్ ఎప్పుడు వస్తుంది?", "REF-01", /ఆమోదించిన తేదీ నుంచి 5–7/],
  ["How much is shipping for a ₹999 cart?", "SHIP-01", /free/],
  ["Do you give student discounts?", undefined, /can’t confirm/],
]) {
  const r = await hit("/api/chat", { message });
  console.log(
    message,
    "=>",
    r.mode,
    r.text,
    r.sources.map((s) => s.href),
  );
  assert.match(r.text, expected);
  assert.equal(r.sources[0]?.id, id);
  if (r.mode === "Workers AI") used++;
}
await hit("/api/chat/new", {});
assert.deepEqual(await hit("/api/tickets"), []);
console.log("Verified AI-assisted answers:", used, "/ 5 supported questions");
if (!used) process.exitCode = 2;
