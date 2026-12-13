// Restore Vennora's static media and slide downloads from portable text files.
// Only the listed project assets are written. No network or extra dependencies.
import { createHash } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  lstatSync,
} from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const outputs = JSON.parse(
  readFileSync(new URL("scripts/asset-manifest.json", root), "utf8"),
);
const datasets = new Map();
function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function getChunk(file, name, index, count) {
  if (!/^[a-z0-9-]+$/.test(name)) throw Error("Invalid media source name");
  if (!datasets.has(name)) {
    datasets.set(
      name,
      JSON.parse(readFileSync(new URL(`assets/${name}.json`, root), "utf8")),
    );
  }
  const rows = datasets.get(name);
  const chunk = rows.find(
    (part) => part.output === file && part.part === index + 1,
  );
  if (!chunk || chunk.total !== count) throw Error(`Missing media for ${file}`);
  return Buffer.from(chunk.base64.join(""), "base64");
}
let restored = 0;
for (const [file, spec] of Object.entries(outputs)) {
  if (
    !/^(?:public\/images\/[a-z]+\.webp|docs\/(?:Vennora_Packs\.(?:pdf|pptx)|Vennora_Test_Report\.pdf|workflow\.png))$/.test(
      file,
    )
  ) {
    throw Error(`Unexpected project asset ${file}`);
  }
  const target = fileURLToPath(new URL(file, root));
  if (existsSync(target)) {
    if (!lstatSync(target).isFile()) throw Error(`Not a regular file: ${file}`);
    if (digest(readFileSync(target)) !== spec.sha256) {
      console.warn(`Keeping locally edited file ${file}`);
    }
    continue;
  }
  const bytes = Buffer.concat(
    spec.parts.map((part, i) => getChunk(file, part, i, spec.parts.length)),
  );
  if (digest(bytes) !== spec.sha256)
    throw Error(`Media checksum failed for ${file}`);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes, { flag: "wx" });
  restored++;
}
console.log(
  `Vennora restored ${restored} of ${Object.keys(outputs).length} local media files.`,
);
