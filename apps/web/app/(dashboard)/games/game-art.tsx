/** Decorative catalogue art. No simulated game outcomes or live telemetry. */
export function SignalRunArt() {
  const walls = new Set([0, 4, 8, 10, 14, 16, 20, 21]);
  const path = [5, 6, 7, 12, 13, 18, 19, 24];
  const cx = (cell: number) => 43 + (cell % 5) * 61;
  const cy = (cell: number) => 43 + Math.floor(cell / 5) * 61;
  return (
    <svg aria-hidden="true" viewBox="0 0 330 330" className="block h-full w-full max-w-[330px] text-primary">
      <rect x="4" y="4" width="322" height="322" rx="24" fill="var(--sc-bg-dark)" stroke="currentColor" strokeOpacity=".25" />
      {Array.from({ length: 25 }, (_, i) => (
        <g key={i}>
          <rect x={cx(i)-27} y={cy(i)-27} width="54" height="54" rx="9"
            fill={walls.has(i) ? "var(--sc-bg-dark)" : path.includes(i) ? "currentColor" : "var(--sc-bg-surface)"}
            fillOpacity={path.includes(i) ? ".12" : "1"} stroke={walls.has(i) ? "var(--sc-border-glass)" : "currentColor"}
            strokeOpacity={walls.has(i) ? "1" : path.includes(i) ? ".4" : ".22"} />
          {walls.has(i) && <path d={`M ${cx(i)-19} ${cy(i)+19} l38 -38 m-26 38 l26 -26 m-38 26 l26 -26`} stroke="var(--sc-text-dim)" strokeOpacity=".23" strokeWidth="2" />}
        </g>
      ))}
      <polyline points={path.map(i => `${cx(i)},${cy(i)}`).join(" ")} fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={path.map(i => `${cx(i)},${cy(i)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={cx(5)} cy={cy(5)} r="12" fill="var(--sc-bg-dark)" stroke="currentColor" strokeWidth="4" />
      <circle cx={cx(5)} cy={cy(5)} r="4" fill="currentColor" />
      {[7,18].map((cell,i) => <g key={cell}>
        <rect x={cx(cell)-15} y={cy(cell)-15} width="30" height="30" rx="7" fill="currentColor" />
        <text x={cx(cell)} y={cy(cell)+6} textAnchor="middle" fill="var(--sc-bg-dark)" fontSize="17" fontWeight="700">{i+1}</text>
      </g>)}
      <circle cx={cx(24)} cy={cy(24)} r="16" fill="var(--sc-bg-dark)" stroke="currentColor" strokeDasharray="4 3" strokeWidth="3" />
      <path d={`M${cx(24)-5} ${cy(24)} l4 4 l8 -9`} stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Flat contract illustrations, not play controls, prices or game results. */
export function ContractArt({ gameId }: { gameId: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 320 132" preserveAspectRatio="xMidYMid meet" className="h-full w-full text-primary">
      <path d="M0 28h320M0 66h320M0 104h320M40 0v132M100 0v132M160 0v132M220 0v132M280 0v132" stroke="currentColor" strokeOpacity=".08" />
      {gameId === "coinflip-duel" ? (
        <g fill="var(--sc-bg-surface)" stroke="currentColor" strokeWidth="2.4">
          <circle cx="119" cy="66" r="43" strokeOpacity=".6" />
          <circle cx="119" cy="66" r="33" strokeOpacity=".25" />
          <circle cx="200" cy="66" r="43" />
          <circle cx="200" cy="66" r="33" strokeOpacity=".35" />
          <path d="M106 54v25m25-25v25m-25-12h25M186 54h28m-14 0v25" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M155 20l5 8 5-8m-10 92 5-8 5 8" strokeOpacity=".5" fill="none" />
        </g>
      ) : gameId === "rng-dice" ? (
        <g stroke="currentColor" strokeWidth="2.4" fill="var(--sc-bg-surface)">
          <g transform="rotate(-12 120 70)">
            <rect x="86" y="35" width="70" height="70" rx="14" strokeOpacity=".6" />
            {[ [102,51], [120,70], [139,89] ].map(([x,y]) => <circle key={x} cx={x} cy={y} r="5" fill="currentColor" stroke="none" opacity=".6" />)}
          </g>
          <g transform="rotate(12 201 62)">
            <rect x="164" y="25" width="74" height="74" rx="14" />
            {[ [182,43],[220,43],[201,62],[182,81],[220,81] ].map(([x,y]) => <circle key={x+':'+y} cx={x} cy={y} r="5" fill="currentColor" stroke="none" />)}
          </g>
        </g>
      ) : (
        <g fill="var(--sc-bg-surface)" stroke="currentColor" strokeWidth="2.4">
          <path d="M103 38L160 18l57 20v45l-57 22-57-22z" strokeOpacity=".6" />
          <path d="M103 38l57 22 57-22M160 60v45M103 60l57 22 57-22" fill="none" strokeOpacity=".65" />
          <circle cx="103" cy="38" r="8"/><circle cx="217" cy="38" r="8"/><circle cx="160" cy="18" r="8"/>
          <circle cx="160" cy="60" r="10" fill="currentColor" stroke="none" />
          <circle cx="103" cy="83" r="8"/><circle cx="217" cy="83" r="8"/><circle cx="160" cy="105" r="8"/>
        </g>
      )}
    </svg>
  );
}
