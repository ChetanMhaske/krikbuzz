import { getShortName } from '../../utils/cricket';

export function Scoreboard({ summary, battingTeam, isLive = true }) {
  const [striker, nonStriker] = summary.batters || [];

  return (
    <section
      aria-label="Live scoreboard"
      aria-live="polite"
      className="rounded-2xl border border-lime-neon/75 bg-stadium-surface p-5 shadow-lime"
    >
      <div className="flex items-center justify-between gap-2 text-xs font-medium">
        <div className="flex items-center gap-2 text-ink-secondary">
          {isLive && (
            <span className="hidden items-center gap-1.5 font-bold uppercase tracking-wider text-wicket-red lg:inline-flex">
              <span
                className="h-2 w-2 rounded-full bg-wicket-red animate-pulse"
                aria-hidden="true"
              />
              Live
            </span>
          )}
          <span>
            {battingTeam} · Innings {summary.innings}
          </span>
        </div>
        <span className="font-semibold text-cyan-neon">
          Run rate {summary.runRate}
        </span>
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-3">
        <div className="font-display text-[4.25rem] font-black leading-none tracking-tight sm:text-[5rem]">
          <span className="text-ink-primary">{summary.runs}</span>
          <span className="text-ink-muted">/{summary.wickets}</span>
        </div>
        <div className="font-display text-3xl font-black text-lime-neon sm:text-4xl">
          {summary.overs} ov
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs sm:text-sm">
        <p className="font-semibold text-ink-primary">
          {striker
            ? `${getShortName(striker.name)}* ${striker.runs} (${striker.balls})`
            : 'Waiting for batters'}
        </p>
        {nonStriker && (
          <p className="text-ink-secondary">
            {getShortName(nonStriker.name)} {nonStriker.runs} ({nonStriker.balls})
          </p>
        )}
      </div>

      {summary.bowler && (
        <p className="mt-1.5 text-xs text-ink-secondary">
          Bowling: {summary.bowler.name} {summary.bowler.wickets}/{summary.bowler.runs} (
          {summary.bowler.overs})
        </p>
      )}
    </section>
  );
}

export function MiniScoreStrip({ summary }) {
  const striker = summary.batters?.[0];

  return (
    <div
      aria-live="polite"
      className="flex items-center justify-between rounded-2xl border border-stadium-border bg-stadium-surface px-4 py-3"
    >
      <div className="font-display text-3xl font-black leading-none tracking-tight">
        <span className="text-ink-primary">{summary.runs}</span>
        <span className="text-ink-muted">/{summary.wickets}</span>
      </div>
      <p className="text-xs font-semibold text-cyan-neon">
        {summary.overs} ov
        {striker ? ` · ${getShortName(striker.name)} ${striker.runs}*` : ''}
      </p>
    </div>
  );
}
