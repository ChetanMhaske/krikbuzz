import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const BALL_BADGES = [
  { label: '4', name: 'Boundary four', className: 'bg-cyan-neon text-stadium-bg' },
  { label: '6', name: 'Six runs', className: 'bg-lime-neon text-stadium-bg' },
  { label: 'W', name: 'Wicket', className: 'bg-wicket-red text-stadium-bg' },
];

export default function LoginPage() {
  const { isAuthenticated, login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const isSignup = mode === 'signup';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (isSignup && !trimmedName) {
      setError('Please enter your name.');
      return;
    }

    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (isSignup && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        await signup({ name: trimmedName, email: trimmedEmail, password });
      } else {
        await login({ email: trimmedEmail, password });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.friendlyMessage || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-stadium-bg text-ink-primary flex flex-col">
      {/* Desktop brand bar */}
      <header className="hidden lg:flex items-center justify-between px-10 pt-7">
        <span className="font-display text-3xl font-black uppercase tracking-tight">
          KRIK<span className="text-lime-neon">BUZZ</span>
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-wicket-red">
          <span className="h-2 w-2 rounded-full bg-wicket-red animate-pulse" aria-hidden="true" />
          Live Match Centre
        </span>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-5 py-8 sm:px-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-12">
        {/* Hero section matching design/1 · Login Signup.png and design/7 · Desktop home + login.png */}
        <section className="lg:col-span-7">
          <div className="mb-6 lg:hidden">
            <span className="font-display text-2xl font-black uppercase tracking-tight">
              KRIK<span className="text-lime-neon">BUZZ</span>
            </span>
          </div>

          <h1 className="font-display text-[4.4rem] font-black uppercase leading-[0.88] tracking-tight sm:text-8xl lg:text-[5.8rem]">
            <span className="block lg:inline">EVERY </span>
            <span className="block lg:inline">BALL. </span>
            <span className="block text-lime-neon lg:inline">LIVE.</span>
          </h1>

          <div
            className="mt-6 flex items-center gap-3"
            aria-label="Key match moments: four, six, and wicket"
          >
            {BALL_BADGES.map((badge) => (
              <span
                key={badge.label}
                aria-label={badge.name}
                className={`flex h-11 w-11 items-center justify-center rounded-full font-display text-2xl font-black ${badge.className}`}
              >
                {badge.label}
              </span>
            ))}
          </div>

          <p className="mt-4 text-sm text-ink-secondary sm:text-base">
            Predict the over. Beat the other fans.
          </p>

          {/* Desktop highlight card inspired by design/7 */}
          <div className="mt-8 hidden max-w-xl rounded-2xl border border-wicket-red/60 bg-stadium-surface/90 p-5 shadow-wicket lg:block">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 uppercase tracking-wider text-wicket-red">
                <span className="h-2 w-2 rounded-full bg-wicket-red animate-pulse" aria-hidden="true" />
                Live
              </span>
              <span className="text-ink-secondary">Always-on demo match</span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-4">
              <div>
                <p className="font-display text-3xl font-black uppercase leading-none text-ink-primary">
                  INDIA
                </p>
                <p className="mt-1 font-display text-3xl font-black uppercase leading-none text-ink-muted">
                  AUSTRALIA
                </p>
              </div>
              <p className="font-display text-xl font-bold uppercase tracking-wide text-lime-neon">
                Sub-1s updates
              </p>
            </div>
          </div>
        </section>

        {/* Auth card */}
        <section
          aria-label={isSignup ? 'Sign up form' : 'Log in form'}
          className="mt-10 w-full lg:col-span-5 lg:mt-0 lg:rounded-2xl lg:border lg:border-stadium-border lg:bg-stadium-surface/90 lg:p-6"
        >
          {/* Segmented mode toggle */}
          <div
            role="group"
            aria-label="Authentication mode"
            className="mb-5 grid grid-cols-2 gap-2.5"
          >
            <button
              type="button"
              aria-pressed={!isSignup}
              onClick={() => switchMode('login')}
              className={`rounded-xl px-4 py-3 text-sm font-bold transition ${
                !isSignup
                  ? 'bg-lime-neon text-stadium-bg shadow-lime'
                  : 'border border-stadium-border bg-stadium-surface text-ink-primary hover:border-ink-secondary'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              aria-pressed={isSignup}
              onClick={() => switchMode('signup')}
              className={`rounded-xl px-4 py-3 text-sm font-bold transition ${
                isSignup
                  ? 'bg-lime-neon text-stadium-bg shadow-lime'
                  : 'border border-stadium-border bg-stadium-surface text-ink-primary hover:border-ink-secondary'
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {isSignup && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-medium text-ink-secondary"
                >
                  Name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your display name"
                  required
                  maxLength={100}
                  className="w-full rounded-xl border border-stadium-border bg-stadium-bg/70 px-4 py-3.5 text-sm text-ink-primary placeholder:text-ink-muted transition focus:border-lime-neon focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-medium text-ink-secondary"
              >
                Email
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="fan@krikbuzz.live"
                required
                className="w-full rounded-xl border border-stadium-border bg-stadium-bg/70 px-4 py-3.5 text-sm text-ink-primary placeholder:text-ink-muted transition focus:border-lime-neon focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-medium text-ink-secondary"
              >
                Password
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'}
                required
                minLength={isSignup ? 8 : undefined}
                className="w-full rounded-xl border border-stadium-border bg-stadium-bg/70 px-4 py-3.5 text-sm text-ink-primary placeholder:text-ink-muted transition focus:border-lime-neon focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-wicket-red/50 bg-wicket-red/10 px-4 py-3 text-sm text-wicket-red"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-xl bg-lime-neon px-5 py-4 text-sm font-extrabold text-stadium-bg shadow-lime transition hover:bg-lime-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? isSignup
                  ? 'Creating account...'
                  : 'Entering stadium...'
                : 'Enter the stadium'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
