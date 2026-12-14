# RAG Integrated Company Assistant Chatbot

**[Live demo](https://vennora-packs.jalaram20072005.workers.dev) · [View the presentation](docs/Presentation.md) · [Workflow](docs/workflow.svg) · [Downloadable files](#powerpoint-and-pdf) · [Test results](docs/evidence) · [Telugu demo script](docs/Telugu_Demo.txt)**

Tara answers customer questions for **Vennora Packs**, a fictional backpack shop in Hyderabad. Customers can ask in English, Telugu script or Romanized Telugu. Every policy answer links to the exact rule and version that Tara used.

![Vennora backpack in the Western Ghats at sunset](https://vennora-packs.jalaram20072005.workers.dev/images/ghats.webp)

## How retrieval-augmented generation works here

A Cloudflare Worker retrieves published policies and product facts from D1 using multilingual keyword matching, the selected product and recent conversation context. Workers AI returns a structured response that identifies the relevant source and an approved answer. The server validates the selection, calculates eligibility and fills in the approved wording. If inference fails or the question falls outside the available evidence, Tara switches to policy search or offers a support review.

The retrieval step uses keyword ranking and conversation context. It requires no embedding service or vector database. The storefront uses React, TypeScript and Vite.

> **Customer** · Naa bag 5 rojula mundu vachindi. Return cheyocha?<br>
> **Tara** · Meeru inka 7 rojula return gaduvulone unnaru. Bag vaadakunda, original tags alage unnaya?<br>
> **Customer** · Avunu, vaadaledu. Tags unnayi.<br>
> **Tara** · Meeru 7 rojullo return request pettachu. Final approval bag inspection meeda depend avuthundi.<br>
> [Returns · RET-01 · v1](https://vennora-packs.jalaram20072005.workers.dev/policies?version=1#RET-01)

**Policy management** · The administrator can add, edit, publish, delete and restore policies. The automated suite covers 52 cases, including private drafts, old citations, stale edits and the empty catalogue. Policy changes run against an isolated test database. The original release evidence covers 47 tests and 17 live chat cases.

This is a portfolio demo. Browsing and chat require no sign-in. The bag compares prices. The site does not take payments, fulfil orders, send email or operate a real support desk. Use fictional ticket details.

## Try the demo

1. Open **Products**, search for “Metro” and select **Ask Tara about this item**. Ask “How big is the laptop sleeve?”
2. Select **New chat** and send “Naa bag 5 rojula mundu vachindi. Return cheyocha?” Follow with “Avunu, vaadaledu. Tags unnayi.”
3. Click **Returns · RET-01 · v1**. The site opens that section. Reopen Tara and ask “నా రిఫండ్ ఎప్పుడు వస్తుంది?” The refund clock begins after inspection approval.
4. Under **Contact**, select **Create demo ticket**, enter a made-up issue and review it before choosing **Confirm submission**. The reference and status are visible to that session. Do not enter personal details.

See the [editable system workflow](docs/workflow.svg) for the path from a question to a cited answer.

## PowerPoint and PDF

[Read all eight slides on GitHub](docs/Presentation.md). To open the editable PowerPoint or PDF, clone this project or choose **Code → Download ZIP**, extract it and run the following command from the project root with Node.js 24.

```sh
node scripts/assets.mjs
```

The command works offline. It restores `docs/Vennora_Packs.pptx`, `docs/Vennora_Packs.pdf`, `docs/Vennora_Test_Report.pdf`, `docs/workflow.png` and the seven WebP images. The [asset sources](assets) store these files as Base64 text. The script checks each SHA-256 digest before writing a new file and keeps local edits. Both the development server and production build run this step automatically.

## Run locally

Use Node.js 24 or later and npm. This delivery was built with Node 24.24.0 and Wrangler 4.173.1. Run the commands in the repository root.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite, normally [http://127.0.0.1:5173](http://127.0.0.1:5173). The local server creates `.wrangler/local.sqlite` from the schema and repeatable seed. It invokes the same Worker handler via Vite middleware. It deliberately has no remote AI binding. **Policy search mode** is expected locally and needs no account or key. The published Worker uses real inference through `env.AI`.

For local admin testing, copy `.env.example` to `.env`, choose a private random `ADMIN_SECRET` of 20–200 characters, restart the server and open `/admin`. Avoid leading or trailing whitespace. Never prefix a secret with `VITE_`. To start with a fresh local demo, stop Vite and move the local SQLite file to a backup location before starting again.

## Configure admin access for your own deployment

The live demo already has a private administrator sign-in. For your own Worker, follow the deployment instructions below, then set a separate passphrase. There is no default password or shared credential.

1. In [Cloudflare](https://dash.cloudflare.com/), open **Workers & Pages**, select your Worker, then **Settings**.
2. In **Variables and Secrets**, select **Add**. Set type **Secret** and name `ADMIN_SECRET`. Generate a unique random value of 20–200 characters, save it in your password manager and enter it directly in Cloudflare. Select **Deploy**.
3. Open `/admin` on your own Worker and enter the same passphrase. The server rotates the session on login. Sign out when finished. Admin rights expire after 30 minutes.

An authenticated owner using the CLI can also run `npx wrangler secret put ADMIN_SECRET` and enter the value interactively. Keep it out of shared files and shell history. See [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).

Choose **Manage policies** on the Policies page or open [Administration](https://vennora-packs.jalaram20072005.workers.dev/admin). Sign in to manage the policy list.

- **Add policy** requires a title and English answer. You can add an FAQ question, comma-separated search phrases and Telugu or Romanized Telugu translations. Blank translations use the English answer. Tara matches the policy title, FAQ or one of the phrases and cites the approved text. These policies are informational. The seven built-in policies also support conditional decisions.
- **Edit** opens the current rule or its private draft. For built-in rules, use the numerical fields for thresholds and keep the template variables and fixed numbers in each translation.
- **Save draft** keeps changes private. Check the saved text, then choose **Publish**. You can also close the editor and return via **Edit draft**. Reload if another editor changed the same policy.
- **Delete** asks for confirmation. It hides every version from the public site, earlier citation links and future answers. Use **Deleted policies → Restore** to bring back the last published version. Drafts stay private.

The next request uses the latest published version. Open policy and help pages refresh on navigation, on return to the tab and once per minute while visible. Earlier messages stay as written. When a policy is edited, previous citations retain their version.

To reproduce the ten-day example safely, run `npm test` or use only the local admin. Change `RET-01 → days` from 7 to 10. Day 8 stays closed while the draft is private, then becomes eligible for a review after publication when the item is unused and tagged. Keep the public demo at seven days.

## Architecture and decision process

| Component | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/Support.tsx` | Responsive storefront, product search, favourites, demo bag, help, policies, source navigation and tickets |
| `src/Chat.tsx`, `src/Admin.tsx` | Accessible dialog, follow-ups, ratings, retry, version editor and ticket management |
| `server/index.ts` | Worker routing, D1 operations, session and admin checks, JSON validation, rate limits and errors |
| `server/records.ts` | Load active database records, check policy edits and expand approved wording |
| `server/language.ts` | Telugu script and transliteration cues, explicit facts, date arithmetic and safety copy |
| `server/chat.ts` | Database-backed retrieval, ranking, eligibility calculations, follow-ups and citations |
| `server/model.ts` | Workers AI JSON schema, input selection, result validation and timeout |
| `db/catalogue.ts`, `scripts/seed.mjs` | Initial data and generator for `db/seed.sql`, using insert-if-absent statements |
| `migrations/0001_schema.sql` | SQLite schema, indexes and active policy view |
| `migrations/0002_policy_management.sql` | Policy visibility, revision tracking and a view for public reads |

For each turn, Tara reads the small published corpus from D1. Multilingual keyword matches, product context and the previous topic determine a shortlist. Only relevant passages and structured facts accompany the question to the model. The model returns an intent, observed and missing fact keys, matching IDs and an approved answer choice. The server checks schema membership, source IDs and the relationship between the selected intent and the retrieved record. It can use the selection to disambiguate a question or highlight a product field.

The model has no access to database tools, web links, ticket creation or business actions. The server computes the decision from structured fields and inserts values into approved language variants. This limits generated prose to reviewed wording. A damaged or incorrect item takes priority over a standard return. The 48-hour cutoff uses elapsed time. Calendar-day checks use India time, with delivery as day zero. The warranty uses calendar months, clamped to month ends. Exact date input accepts `YYYY-MM-DD` and `YYYY-MM-DD HH:mm` in IST. If elapsed hours are unclear, Tara asks for them.

Invalid results, timeouts, unavailable bindings and quota exhaustion show **Policy search mode**, with a directly relevant excerpt or a link to expand it. Unknown store requests offer demo support. Unrelated topics are redirected. A database failure produces an error with a retry action. A model can misunderstand unusual wording, mixed languages or implied dates. Use explicit facts for close calls.

## Data model and privacy

| D1 record | What persists |
| --- | --- |
| `policies` | Stable ID and version, effective date, publication state, structured conditions, approved wording by language, title and keywords |
| `active_policies` | Latest effective publication for each policy ID |
| `policy_status`, `visible_policies` | Per-policy revision and deletion time, plus current publications excluding deleted records |
| `products` and `company` | Six items with INR prices and specs, plus approved company information |
| `sessions` | Hash of a random session token, expiry, admin timeout, current topic and facts, recent turn IDs and sources |
| `tickets` | Random reference, owner-session hash, confirmed demo summary, status and timestamp |
| `feedback` | Session hash, recent turn ID, helpful flag and source information |
| `rate_limits` | Expiring counters using a hashed network key and a daily AI budget |

The browser holds the visible conversation in React memory while navigating. Reloading removes visible messages. Server context lasts up to eight turns or 15 minutes of inactivity. **New chat** clears it immediately. A browser session lasts up to eight hours. Cookies are HTTP-only, SameSite Strict and Secure over HTTPS. Favourites and bag quantities use local storage. D1 receives no raw conversation history. Individual questions may be processed by Cloudflare Workers AI. Confirmed summaries and ratings remain in D1 for demo review. Session expiry hides ticket lookup from the customer and does not delete the admin record.

Public writes require same-origin JSON in the browser. The Worker checks sizes, types and permissions and binds values in SQL. The interface renders message text through React. The app screens common contact numbers, email addresses, authentication codes and payment identifiers. Free text screening cannot recognize every kind of personal information. Use synthetic examples only. The form accepts no files or payment details.

## API quick reference

All paths use the same origin. POST bodies are JSON. Keep the session cookie between turns. API responses use `Cache-Control: no-store`.

| Method and path | Use |
| --- | --- |
| `GET /api/catalogue` | All public storefront data |
| `GET /api/products`, `GET /api/policies` | Catalogue or current rendered policies and FAQ text |
| `GET /api/policies/RET-01/1` | Published version behind a citation |
| `POST /api/chat` | `{"message":"What is its weight?","product":"metro"}` |
| `POST /api/chat/new` | `{}` clears the current conversation |
| `POST /api/feedback` | `{"turn":"<returned turn>","helpful":true}` |
| `POST /api/tickets` | A user-confirmed fictional summary with `"confirmed":true` |
| `GET /api/tickets`, `GET /api/tickets/<ref>` | List or inspect tickets in the same session |
| `POST /api/admin/login`, `POST /api/admin/logout` | Passphrase sign-in and sign-out |
| `GET /api/admin/policies` | Policy history with private drafts, deletion dates and revisions |
| `POST /api/admin/create` | New draft, e.g. `{"title":"Gift wrapping","wording":{"body":{"en":"Gift wrapping is available."}},"keywords":"gift wrap, wrapping"}` |
| `POST /api/admin/draft` | Edited latest record with its ID, version and revision |
| `POST /api/admin/publish` | Draft ID, version and revision from the last save |
| `POST /api/admin/delete`, `POST /api/admin/restore` | Latest ID, version, revision and `"confirmed":true` |
| `GET /api/admin/tickets`, `POST /api/admin/tickets` | Review recent tickets or set the reference and status to Open, In review or Resolved |

Local examples using an ephemeral cookie file in a POSIX shell

```sh
base=http://127.0.0.1:5173
jar=$(mktemp)
curl -s "$base/api/policies"
curl -s -c "$jar" -b "$jar" -H 'Content-Type: application/json' "$base/api/chat" -d '{"message":"My bag arrived 5 days ago. Can I return it?"}'
curl -s -c "$jar" -b "$jar" -H 'Content-Type: application/json' "$base/api/chat" -d '{"message":"Yes, unused and tagged."}'
curl -s -b "$jar" "$base/api/tickets"
rm -f "$jar"
```

## Verify the code

```sh
npm run check
npm test
npm run build
npm run smoke -- https://vennora-packs.jalaram20072005.workers.dev
node scripts/boundaries.mjs https://vennora-packs.jalaram20072005.workers.dev
```

`npm run verify` runs type checking, 52 automated tests and a production build. Tests use Node’s test runner, separate in-memory SQLite databases and injected model responses for failure cases. Each live script uses synthetic questions and creates no tickets or policy changes. The smoke script expects RET-01 v1 and reports exit code 2 if no supported answer used AI. Running either remote script uses free account capacity. The release evidence in `docs/evidence` includes the test output and the live answer modes.

## Deployment and free usage

The repository uses a placeholder database ID in `wrangler.json`. For an independent deployment, sign in to your own Cloudflare account, check your available free capacity and select a unique Worker name. Replace the placeholder before applying any remote migrations.

```sh
npm ci
npx wrangler login
npx wrangler d1 create vennora-packs
```

Copy the returned name and database ID into `wrangler.json`, keeping the binding `DB`. Use a distinct database name for a separate deployment on the same account. Keep `AI` as the Workers AI binding and `ASSETS` for the Vite build. Choose a model with JSON schema support that is available without a paid billing method. The verified model is `@cf/meta/llama-3.3-70b-instruct-fp8-fast`. Configure a replacement through `vars.MODEL` and retest the response format. The app has no AI Gateway credit or external API-key dependency.

```sh
npm run migrate
npm run seed:remote
npm run deploy
```

Wrangler prints the actual workers.dev address. Test that address with the smoke command. On later releases apply any new migrations before deployment. The repeatable seed preserves existing records. For administrator sign-in, follow the setup instructions above.

| Official documentation checked 13 December 2026 | Free allowance |
| --- | --- |
| [Workers](https://developers.cloudflare.com/workers/platform/pricing/) | 100,000 requests per day and 10 ms CPU per invocation |
| [Static Assets](https://developers.cloudflare.com/workers/static-assets/) | Direct asset requests are free. Worker-routed API requests count toward usage |
| [D1](https://developers.cloudflare.com/d1/platform/pricing/) | 5 million rows read per day, 100,000 written per day, 5 GB total storage and 10 databases |
| [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) | 10,000 neurons per day on the Free plan. Usage varies with model and token count |

Daily quota resets are at 00:00 UTC, or 5:30 AM IST. The app allows at most 120 candidate chat requests per UTC day to reach AI, then uses search mode. Some guarded questions consume a slot without invoking the model. This cap is separate from Cloudflare’s account-wide neuron quota. Other projects may share that quota. Stay on Workers Free, keep paid billing disabled and check the dashboard before provisioning or switching models. Local testing through `npm run dev` avoids remote inference. See [AI bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/) and [JSON mode](https://developers.cloudflare.com/workers-ai/features/json-mode/).

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Policy search mode | Expected locally, for unsupported questions and when AI validation or availability fails. Check the AI binding, model eligibility and daily usage |
| Database unavailable | Verify the DB binding, active deployment, migrations, seed and free quota. Retry after service recovery |
| Login locked | Set the Worker secret as described above. A missing or short passphrase disables admin sign-in |
| 401 or 404 | Sign in again for administrative operations. Ticket status requires the original, unexpired cookie |
| 409 on publish | Reload the admin screen and verify the current version and latest draft |
| 429 | Wait until the next minute. Per-network caps are 25 chat posts, 6 login attempts, 6 ticket submissions and 50 other writes each minute |
| A policy seems old | Check the displayed version. Cited historical versions are intentional. Use the current policy navigation for the latest record |

## Assets and workflow

The campaign image and six original product visuals were generated for this fictional shop. Vennora’s SVG mark is included. DM Sans and Manrope ship locally through Fontsource. The [licences directory](docs/licenses) contains their OFL files and dependency notices. The diagram is an editable SVG. Its generation script is `scripts/workflow.mjs`. Run `npm run diagram` with Inkscape on your path and Inter installed to regenerate the 3600 × 2740 PNG.
