import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBallsSince, getMatches } from '../services/api';
import { computeMatchSummary, getShortName } from '../utils/cricket';
import TopHeader from '../components/TopHeader';
import { EmptyState, ErrorState, MatchCardSkeleton } from '../components/StatusState';

export default function HomePage() {
  const [matches, setMatches] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMatches();
      const list = Array.isArray(data?.matches) ? data.matches : [];
      setMatches(list);

      // Hydrate live score summaries without failing the whole page if one call errors.
      const liveMatches = list.filter((m) => m.status === 'live');
      const results = await Promise.allSettled(
        liveMatches.map(async (m) => {
          const ballData = await getBallsSince(m.id, 0);
          return [m.id, computeMatchSummary(ballData?.balls || [], m.innings || 1)];
        })
      );

      const nextSummaries = {};
      for (const result of results) {
        if (result.status === 'fulfilled') {
          const [matchId, summary] = result.value;
          nextSummaries[matchId] = summary;
        }
      }
      setSummaries(nextSummaries);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load matches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const liveMatches = matches.filter((m) => m.status === 'live');
  const otherMatches = matches.filter((m) => m.status !== 'live');

  return (
    <div className="min-h-screen bg-stadium-bg text-ink-primary">
      <TopHeader isLive={liveMatches.length > 0} />

      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        {loading && (
          <div className="space-y-4" aria-label="Loading matches">
            <MatchCardSkeleton />
            <MatchCardSkeleton />
          </div>
        )}

        {!loading && error && <ErrorState message={error} onRetry={loadMatches} />}

        {!loading && !error && matches.length === 0 && (
          <EmptyState
            title="No matches yet"
            description="When a match goes live, it will appear right here."
          />
        )}

        {!loading && !error && matches.length > 0 && (
          <div className="space-y-7">
            {/* Live match cards matching design/2 · Match list.png */}
            {liveMatches.length > 0 && (
              <section aria-label="Live matches" className="space-y-4">
                {liveMatches.map((match) => {
                  const summary = summaries[match.id];
                  const striker = summary?.batters?.[0];
                  const homeTeam = match.teams?.home || 'Home XI';
                  const awayTeam = match.teams?.away || 'Away XI';

                  return (
                    <article
                      key={match.id}
                      className="rounded-2xl border border-wicket-red/75 bg-stadium-surface p-5 shadow-wicket"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5 uppercase tracking-wider text-wicket-red">
                          <span
                            className="h-2 w-2 rounded-full bg-wicket-red animate-pulse"
                            aria-hidden="true"
                          />
                          Live
                        </span>
                        <span className="text-ink-secondary">
                          {match.id === 'demo' ? 'Demo match' : `Innings ${match.innings}`}
                        </span>
                      </div>

                      <div className="mt-3 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h2 className="truncate font-display text-4xl font-black uppercase leading-none tracking-tight sm:text-5xl">
                            {homeTeam}
                          </h2>
                          <p className="mt-1 truncate font-display text-4xl font-black uppercase leading-none tracking-tight text-ink-muted sm:text-5xl">
                            {awayTeam}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="font-display text-4xl font-black leading-none text-lime-neon sm:text-5xl">
                            {summary ? `${summary.runs}/${summary.wickets}` : '—'}
                          </p>
                          <p className="mt-2 text-xs text-ink-secondary">
                            {summary && summary.innings === 1 ? 'Yet to bat' : `Innings ${summary?.innings || match.innings}`}
                          </p>
                        </div>
                      </div>

                      {summary && (
                        <p className="mt-3 text-xs font-semibold text-cyan-neon sm:text-sm">
                          {summary.overs} overs
                          {striker ? ` · ${getShortName(striker.name)} ${striker.runs}*` : ''}
                        </p>
                      )}

                      <Link
                        to={`/match/${encodeURIComponent(match.id)}`}
                        className="mt-4 block w-full rounded-xl bg-lime-neon px-5 py-3.5 text-center text-sm font-extrabold text-stadium-bg shadow-lime transition hover:bg-lime-hover"
                      >
                        Watch live
                      </Link>
                    </article>
                  );
                })}
              </section>
            )}

            {/* Up next / other matches */}
            <section aria-label="Up next">
              <h2 className="font-display text-3xl font-black uppercase tracking-tight">
                Up next
              </h2>

              {otherMatches.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-stadium-border bg-stadium-surface px-5 py-4 text-sm text-ink-secondary">
                  No upcoming matches scheduled yet.
                </div>
              ) : (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {otherMatches.map((match) => (
                    <Link
                      key={match.id}
                      to={`/match/${encodeURIComponent(match.id)}`}
                      className="block rounded-2xl border border-stadium-border bg-stadium-surface p-4 transition hover:border-lime-neon/60"
                    >
                      <p className="font-semibold text-ink-primary">
                        {match.teams?.home || 'Home XI'} vs {match.teams?.away || 'Away XI'}
                      </p>
                      <p className="mt-1 text-xs capitalize text-ink-secondary">
                        {match.status.replace('_', ' ')}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
