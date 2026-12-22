// Drum patterns on a 16-step grid (sixteenth notes, one bar of 4/4), plus the challenge rules.

export type Row = "kick" | "snare" | "hat" | "melody";
export const STEPS = 16;
export type Grid = Record<Row, boolean[]>;

const row = (s: string) => s.replace(/\s/g, "").split("").map((c) => c === "x");
export const emptyGrid = (): Grid => ({ kick: Array(STEPS).fill(false), snare: Array(STEPS).fill(false), hat: Array(STEPS).fill(false), melody: Array(STEPS).fill(false) });
export const copyGrid = (g: Grid): Grid => ({ kick: [...g.kick], snare: [...g.snare], hat: [...g.hat], melody: [...g.melody] });

export const PRESETS: { name: string; grid: Grid }[] = [
  { name: "Four on the floor", grid: { kick: row("x... x... x... x..."), snare: row(".... x... .... x..."), hat: row("..x. ..x. ..x. ..x."), melody: row("x... .... ..x. ....") } },
  { name: "Rock", grid: { kick: row("x... .... x.x. ...."), snare: row(".... x... .... x..."), hat: row("x.x. x.x. x.x. x.x."), melody: row("x... x... .... ....") } },
  { name: "Hip-hop", grid: { kick: row("x..x .... ..x. ...."), snare: row(".... x... .... x..."), hat: row("x.x. x.x. x.x. x.xx"), melody: row("x... ..x. .... ....") } },
  { name: "Tresillo", grid: { kick: row("x..x ..x. x..x ..x."), snare: row(".... x... .... x..."), hat: row("x.x. x.x. x.x. x.x."), melody: row("x..x ..x. .... ....") } },
];

/** Challenge rounds only move the kick and snare, and get longer. Hats are given as a guide. */
export function challengeGrid(round: number, rng: () => number = Math.random): Grid {
  const g = emptyGrid();
  g.hat = row("x.x. x.x. x.x. x.x.");
  g.kick[0] = true;
  g.snare[4] = g.snare[12] = true;
  const spots = [2, 6, 8, 10, 14];
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [spots[i], spots[j]] = [spots[j]!, spots[i]!];
  }
  for (const s of spots.slice(0, 1 + round)) g.kick[s] = true;
  return g;
}

export interface GridCheck {
  right: boolean;
  missing: number;
  extra: number;
}

export function checkGrid(answer: Grid, target: Grid): GridCheck {
  let missing = 0;
  let extra = 0;
  for (const r of ["kick", "snare"] as const) {
    for (let i = 0; i < STEPS; i++) {
      if (target[r][i] && !answer[r][i]) missing++;
      if (!target[r][i] && answer[r][i]) extra++;
    }
  }
  return { right: missing + extra === 0, missing, extra };
}
