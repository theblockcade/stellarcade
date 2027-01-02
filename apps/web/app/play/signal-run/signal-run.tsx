"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useReducer, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import { STAGES, dailyKey, dailyBoards, bit, step, initialState, undo, validateMove } from "./engine";
import type { Board, BoardState } from "./engine";

const DURATION = 90_000;
type Mode = "timed" | "relaxed";
type Reason = "complete" | "time" | "stopped";
type Focus = "board" | "result" | "mode";
type RunState = {
  day: string;
  boards: Board[];
  stage: number;
  board: BoardState;
  mode: Mode | null;
  reason: Reason | null;
  startedAt: number;
  remaining: number;
  elapsed: number;
  moves: number;
  completed: number;
  feedback: string;
  focus: Focus | null;
  focusRevision: number;
};
type Action =
  | { type: "start"; mode: Mode; now: number; day: string }
  | { type: "move"; cell: number; now: number }
  | { type: "tick"; now: number }
  | { type: "undo" | "reset" | "stop"; now: number }
  | { type: "choose"; day: string }
  | { type: "refresh-day"; day: string };

const format = (s: number) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const remaining = (started: number, now: number) => Math.max(0, Math.ceil((DURATION - (now - started)) / 1000));
const elapsed = (started: number, now: number) => Math.max(0, Math.floor((now - started) / 1000));
const reasonTitle = (reason: Reason) => reason === "complete" ? "Signal complete" : reason === "time" ? "Time's up" : "Run ended";
const focusNext = (state: RunState, focus: Focus): RunState => ({ ...state, focus, focusRevision: state.focusRevision + 1 });

function freshRun(day: string): RunState {
  const boards = dailyBoards(day);
  return { day, boards, stage: 0, board: initialState(boards[0]), mode: null, reason: null, startedAt: 0, remaining: 90,
    elapsed: 0, moves: 0, completed: 0, feedback: "Choose a mode to begin. Tap adjacent squares or use the arrow keys.", focus: null, focusRevision: 0 };
}
function finish(state: RunState, reason: Reason, now: number): RunState {
  return focusNext({
    ...state, reason, elapsed: state.mode === "timed" ? Math.min(90, elapsed(state.startedAt, now)) : elapsed(state.startedAt, now),
    remaining: reason === "time" ? 0 : remaining(state.startedAt, now),
    feedback: reasonTitle(reason) + ". " + state.completed + " of 3 boards completed.",
  }, "result");
}
function reducer(state: RunState, action: Action): RunState {
  const boards = state.boards;
  // A run and explicit replay keep their date, even across UTC midnight.
  // Idle/new-mode sessions refresh to the actual browser UTC day.
  if (action.type === "refresh-day") return !state.mode && state.day !== action.day ? freshRun(action.day) : state;
  if (action.type === "choose") return focusNext({ ...freshRun(action.day), focusRevision: state.focusRevision }, "mode");
  if (action.type === "start") return focusNext({
    ...freshRun(action.day), mode: action.mode, startedAt: action.now, focusRevision: state.focusRevision,
    feedback: (action.mode === "timed" ? "90-second run" : "Untimed practice") + " started. Activate relay 1.",
  }, "board");
  if (!state.mode || state.reason) return state;
  if (state.mode === "timed" && remaining(state.startedAt, action.now) === 0) return finish(state, "time", action.now);
  if (action.type === "tick") {
    if (state.mode !== "timed") return state;
    const next = remaining(state.startedAt, action.now);
    if (next === state.remaining) return state;
    const mark = [10, 30].find(n => state.remaining > n && next <= n);
    return { ...state, remaining: next, feedback: mark ? mark + " seconds remaining." : state.feedback };
  }
  if (action.type === "stop") return finish(state, "stopped", action.now);
  const board = boards[state.stage];
  if (action.type === "undo" || action.type === "reset") {
    if (state.board.path.length <= 1) return state;
    return focusNext({ ...state, board: action.type === "undo" ? undo(board, state.board) : initialState(board),
      feedback: action.type === "undo" ? "One step undone. Your move count is retained." : "Board restarted. Move count and clock are retained." }, "board");
  }
  if (action.type !== "move") return state;
  const result = step(board, state.board, action.cell);
  if (!result.ok) return focusNext({ ...state, feedback: result.error }, "board");
  const updated = { ...state, board: result.state, moves: state.moves + 1 };
  if (result.state.complete) {
    const completed = state.completed + 1;
    if (completed === boards.length) return finish({ ...updated, completed }, "complete", action.now);
    const next = state.stage + 1;
    return focusNext({ ...updated, stage: next, completed, board: initialState(boards[next]),
      feedback: "Board " + completed + " completed. Board " + (next + 1) + ", " + STAGES[next].name + ". Activate relay 1." }, "board");
  }
  const activated = result.state.relayIndex !== state.board.relayIndex;
  return focusNext({ ...updated, feedback: activated
    ? result.state.relayIndex === board.relays.length ? "All relays lit. Reach the exit." : "Relay " + result.state.relayIndex + " lit. Next: relay " + (result.state.relayIndex + 1) + "."
    : "Moved to row " + (Math.floor(result.state.position / 5) + 1) + ", column " + (result.state.position % 5 + 1) + "." }, "board");
}

function direction(from: number, to: number) { return to === from + 1 ? "east" : to === from - 1 ? "west" : to === from + 5 ? "south" : "north"; }

function Tile({ cell, board, state, active, onMove }: { cell: number; board: Board; state: BoardState; active: boolean; onMove: (cell: number) => void }) {
  const wall = !(board.mask & bit(cell)), used = state.path.includes(cell), player = cell === state.position;
  const relay = board.relays.indexOf(cell), exit = cell === board.exit;
  const next = relay >= 0 && relay === state.relayIndex, ready = state.relayIndex === board.relays.length;
  const available = active && !validateMove(board, state, cell);
  const classes = ["tile", wall ? "wall" : used ? "used" : "open", relay >= 0 ? "relay" : "", next ? "next" : "", exit ? "exit" : "", exit && ready ? "ready" : "", player ? "player" : "", available ? "adjacent" : ""].filter(Boolean).join(" ");
  const label = ["Row " + (Math.floor(cell / 5) + 1) + ", column " + (cell % 5 + 1)];
  if (wall) label.push("blocked");
  else {
    if (cell === board.start) label.push("start");
    if (relay >= 0) label.push("relay " + (relay + 1), ...(used ? ["lit"] : []));
    if (exit) label.push(ready ? "exit unlocked" : "exit locked");
    if (used && !player) label.push("used trail");
    if (player) label.push("current position");
    if (available) label.push("available move");
  }
  const idx = state.path.indexOf(cell);
  return <button type="button" className={classes} data-cell={cell} tabIndex={player && active ? 0 : -1}
    aria-label={label.join(", ")} aria-disabled={!active || (!player && !available)} onClick={() => onMove(cell)}>
    {!wall && <>
      <span aria-hidden="true" className="cell-no">{String(cell + 1).padStart(2, "0")}</span>
      {used && !player ? <>
        {idx > 0 && <span aria-hidden="true" className={"trace-line " + direction(cell, state.path[idx - 1])} />}
        {idx < state.path.length - 1 && <span aria-hidden="true" className={"trace-line " + direction(cell, state.path[idx + 1])} />}
        <span aria-hidden="true" className={relay >= 0 ? "glyph" : "trace"}>{relay >= 0 ? "✓" : ""}</span>
      </> : player ? <span aria-hidden="true" className="player-mark" /> :
        relay >= 0 ? <span aria-hidden="true" className="glyph">{relay + 1}</span> :
        exit ? <span aria-hidden="true" className="glyph">E</span> : null}
    </>}
  </button>;
}

function SignalRunGame({ day }: { day: string }) {
  const [state, dispatch] = useReducer(reducer, day, freshRun);
  const boards = state.boards;
  const [copyStatus, setCopyStatus] = useState("");
  const [copyPending, setCopyPending] = useState(false);
  const copyInFlight = useRef(false);
  const resultGeneration = useRef(0);
  const boardRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const modeRef = useRef<HTMLButtonElement>(null);
  const shareRef = useRef<HTMLTextAreaElement>(null);
  const board = boards[state.stage], active = !!state.mode && !state.reason;
  const totalPar = boards.reduce((sum, b) => sum + b.par, 0);
  const timingLabel = state.reason ? "Elapsed" : !state.mode ? "Time" : state.mode === "timed" ? "Time left" : "Time";
  const timingValue = state.reason ? format(state.elapsed) : !state.mode ? "Ready" : state.mode === "relaxed" ? "Untimed" : format(state.remaining);
  const runningTimer = active && state.mode === "timed";
  const clearCopyFeedback = () => { resultGeneration.current++; setCopyStatus(""); };
  const start = (mode: Mode, replay = false) => { clearCopyFeedback(); dispatch({ type: "start", mode, now: performance.now(), day: replay ? state.day : dailyKey() }); };
  const chooseMode = () => { clearCopyFeedback(); dispatch({ type: "choose", day: dailyKey() }); };
  const move = (cell: number) => dispatch({ type: "move", cell, now: performance.now() });
  const command = (type: "undo" | "reset" | "stop") => dispatch({ type, now: performance.now() });
  useEffect(() => {
    if (state.mode) return;
    const timer = window.setInterval(() => dispatch({ type: "refresh-day", day: dailyKey() }), 1000);
    return () => window.clearInterval(timer);
  }, [state.mode]);
  useEffect(() => {
    if (!active || state.mode !== "timed") return;
    const timer = window.setInterval(() => dispatch({ type: "tick", now: performance.now() }), 200);
    return () => window.clearInterval(timer);
  }, [active, state.mode, state.startedAt]);
  useEffect(() => {
    if (state.focus === "board") {
      const tile = boardRef.current?.querySelector<HTMLButtonElement>('[data-cell="' + state.board.position + '"]');
      tile?.focus({ preventScroll: true });
      const bounds = tile?.getBoundingClientRect();
      if (bounds && (bounds.top < 0 || bounds.bottom > innerHeight)) tile?.scrollIntoView({ block: "nearest", inline: "nearest" });
    } else if (state.focus === "result") {
      const result = resultRef.current;
      result?.focus({ preventScroll: true });
      // Keep the outcome and next actions together in view when possible,
      // without jumping on desktop when they already fit beside the board.
      const actions = result?.querySelector(".result-actions");
      if (result && actions && (result.getBoundingClientRect().top < 0 || actions.getBoundingClientRect().bottom > innerHeight)) {
        result.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
      }
    } else if (state.focus === "mode") modeRef.current?.focus();
  }, [state.focus, state.focusRevision, state.board.position]);
  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (!active) return;
    const n = state.board.position;
    const keys: Record<string, number> = { ArrowUp: n - 5, ArrowDown: n + 5, ArrowLeft: n - 1, ArrowRight: n + 1 };
    if (Object.hasOwn(keys, event.key)) { event.preventDefault(); move(keys[event.key]); }
  }
  const shareText = "Signal Run — " + state.day + " UTC\n" + (state.mode === "timed" ? "90-second run" : "Untimed practice") +
    " · " + state.completed + "/3 boards · " + state.moves + " moves (par " + totalPar + ") · " + format(state.elapsed) +
    "\nGuest game, no prizes or leaderboard.";
  async function copy() {
    // Clipboard writes cannot be aborted; even a replay must wait for the
    // previous write to settle before dispatching another write.
    if (copyInFlight.current) return;
    copyInFlight.current = true;
    const generation = resultGeneration.current;
    setCopyPending(true);
    setCopyStatus("Copying this result…");
    try {
      await navigator.clipboard.writeText(shareText);
      if (generation === resultGeneration.current) setCopyStatus("Result copied.");
    } catch {
      // Never select or report a different result following a replay.
      if (generation === resultGeneration.current && shareRef.current) {
        shareRef.current.focus();
        shareRef.current.select();
        setCopyStatus("Result selected. Use your device's Copy command.");
      }
    } finally {
      copyInFlight.current = false;
      setCopyPending(false);
    }
  }
  const displayedCopyStatus = copyStatus || (copyPending ? "Previous result copy is finishing. You can copy this result when ready." : "");
  return <main id="signal-game" tabIndex={-1}>
    <section className="hero" aria-labelledby="signal-title">
      <div><p className="eyebrow"><span className="dot" /> DAILY ROUTE CHALLENGE</p><h1 id="signal-title" aria-label="Signal Run">Signal<wbr /><span>Run.</span></h1><p className="lede">Connect the relays. Leave no way back.</p></div>
      <div className="date-chip"><span>DAILY BOARD / UTC</span><strong id="daily-date">{state.day}</strong><small>Same layout for everyone on this date</small></div>
    </section>
    <div className="layout">
      <section className="play" aria-label="Signal Run game">
        <div className="play-top">
          <div className="stage-label"><span id="stage-number">{String(state.stage + 1).padStart(2, "0")} / 03</span><strong>{STAGES[state.stage].name}</strong></div>
          <div className="stats">
            <div className="stat">
              <span id="run-time-label" className="stat-label">{timingLabel}</span>
              {runningTimer ? <span id="time" className="stat-value" role="timer" aria-labelledby="run-time-label" aria-live="off">{timingValue}</span>
                : <strong id="time" className="stat-value">{timingValue}</strong>}
            </div>
            <div className="stat"><span className="stat-label">Moves</span><strong id="moves" className="stat-value">{state.moves}</strong></div>
            <div className="stat"><span className="stat-label">Total par</span><strong className="stat-value">{totalPar}</strong></div>
          </div>
        </div>
        <div id="mode-area" className="mode-area" hidden={!!state.mode}>
          <p>Tap adjacent tiles, light numbered relays, then exit. Used tiles cannot be crossed again.</p>
          <div className="mode-buttons"><button ref={modeRef} type="button" className="primary" onClick={() => start("timed")}>Play 90s <span aria-hidden="true">→</span></button><button type="button" className="secondary" onClick={() => start("relaxed")}>Untimed practice</button></div>
        </div>
        <div ref={boardRef} id="board" className="board" role="group" aria-label="5 by 5 route board" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight" onKeyDown={handleKeys}>
          {Array.from({ length: 25 }, (_, cell) => <Tile key={cell} cell={cell} board={board} state={state.board} active={active} onMove={move} />)}
        </div>
        <div className="relay-row">
          <span>RELAY ORDER</span>
          <span id="exit-status">{state.board.relayIndex === board.relays.length ? "EXIT OPEN" : "EXIT LOCKED"}</span>
          <ol id="relay-list" role="list" aria-label="Relay progress">
            {board.relays.map((_, i) => {
              const done = i < state.board.relayIndex;
              const next = i === state.board.relayIndex && !state.reason;
              const relayStatus = done ? "Lit" : state.reason ? "Unlit" : next ? active ? "Next" : "First" : "Pending";
              return <li key={i} className={"relay-pill " + (done ? "done" : next ? "active" : "")}
                aria-current={next && active ? "step" : undefined}>
                <span className="relay-number"><span className="sr-only">Relay </span>{i + 1}</span>
                <span>{relayStatus}</span>
              </li>;
            })}
          </ol>
        </div>
        <div className="tools">
          <button type="button" disabled={!active || state.board.path.length <= 1} onClick={() => command("undo")}>↶ Undo</button>
          <button type="button" disabled={!active || state.board.path.length <= 1} onClick={() => command("reset")}>↻ Restart board</button>
          <button type="button" disabled={!active} onClick={() => command("stop")}>End run</button>
        </div>
        <p id="signal-status" className="feedback" role="status" aria-atomic="true">{state.feedback}</p>
      </section>
      <aside className="side" aria-labelledby="mission">
        {state.reason && <section ref={resultRef} id="result" className="result" aria-labelledby="result-title" tabIndex={-1}>
          <p className="eyebrow">RUN SUMMARY</p><h2 id="result-title">{reasonTitle(state.reason)}</h2>
          <p>{state.reason === "complete" ? "All three routes connected. Compare your route efficiency with par, or revisit the same daily boards." : state.completed + " of 3 boards completed. Replay the same layouts or practise without a time limit."}</p>
          <div id="summary" className="summary">{[["BOARDS", state.completed + "/3"], ["MOVES", state.moves], ["ELAPSED", format(state.elapsed)]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
          <div className="result-actions"><button type="button" className="primary" onClick={() => start(state.mode!, true)}>Play same boards</button><button type="button" className="secondary" onClick={chooseMode}>Choose mode</button></div>
          <label className="share-label" htmlFor="share-text">Result to share manually</label><textarea ref={shareRef} id="share-text" rows={3} value={shareText} readOnly />
          <button id="copy-result" className="copy-button" type="button" aria-disabled={copyPending} aria-describedby="copy-status" onClick={copy}>Copy result text</button><p id="copy-status" className="small-print" role="status" aria-atomic="true">{displayedCopyStatus}</p>

        </section>}
        <div className="intro"><p className="eyebrow">HOW TO PLAY / 01</p><h2 id="mission">A path is a promise.</h2>
          <ol>
            <li><span>01</span><div><strong>Move one square.</strong><p>Use arrows on the board or tap an adjacent tile.</p></div></li>
            <li><span>02</span><div><strong>Light the relays in order.</strong><p>Numbered relays must be visited in sequence.</p></div></li>
            <li><span>03</span><div><strong>Reach the exit.</strong><p>Used tiles close behind you. Undo to rethink your route.</p></div></li>
          </ol>
        </div>
        <section className="progress-area" aria-labelledby="progress-title"><h2 id="progress-title">Today&apos;s route</h2>
          <ol className="stage-progress" role="list" aria-label="Board progress">
            {boards.map((b, i) => {
              const done = i < state.completed;
              const current = i === state.stage && active;
              const ready = i === state.stage && !state.mode;
              const ended = i === state.stage && !!state.reason && !done;
              const boardStatus = done ? "Done" : current ? "Current" : ready ? "Ready" : ended ? "Ended" : "Upcoming";
              return <li key={i} className={"stage-item " + (done ? "done" : current || ready ? "current" : "")}
                aria-current={current ? "step" : undefined}>
                <span className="number"><span className="sr-only">Board </span>{String(i + 1).padStart(2, "0")}</span>
                <div className="stage-info"><strong>{STAGES[i].name}</strong><span className="stage-state">{boardStatus}</span></div>
                <span className="stage-par">Par {b.par}</span>
              </li>;
            })}
          </ol>
          <p className="small-print">Par = the shortest valid path. Undo and restart never erase your move count. Timed mode uses 90 seconds total; untimed mode has no deadline.</p>
        </section>

      </aside>
    </div>
    <footer>A Blockcade / StellarCade skill game. No account, wallet, money, tokens, prizes or leaderboard. Results stay in this session.</footer>
  </main>;
}

// Static server HTML deliberately has no build-time date. Compute the daily key
// in the browser so hydration is consistent and a cached page is never stale.
const subscribe = () => () => {};
const serverDay = () => "";
export default function SignalRun() {
  const day = useSyncExternalStore(subscribe, dailyKey, serverDay);
  return <div className="signal-run">
    <a className="skip" href="#signal-game">Skip to game</a>
    <header className="mast"><div className="brand"><Image className="brand-mark" src="/favicon-logo.webp" width={27} height={27} alt="" /> STELLARCADE <span className="slash">/</span> LAB</div><div className="local"><Link className="back" href="/games" prefetch={false}>← Games</Link><span>GUEST PLAY · 01</span></div></header>
    {day ? <SignalRunGame key={day} day={day} /> : <main id="signal-game" className="loading" tabIndex={-1}><h1>Signal Run</h1><p role="status">Loading today&apos;s routes…</p></main>}
  </div>;
}
