import { describe, expect, it } from "vitest";
import { dailyKey, dailyBoards, makeBoard, shortestSolution, initialState, step, undo, bit, neighbours, STAGES, validateMove } from "./engine";

describe("Signal Run route engine", () => {
  it("uses UTC date across offsets", () => expect(dailyKey(new Date("2026-12-29T00:30:00+01:00"))).toBe("2026-12-28"));
  it("generates 90 deterministic distinct daily layouts with solvable ordered routes and exact par", () => {
    const layouts = new Set<string>();
    for (let i = 0; i < 90; i++) {
      const day = dailyKey(new Date(Date.UTC(2026, 11, 29 + i)));
      const boards = dailyBoards(day);
      expect(boards).toEqual(dailyBoards(day));
      layouts.add(JSON.stringify(boards));
      boards.forEach((board, index) => {
        const solution = shortestSolution(board)!;
        expect(solution).toBeTruthy();
        expect(solution.length - 1).toBe(board.par);
        expect(board.par).toBeGreaterThanOrEqual(STAGES[index].minimum);
        let state = initialState(board), decisions = 0;
        for (const n of solution.slice(1)) {
          if (neighbours(state.position).filter(next => !validateMove(board, state, next)).length > 1) decisions++;
          const event = step(board, state, n);
          expect(event.ok).toBe(true);
          state = event.state;
        }
        expect(decisions).toBeGreaterThanOrEqual(2);
        expect(state.complete).toBe(true);
        expect(state.relayIndex).toBe(board.relays.length);
        expect(new Set(state.path).size).toBe(state.path.length);
      });
    }
    expect(layouts.size).toBe(90);
  });
  it("keeps the approved prototype's v1 layout for the same UTC date", () => {
    expect(dailyBoards("2026-12-29")).toEqual([
      { start: 4, exit: 6, relays: [1,10], mask: 4689535, stage: 0, par: 8 },
      { start: 24, exit: 18, relays: [17,2,9], mask: 32407438, stage: 1, par: 12 },
      { start: 24, exit: 16, relays: [13,1,10], mask: 33418731, stage: 2, par: 12 },
    ]);
  });
  it("rejects illegal moves without changing state; undo reopens a used tile", () => {
    const board = makeBoard("2026-12-29", 0);
    let state = initialState(board);
    const far = Array.from({ length: 25 }, (_, i) => i).find(i => !neighbours(state.position).includes(i))!;
    expect(step(board, state, far).state).toBe(state);
    const solution = shortestSolution(board)!;
    state = step(board, state, solution[1]).state;
    expect(step(board, state, board.start).ok).toBe(false);
    const restored = undo(board, state);
    expect(restored).toEqual(initialState(board));
    expect(step(board, restored, solution[1]).state).toEqual(state);
  });
  it("enforces relay order and exit lock; undo restores relay state", () => {
    const board = { start: 0, exit: 2, relays: [6, 1], mask: [0,1,2,5,6].reduce((m,n) => m | bit(n),0), stage: 0, par: 4 };
    const s = initialState(board);
    expect(step(board, s, 1).ok).toBe(false);
    const a = step(board, s, 5).state, b = step(board, a, 6).state;
    expect(b.relayIndex).toBe(1);
    expect(undo(board, b).relayIndex).toBe(0);
    const c = step(board, b, 1).state;
    expect(c.relayIndex).toBe(2);
    expect(step(board, c, 2).state.complete).toBe(true);
  });
});
