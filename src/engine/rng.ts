/** Gerador pseudoaleatório com estado serializável (mulberry32). */
export class Rng {
  constructor(public s: number) {}
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Normal padrão (Box–Muller). */
  normal(): number {
    const u = Math.max(1e-9, this.next());
    const v = this.next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length)];
  }
}

/** Gerador sem ruído: usado nas projeções, que mostram só o efeito das escolhas. */
export class RngNeutro extends Rng {
  constructor() {
    super(0);
  }
  next(): number {
    return 0.5;
  }
  normal(): number {
    return 0;
  }
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
