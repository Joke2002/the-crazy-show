import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(_scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
export const newToken = () => randomBytes(24).toString("base64url");
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export async function hashPassword(p: string) { const s = randomBytes(16); return `${s.toString("hex")}:${(await scrypt(p, s, 32)).toString("hex")}`; }
export async function checkPassword(p: string, stored: string) {
  const [s, h] = stored.split(":"); if (!s || !h) return false;
  return timingSafeEqual(await scrypt(p, Buffer.from(s, "hex"), 32), Buffer.from(h, "hex"));
}
/** Token bucket. One per socket and per IP where needed. */
export class Bucket {
  private tokens: number; private at = Date.now();
  constructor(private rate: number, private burst: number) { this.tokens = burst; }
  take(n = 1): boolean {
    const t = Date.now(); this.tokens = Math.min(this.burst, this.tokens + ((t - this.at) / 1000) * this.rate); this.at = t;
    if (this.tokens < n) return false; this.tokens -= n; return true;
  }
}
export class KeyedLimiter {
  private m = new Map<string, Bucket>();
  constructor(private rate: number, private burst: number) { setInterval(() => this.m.clear(), 600_000).unref(); }
  take(k: string): boolean { let b = this.m.get(k); if (!b) this.m.set(k, (b = new Bucket(this.rate, this.burst))); return b.take(); }
}
