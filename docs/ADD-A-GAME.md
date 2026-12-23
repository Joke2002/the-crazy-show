# Жаңы мини-оюн кошуу

1. `shared/types.ts` — `GameId` тибине атын кош.
2. `shared/games.ts` — `GAMES` ичине аты, эрежеси, түстөрү, колдогон окуялары.
3. `server/games/menin-oyunum.ts` — `BaseGame` классынан мураста:

```ts
export class MyGame extends BaseGame {
  private until = 0; private taps = new Map<string, number>();
  protected setup() { for (const p of this.players) this.taps.set(p.id, 0); }
  start() { this.until = this.ctx.now() + this.ms(20); this.ctx.pushAll(); }
  handlePlayerAction(id: string) { this.taps.set(id, this.taps.get(id)! + 1); this.ctx.pushPlayer(id); }
  update() { if (this.ctx.now() >= this.until) this.ctx.finish(); }
  calculateResults() {
    const max = Math.max(1, ...this.taps.values());
    return this.players.map((p) => ({ id: p.id, played: true, perf: this.taps.get(p.id)! / max, label: { ky: `${this.taps.get(p.id)} басуу`, en: `${this.taps.get(p.id)} taps` } }));
  }
  hostView() { return { until: this.until }; }
  playerView(id: string) { return { until: this.until, my: this.taps.get(id) }; }
}
```

4. `server/games/registry.ts` — бир сап.
5. `client/games/registry.tsx` — `Host` жана `Phone` компоненттери. Телефон `act({...})` менен аракет жиберет.
6. `tests/bots.ts` — ботко кантип ойноону үйрөт. `npm test` калганын өзү текшерет.

Эрежелер: `setTimeout` эмес, `ctx.now()` колдон (болбосо тыныгуу бузулат). `playerView` ичине туура жоопту эч качан салба.
