/** Signal Run is a browser-only skill puzzle; no chain, money or service calls. */
export const SIZE = 5;
export const STAGES = [
  { name: "First light", relays: 2, length: 10, branches: 4, minimum: 8 },
  { name: "Cross traffic", relays: 3, length: 12, branches: 5, minimum: 10 },
  { name: "Last mile", relays: 3, length: 14, branches: 5, minimum: 12 },
] as const;
export type Board = { start: number; exit: number; relays: number[]; mask: number; stage: number; par: number };
export type BoardState = { position: number; path: number[]; relayIndex: number; complete: boolean };
type BoardGeometry = Omit<Board, "par">;
export const bit = (i: number) => 1 << i;
export function dailyKey(date = new Date()): string { return date.toISOString().slice(0, 10); }
export function neighbours(i: number): number[] {
  const x = i % SIZE, y = Math.floor(i / SIZE);
  return [y > 0 ? i - SIZE : -1, x < SIZE - 1 ? i + 1 : -1, y < SIZE - 1 ? i + SIZE : -1, x > 0 ? i - 1 : -1].filter(n => n >= 0);
}
function rng(key: string): () => number {
  let state = 2166136261;
  for (const ch of key) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let n = Math.imul(state ^ state >>> 15, state | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
function shuffle(values: number[], random: () => number): number[] {
  const a = [...values];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function makePath(len: number, random: () => number): number[] | null {
  const edge = Array.from({ length: 25 }, (_, i) => i).filter(i => i < 5 || i >= 20 || i % 5 === 0 || i % 5 === 4);
  function search(path: number[], mask: number): number[] | null {
    if (path.length === len + 1) return path;
    for (const n of shuffle(neighbours(path[path.length - 1]), random)) {
      if (mask & bit(n)) continue;
      const found = search([...path, n], mask | bit(n));
      if (found) return found;
    }
    return null;
  }
  const start = edge[Math.floor(random() * edge.length)];
  return search([start], bit(start));
}
export function initialState(board: BoardGeometry): BoardState {
  return { position: board.start, path: [board.start], relayIndex: 0, complete: false };
}
export function validateMove(board: BoardGeometry, state: BoardState, next: number): string {
  if (state.complete) return "Stage already complete.";
  if (!neighbours(state.position).includes(next)) return "Move one square at a time.";
  if (!(board.mask & bit(next))) return "That square is blocked.";
  if (state.path.includes(next)) return "Your trail is closed. Undo to change course.";
  if (next === board.exit && state.relayIndex !== board.relays.length) return "Activate all relays before exiting.";
  const relay = board.relays.indexOf(next);
  if (relay >= 0 && relay !== state.relayIndex) return "Activate the relays in numbered order.";
  return "";
}
export function step(board: BoardGeometry, state: BoardState, next: number): { ok: true; state: BoardState } | { ok: false; error: string; state: BoardState } {
  const error = validateMove(board, state, next);
  if (error) return { ok: false, error, state };
  const relayIndex = state.relayIndex + (board.relays[state.relayIndex] === next ? 1 : 0);
  return { ok: true, state: { position: next, path: [...state.path, next], relayIndex, complete: next === board.exit } };
}
export function undo(board: BoardGeometry, state: BoardState): BoardState {
  if (state.path.length === 1 || state.complete) return state;
  const path = state.path.slice(0, -1);
  return { position: path[path.length - 1], path, relayIndex: board.relays.filter(r => path.includes(r)).length, complete: false };
}
/** Breadth-first search over position, visited cells and ordered relays. */
export function shortestSolution(board: BoardGeometry): number[] | null {
  const queue = [{ pos: board.start, mask: bit(board.start), relay: 0, path: [board.start] }], seen = new Set<string>();
  for (let j = 0; j < queue.length; j++) {
    const s = queue[j];
    for (const n of neighbours(s.pos)) {
      if (!(board.mask & bit(n)) || s.mask & bit(n)) continue;
      if (n === board.exit) {
        if (s.relay === board.relays.length) return [...s.path, n];
        continue;
      }
      const mark = board.relays.indexOf(n);
      if (mark >= 0 && mark !== s.relay) continue;
      const nextRelay = s.relay + (mark === s.relay ? 1 : 0);
      const mask = s.mask | bit(n), key = mask + ":" + n + ":" + nextRelay;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ pos: n, mask, relay: nextRelay, path: [...s.path, n] });
    }
  }
  return null;
}
export function makeBoard(key: string, stageIndex: number): Board {
  const config = STAGES[stageIndex];
  if (!config) throw new Error("Unknown stage");
  const random = rng("signal-run-v1/" + key + "/" + stageIndex);
  let fallback: Board | null = null;
  for (let attempt = 0; attempt < 100; attempt++) {
    const path = makePath(config.length, random);
    if (!path) continue;
    const relays = Array.from({ length: config.relays }, (_, i) => path[Math.floor((i + 1) * config.length / (config.relays + 1))]);
    const open = new Set(path);
    for (let i = 0; i < config.branches; i++) {
      const frontier = [...new Set([...open].flatMap(neighbours).filter(n => !open.has(n)))];
      if (!frontier.length) break;
      open.add(frontier[Math.floor(random() * frontier.length)]);
    }
    const mask = [...open].reduce((m, n) => m | bit(n), 0);
    const board = { start: path[0], exit: path[path.length - 1], relays, mask, stage: stageIndex };
    const solution = shortestSolution(board);
    if (!solution) continue;
    const result = { ...board, par: solution.length - 1 };
    if (result.par >= config.minimum) return result;
    if (!fallback || result.par > fallback.par) fallback = result;
  }
  if (fallback) return fallback;
  throw new Error("Unable to generate a solvable board");
}
export function dailyBoards(key = dailyKey()): Board[] { return STAGES.map((_, i) => makeBoard(key, i)); }
