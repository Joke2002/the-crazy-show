import { randomInt } from "node:crypto";
import type { Settings } from "../../shared/types.ts";
import { Room, type RoomPort } from "./room.ts";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1
const IDLE_MS = 30 * 60_000;

/** All live rooms. Rooms never share state, so one crashing game cannot touch another room. */
export class RoomManager {
  readonly rooms = new Map<string, Room>();
  private sweep = setInterval(() => this.clean(), 60_000);
  constructor(private makePort: (code: string) => RoomPort, private maxRooms = Number(process.env.MAX_ROOMS ?? 100)) {}
  create(hostId: string, settings: Settings): Room | null {
    if (this.rooms.size >= this.maxRooms) return null;
    let code = ""; do { code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(""); } while (this.rooms.has(code));
    const r = new Room(code, hostId, settings, this.makePort(code));
    this.rooms.set(code, r); return r;
  }
  get(code: unknown): Room | undefined { return typeof code === "string" ? this.rooms.get(code.toUpperCase()) : undefined; }
  remove(r: Room): void { r.destroy(); this.rooms.delete(r.code); }
  private clean(): void {
    const now = Date.now();
    for (const r of this.rooms.values()) if (!r.hostOnline() && now - Math.max(r.hostOffAt, r.touched) > IDLE_MS) this.remove(r);
  }
  close(): void { clearInterval(this.sweep); for (const r of [...this.rooms.values()]) this.remove(r); }
}
