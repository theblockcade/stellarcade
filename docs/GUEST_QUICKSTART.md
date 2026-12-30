# Guest arcade quickstart

[Play Signal Run online](https://www.stellarcade.xyz/play/signal-run) or open the [Games Arena](https://www.stellarcade.xyz/games). Signal Run is the browser-only skill challenge; the other catalogue entries are read-only experimental Testnet references with unverified runtime availability.

## Run locally

Use Node.js 22 and pnpm 9, matching the [frontend CI workflow](../.github/workflows/test-web.yml). From the root of a cloned repository:

```sh
pnpm install --frozen-lockfile
pnpm --filter @stellarcade/web dev --hostname 127.0.0.1
```

Open [http://127.0.0.1:3000/games](http://127.0.0.1:3000/games) and select **Play Signal Run**. If the port is occupied, append `--port 4340` to the dev command and use the port reported by Next.js.

No `.env.local`, API keys, Docker, PostgreSQL, Redis, Stellar wallet or chain operations are needed for this guest game. Dependency installation and first compilation may require an internet connection for packages and fonts. The game itself makes no Render API or Stellar RPC calls. See [Next.js App Router setup](https://nextjs.org/docs/app/getting-started/installation) for development-server context.

## Play the daily challenge

- Choose a 90-second run or untimed practice.
- Move to an adjacent square using arrow keys or touch, activate the numbered relays in order, and reach the exit without reusing tiles.
- Undo or restart a board if needed; neither erases moves already made. Par is the shortest valid route.
- Complete three boards. Every player receives the same deterministic layout for the UTC date. An active run and its explicit replay keep that date across midnight; a new day loads a new set.
- Results stay in the current session. Copy the result text manually or replay the same boards. There is no account, wallet, money, token, prize, online leaderboard or remote score.

## Verify the guest boundary

The [game engine](../apps/web/app/play/signal-run/engine.ts) computes the puzzles and routes locally. The [browser tests](../apps/web/e2e/signal-run.spec.ts) verify the catalogue-to-guest flow with known Render and Stellar RPC origins blocked, including keyboard and touch completion, replay, narrow layouts and timer behavior. The [catalogue tests](../apps/web/e2e/catalog-availability.spec.ts) check that experimental entries stay explicitly unverified and their detail sheets do not mount unrelated play controls.

For other frontend checks, see [repository testing instructions](../README.md). The guest path is independent of the current [Testnet smoke incident #1890](https://github.com/theblockcade/stellarcade/issues/1890); a successful guest run is not evidence of on-chain readiness.
