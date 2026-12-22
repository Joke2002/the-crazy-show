import { existsSync } from "node:fs";
import path from "node:path";
import { lanAddresses } from "./http/api.ts";
import { startApp } from "./app.ts";

const root = process.cwd();
if (existsSync(path.join(root, ".env"))) process.loadEnvFile(path.join(root, ".env"));
const dev = process.argv.includes("--dev");
if (dev) process.env.CRAZY_DEV = "1";
(process.env as Record<string, string>).NODE_ENV ??= dev ? "development" : "production";
const port = Number(process.env.PORT ?? 3000);

try {
  const app = await startApp({ root, port, dev });
  console.log(`\n  THE CRAZY SHOW\n  Мугалим / Host:   http://localhost:${port}/host`);
  for (const a of lanAddresses()) console.log(`  Телефондор үчүн:  http://${a}:${port}`);
  console.log(`  База / Database:  ${app.kind}\n`);
  let closing = false;
  const stop = async () => { if (closing) return; closing = true; setTimeout(() => process.exit(0), 5000).unref(); await app.close(); process.exit(0); };
  process.on("SIGINT", stop); process.on("SIGTERM", stop);
} catch (e) {
  if ((e as NodeJS.ErrnoException).code === "EADDRINUSE") console.error(`\n  ${port} порту бош эмес. Башка порт: .env файлына PORT=3001 деп жаз.\n  Port ${port} is busy. Set PORT=3001 in .env.\n`);
  else console.error(e);
  process.exit(1);
}
