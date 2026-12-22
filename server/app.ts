import { createServer } from "node:http";
import { existsSync } from "node:fs";
import path from "node:path";
import compression from "compression";
import express from "express";
import { openDb } from "./db/index.ts";
import { api } from "./http/api.ts";
import { attachRealtime } from "./realtime/sockets.ts";
import { Store } from "./store.ts";

export interface AppOptions { root: string; port: number; dev?: boolean; dbUrl?: string; dataDir?: string | null }

export async function startApp(o: AppOptions) {
  const handle = await openDb(o.root, { url: o.dbUrl, dataDir: o.dataDir });
  const store = new Store(handle.db);
  const app = express(), http = createServer(app);
  app.disable("x-powered-by");
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  const origins = process.env.CORS_ORIGIN?.split(",").map((x) => x.trim()).filter(Boolean) ?? [];
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff"); res.setHeader("Referrer-Policy", "same-origin"); res.setHeader("X-Frame-Options", "SAMEORIGIN");
    const from = req.header("origin");
    if (from && origins.includes(from)) { res.setHeader("Access-Control-Allow-Origin", from); res.setHeader("Vary", "Origin"); res.setHeader("Access-Control-Allow-Headers", "authorization, content-type, x-guest"); res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE"); if (req.method === "OPTIONS") { res.sendStatus(204); return; } }
    next();
  });
  const rt = attachRealtime(http, store);
  app.use(compression());
  app.use("/api", api(store, rt, o.port));
  app.get("/j/:code", (req, res) => { res.redirect(302, `/play?c=${encodeURIComponent(req.params.code.slice(0, 6).toUpperCase())}`); });
  let closeNext = async () => {};
  if (o.dev) {
    const { default: next } = await import("next");
    const n = (next as unknown as (x: object) => { prepare(): Promise<void>; getRequestHandler(): (a: unknown, b: unknown) => Promise<void>; close(): Promise<void> })({ dev: true, dir: o.root, httpServer: http, port: o.port, hostname: "localhost" });
    await n.prepare(); const h = n.getRequestHandler(); app.use((a, b) => h(a, b)); closeNext = () => n.close();
  } else {
    const out = path.join(o.root, "out");
    if (!existsSync(out)) console.warn("[http] ./out is missing: run `npm run build` first");
    app.use("/_next/static", express.static(path.join(out, "_next/static"), { immutable: true, maxAge: "1y" }));
    // Next exports both host.html and host/, so pages are resolved to their .html file first
    const pages = new Set(["host", "play", "r", "me"]);
    app.get("/:page", (req, res, next) => { if (pages.has(req.params.page)) res.sendFile(path.join(out, `${req.params.page}.html`)); else next(); });
    app.use(express.static(out, { redirect: false }));
    app.use((_q, res) => { res.status(404).sendFile(path.join(out, "404.html")); });
  }
  await new Promise<void>((ok, bad) => { http.once("error", bad); http.listen(o.port, "0.0.0.0", ok); });
  return { http, store, rt, kind: handle.kind, async close() { rt.rooms.close(); await rt.io.close(); await closeNext(); await store.idle(); await handle.close(); } };
}
