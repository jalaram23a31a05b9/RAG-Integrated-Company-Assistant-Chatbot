import { company, products, policies } from "../db/catalogue.ts";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
// Offline serialization of trusted catalogue constants only. No request data enters this file.
function insert(table, row) {
  const value = (v) =>
    typeof v === "number"
      ? v
      : "'" +
        (typeof v === "string" ? v : JSON.stringify(v)).replaceAll("'", "''") +
        "'";
  return (
    "INSERT OR IGNORE INTO " +
    table +
    " (" +
    Object.keys(row).join(",") +
    ") VALUES (" +
    Object.values(row).map(value).join(",") +
    ");"
  );
}
export const sql =
  [
    ...products.map((v) => insert("products", v)),
    insert("company", company),
    ...policies.map((v) => insert("policies", v)),
  ].join("\n") + "\n";
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  fs.writeFileSync("db/seed.sql", sql);
