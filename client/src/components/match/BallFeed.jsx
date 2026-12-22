import { formatDeliveryText, getBallBadge } from '../../utils/cricket';
import { EmptyState } from '../StatusState';

export function RecentBallChips({ balls = [] }) {
  if (balls.length === 0) return null;

  return (
    <div
      aria-label="Last 6 deliveries"
      className="flex items-center justify-between gap-2 overflow-x-auto py-1"
    >
      {balls.map((ball) => {
        const badge = getBallBadge(ball);
        return (
          <span
            key={ball.seq}
            title={`${ball.over}.${ball.ballNo}: ${formatDeliveryText(ball)}`}
            className={`flex h-11 min-w-[2.75rem] flex-1 max-w-[3.25rem] items-center justify-center rounded-full font-display text-xl font-black transition ${badge.className}`}
          >
            {badge.text}
          </span>
        );
      })}
    </div>
  );
}

export function WicketBanner({ ball }) {
  if (!ball) return null;

  return (
    <div
      role="alert"
      className="rounded-2xl bg-wicket-red px-5 py-3.5 text-stadium-bg shadow-wicket"
    >
      <p className="font-display text-2xl font-black uppercase leading-none">
        Wicket!
      </p>
      <p className="mt-1 text-sm font-semibold">
        {ball.over}.{ball.ballNo} {formatDeliveryText(ball)}
      </p>
    </div>
  );
}

export default function BallFeed({ balls = [], loading = false }) {
  const reversed = [...balls].reverse().slice(0, 18);

  if (loading && reversed.length === 0) {
    return (
      <div className="space-y-2.5" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-2xl border border-stadium-border bg-stadium-surface"
          />
        ))}
      </div>
    );
  }

  if (reversed.length === 0) {
    return (
      <EmptyState
        title="Waiting for first ball"
        description="Deliveries stream here automatically as soon as the bowler runs in."
      />
    );
  }

  return (
    <section aria-label="Ball by ball feed">
      <ul className="space-y-2.5">
        {reversed.map((ball) => {
          const badge = getBallBadge(ball);
          return (
            <li
              key={ball.seq}
              className="flex items-start gap-3 rounded-2xl border border-stadium-border bg-stadium-surface px-4 py-3 text-sm"
            >
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-base font-black ${badge.className}`}
              >
                {badge.text}
              </span>
              <div className="min-w-0 flex-1">
                <p className="leading-snug text-ink-primary">
                  <span className="mr-2 font-semibold text-ink-secondary">
                    {ball.over}.{ball.ballNo}
                  </span>
                  {formatDeliveryText(ball)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
