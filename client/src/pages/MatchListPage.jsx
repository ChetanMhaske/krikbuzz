import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMatches } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusState';

export default function MatchListPage() {
  const { user, logout } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMatches();
      setMatches(Array.isArray(data?.matches) ? data.matches : []);
    } catch (err) {
      setError(err.friendlyMessage || 'Could not load matches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  return (
    <main className="min-h-screen bg-stadium-bg text-ink-primary">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <span className="font-display text-2xl font-black uppercase tracking-tight">
          KRIK<span className="text-lime-neon">BUZZ</span>
        </span>
        <div className="flex items-center gap-4 text-xs text-ink-secondary">
          <span className="hidden sm:inline">{user?.name}</span>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-stadium-border px-3 py-1.5 font-semibold text-ink-primary transition hover:border-lime-neon"
          >
            Log out
          </button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl px-5 pb-12">
        {loading && <LoadingState message="Loading live matches..." />}
        {!loading && error && <ErrorState message={error} onRetry={loadMatches} />}
        {!loading && !error && matches.length === 0 && (
          <EmptyState
            title="No matches yet"
            description="Check back soon when the demo match goes live."
          />
        )}
        {!loading && !error && matches.length > 0 && (
          <div className="space-y-4">
            {matches.map((match) => (
              <article
                key={match.id}
                className="rounded-2xl border border-wicket-red/60 bg-stadium-surface p-5 shadow-wicket"
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 uppercase tracking-wider text-wicket-red">
                    <span
                      className="h-2 w-2 rounded-full bg-wicket-red animate-pulse"
                      aria-hidden="true"
                    />
                    {match.status}
                  </span>
                  <span className="text-ink-secondary">Innings {match.innings}</span>
                </div>

                <div className="mt-3">
                  <p className="font-display text-3xl font-black uppercase leading-none">
                    {match.teams?.home || 'Home XI'}
                  </p>
                  <p className="mt-1 font-display text-3xl font-black uppercase leading-none text-ink-muted">
                    {match.teams?.away || 'Away XI'}
                  </p>
                </div>

                <Link
                  to={`/match/${match.id}`}
                  className="mt-5 block w-full rounded-xl bg-lime-neon px-5 py-3 text-center text-sm font-extrabold text-stadium-bg transition hover:bg-lime-hover"
                >
                  Watch live
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
