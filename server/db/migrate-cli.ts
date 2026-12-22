import { openDb } from "./index.ts";
const h = await openDb(process.cwd());
console.log(`Migrations applied (${h.kind}).`);
await h.close();
