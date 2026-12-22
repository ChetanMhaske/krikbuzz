import { ErrorState, PanelSkeleton } from '../StatusState';

function displayName(entry, currentUserId) {
  if (currentUserId && entry.userId === currentUserId) return 'You';
  return entry.name || entry.user?.name || 'Fan';
}

function getPoints(entry) {
  return entry.points ?? entry.score ?? 0;
}

export default function Leaderboard({
  entries = [],
  currentUserId,
  loading = false,
  error = '',
  onRetry,
  showPodium = false,
}) {
  if (loading && entries.length === 0) {
    return <PanelSkeleton lines={4} />;
  }

  if (error && entries.length === 0) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  const topThree = entries.slice(0, 3);
  const podiumOrder = [
    topThree[1] ? { entry: topThree[1], rank: 2, barClass: 'bg-cyan-neon h-20' } : null,
    topThree[0] ? { entry: topThree[0], rank: 1, barClass: 'bg-lime-neon h-28' } : null,
    topThree[2] ? { entry: topThree[2], rank: 3, barClass: 'bg-wicket-red h-14' } : null,
  ].filter(Boolean);

  return (
    <section
      aria-label="Leaderboard"
      className="rounded-2xl border border-stadium-border bg-stadium-surface p-4"
    >
      <h2 className="font-display text-2xl font-black uppercase leading-none tracking-tight">
        Leaderboard
      </h2>

      {entries.length === 0 ? (
        <p className="mt-3 text-xs text-ink-secondary">
          No predictions scored yet. Pick the next over to get on the board!
        </p>
      ) : (
        <>
          {showPodium && podiumOrder.length >= 2 && (
            <div className="mt-5 grid grid-cols-3 items-end gap-2.5">
              {podiumOrder.map((slot) => {
                const name = displayName(slot.entry, currentUserId);
                return (
                  <div key={slot.rank} className="flex flex-col items-center">
                    <span className="mb-1.5 max-w-full truncate text-xs font-bold text-ink-primary">
                      {name}
                    </span>
                    <div
                      className={`flex w-full items-center justify-center rounded-xl font-display text-3xl font-black text-stadium-bg ${slot.barClass}`}
                    >
                      {getPoints(slot.entry)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <ol className="mt-4 space-y-2">
            {entries.slice(0, 10).map((entry, idx) => {
              const isYou = Boolean(currentUserId && entry.userId === currentUserId);
              return (
                <li
                  key={entry.userId || idx}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                    isYou
                      ? 'border border-lime-neon/50 bg-lime-neon/10 font-bold text-lime-neon'
                      : 'text-ink-primary'
                  }`}
                >
                  <span className="truncate">
                    <span className="mr-2 text-ink-secondary">{idx + 1}.</span>
                    {displayName(entry, currentUserId)}
                  </span>
                  <span className="font-bold tabular-nums">{getPoints(entry)}</span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
