import { createServer } from "vite";
import { localDB } from "./local-db.mjs";
import worker from "../server/index.ts";
import { mkdirSync } from "node:fs";
mkdirSync(".wrangler", { recursive: true });
const env = {
  DB: localDB(".wrangler/local.sqlite"),
  ADMIN_SECRET: process.env.ADMIN_SECRET,
};
const vite = await createServer({
  server: { host: "127.0.0.1", port: +(process.env.PORT || 5173) },
  plugins: [
    {
      name: "vennora-api",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith("/api/")) return next();
          const body = [];
          for await (const chunk of req) body.push(chunk);
          const request = new Request("http://" + req.headers.host + req.url, {
            method: req.method,
            headers: req.headers,
            body: body.length ? Buffer.concat(body) : undefined,
          });
          const result = await worker.fetch(request, env);
          res.writeHead(result.status, Object.fromEntries(result.headers));
          res.end(await result.text());
        });
      },
    },
  ],
});
await vite.listen();
vite.printUrls();
