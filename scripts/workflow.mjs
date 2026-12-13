// Vector source for the architecture diagram. Run npm run diagram with Inkscape on PATH.
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const pine = "#123f33",
  green = "#237058",
  rust = "#ad4a1b",
  ink = "#16392f",
  grey = "#466459",
  paper = "#fafbf7",
  teal = "#e3f1e8",
  orange = "#ffefe1";
const svg = [];
const add = (s) => svg.push(s);
const text = (x, y, s, size = 20, color = ink, bold = 400, extra = "") =>
  add(
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold}" fill="${color}" ${extra}>${s.replaceAll("&", "&amp;")}</text>`,
  );
const box = (x, y, w, h, fill, stroke, r = 20) =>
  add(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`,
  );
const line = (d, warning = false, dash = false) =>
  add(
    `<path d="${d}" fill="none" stroke="${warning ? rust : green}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" ${dash ? 'stroke-dasharray="8 8"' : ""} marker-end="url(#${warning ? "alt" : "normal"})"/>`,
  );
function node(x, y, w, h, title, body, tone = "white") {
  const [bg, stroke, hc, bc] = {
    white: ["#ffffff", "#ceddd3", pine, grey],
    dark: [pine, pine, "#ffffff", "#e7f4eb"],
    pale: [teal, "#b2d5c3", pine, "#254c40"],
    alert: [orange, "#eec8ad", "#803918", "#753e24"],
  }[tone];
  box(x, y, w, h, bg, stroke);
  text(x + 23, y + 42, title, 25, hc, 700, 'letter-spacing="-.65"');
  body.forEach((s, i) => text(x + 23, y + 80 + i * 29, s, 19, bc));
}
const label = (x, y, s, warn = false) =>
  text(x, y, s, 17, warn ? rust : green, 700);
add(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1800" height="1370" viewBox="0 0 1800 1370" role="img" aria-labelledby="title description" font-family="Inter,Arial,sans-serif"><title id="title">Vennora Packs • How Tara answers a question</title><desc id="description">A published policy feeds both public pages and retrieval. The Worker validates model selections and falls back to approved search results when needed. Only a confirmed form can save a demo ticket.</desc>
<defs><marker id="normal" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0L8 4.5 0 9Z" fill="${green}"/></marker><marker id="alt" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0L8 4.5 0 9Z" fill="${rust}"/></marker></defs>
<rect width="1800" height="1370" fill="${paper}"/><rect width="1800" height="155" fill="${pine}"/>`);
text(
  72,
  51,
  "VENNORA PACKS     /     CUSTOMER SUPPORT",
  18,
  "#ffb574",
  700,
  'letter-spacing="2.3"',
);
text(
  70,
  116,
  "How Tara answers a question",
  49,
  "white",
  700,
  'letter-spacing="-1.8"',
);
text(
  1728,
  70,
  "Cloudflare Workers  ·  D1  ·  Workers AI",
  21,
  "white",
  700,
  'text-anchor="end"',
);
text(
  1728,
  108,
  "Demo deployment    /    13 December 2026",
  18,
  "#d1e6dc",
  400,
  'text-anchor="end"',
);
node(
  72,
  202,
  442,
  148,
  "Protected admin area",
  [
    "Edit a private draft, then publish.",
    "Only signed-in admins can publish.",
  ],
  "white",
);
node(
  632,
  202,
  536,
  148,
  "D1  ·  Active records",
  [
    "Latest effective publication per policy ID,",
    "plus the product catalogue and company facts.",
  ],
  "dark",
);
node(
  1286,
  202,
  442,
  148,
  "Website and Help Centre",
  [
    "The next read uses the new version.",
    "Old citations still open their source.",
  ],
  "white",
);
line("M516 277 H622");
line("M1170 277 H1276");
line("M1092 352 V466");
label(1109, 415, "Published records only");
text(72, 419, "CUSTOMER CONVERSATION", 17, green, 700, 'letter-spacing="2.2"');
node(
  72,
  476,
  337,
  173,
  "Customer and chat",
  [
    "Ask in English, Telugu or",
    "Romanized Telugu, with",
    "optional product context.",
  ],
  "pale",
);
node(507, 476, 337, 173, "Backend  ·  Worker", [
  "Check input, rate and session.",
  "Keep structured facts for",
  "short follow-ups.",
]);
node(942, 476, 337, 173, "Retrieve and rank", [
  "Match keywords, synonyms",
  "and context. Send only the",
  "relevant records to the model.",
]);
node(
  1377,
  476,
  351,
  173,
  "Workers AI",
  [
    "Select intent, fact keys,",
    "missing details, approved",
    "wording and source IDs.",
  ],
  "dark",
);
line("M411 561 H497");
line("M846 561 H932");
line("M1281 561 H1367");
line("M1424 650 V708 H685 V777");
label(798, 696, "Structured result");
line("M1613 650 V776", true);
label(1630, 705, "Failure", true);
line(
  "M1187 650 V682 Q1187 686 1191 688 C1211 695 1211 721 1191 728 Q1187 730 1187 734 V777",
  true,
);
label(1201, 759, "No match", true);
node(
  72,
  787,
  337,
  175,
  "Cited answer",
  [
    "Show the decision first, then",
    "the next step and the link.",
    "Example · Returns, RET-01 v1",
  ],
  "dark",
);
node(
  507,
  787,
  337,
  175,
  "Validate the rule",
  [
    "Check IDs, facts, IST dates",
    "and thresholds. Render only",
    "approved local wording.",
  ],
  "pale",
);
node(
  942,
  787,
  337,
  175,
  "Unsupported request",
  [
    "Explain the missing rule or",
    "conflict. Redirect off-topic",
    "questions to Vennora.",
  ],
  "alert",
);
node(
  1377,
  787,
  351,
  175,
  "Policy search mode",
  [
    "On timeout, invalid output or",
    "quota limit, use matching",
    "excerpts and their links.",
  ],
  "alert",
);
line("M505 872 H419");
line("M1554 965 V1018 H792 V972", true, true);
label(959, 1005, "Apply the same checks without AI", true);
line("M240 785 V660");
label(254, 733, "Read the source");
line("M597 964 V1091");
label(612, 1059, "More details needed");
node(
  72,
  1101,
  772,
  145,
  "Clarification loop",
  [
    "Ask one focused question. The next reply adds the missing fact.",
    "New chat clears the context. A topic change drops stale facts.",
  ],
  "white",
);
line("M210 1099 V1054 H34 V568 H62", false, true);
label(87, 1042, "Customer replies");
line("M1100 964 V988 H907 V1173 H930", true);
node(
  942,
  1101,
  337,
  145,
  "Demo support form",
  ["Select “Create demo ticket”.", "Edit the fictional summary."],
  "white",
);
node(
  1377,
  1101,
  351,
  145,
  "D1  ·  Ticket",
  ["Return a reference. Only the", "same session checks status."],
  "pale",
);
line("M1281 1173 H1367");
text(1329, 1156, "Confirm", 16, green, 700, 'text-anchor="middle"');
add('<path d="M72 1292 H1728" stroke="#cfdbd2" stroke-width="2"/>');
text(
  72,
  1336,
  "If D1 is unavailable, the site shows an error and Retry.",
  19,
  ink,
  600,
);
text(
  1728,
  1336,
  "Chat alone never creates a ticket. Admins can review and update confirmed tickets.",
  18,
  grey,
  400,
  'text-anchor="end"',
);
add("</svg>");
writeFileSync("docs/workflow.svg", svg.join("\n"));
execFileSync("inkscape", [
  "docs/workflow.svg",
  "--export-type=png",
  "--export-width=3600",
  "--export-filename=docs/workflow.png",
]);
