import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { sql } from "./seed.mjs";
export function localDB(file = ":memory:") {
  const db = new DatabaseSync(file);
  for (const f of readdirSync("migrations")
    .filter((v) => v.endsWith(".sql"))
    .sort())
    db.exec(readFileSync("migrations/" + f, "utf8"));
  db.exec(sql);
  return {
    db,
    prepare(query) {
      const stmt = db.prepare(query);
      function bound(params) {
        return {
          bind(...args) {
            return bound(args);
          },
          async all() {
            return { results: stmt.all(...params) };
          },
          async first() {
            return stmt.get(...params) || null;
          },
          async run() {
            return { meta: stmt.run(...params) };
          },
        };
      }
      return bound([]);
    },
    async batch(stmts) {
      db.exec("BEGIN");
      try {
        const results = [];
        for (const s of stmts) results.push(await s.run());
        db.exec("COMMIT");
        return results;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
