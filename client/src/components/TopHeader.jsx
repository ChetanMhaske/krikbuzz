import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function TopHeader({ isLive = true, onOpenLeaderboard = null }) {
  const { logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 border-b border-stadium-border/60 bg-stadium-bg/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="font-display text-[1.75rem] font-black uppercase leading-none tracking-tight"
        >
          KRIK<span className="text-lime-neon">BUZZ</span>
        </Link>

        {/* Mobile live indicator matching design/2-5 */}
        <div className="flex items-center gap-3 lg:hidden">
          {isLive && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-wicket-red">
              <span
                className="h-2 w-2 rounded-full bg-wicket-red animate-pulse"
                aria-hidden="true"
              />
              Live
            </span>
          )}
        </div>

        {/* Desktop nav links matching design/6 and design/7 */}
        <nav aria-label="Primary" className="hidden items-center gap-2 text-xs font-medium text-ink-secondary lg:flex">
          <Link to="/" className="transition hover:text-ink-primary">
            Matches
          </Link>
          <span aria-hidden="true">·</span>
          {onOpenLeaderboard ? (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="transition hover:text-ink-primary"
            >
              Leaderboard
            </button>
          ) : (
            <Link to="/match/demo" className="transition hover:text-ink-primary">
              Leaderboard
            </Link>
          )}
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={logout}
            className="transition hover:text-lime-neon"
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}
