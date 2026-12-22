export function LoadingState({ message = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-2xl border border-stadium-border bg-stadium-surface p-8 text-center"
    >
      <div className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-stadium-border border-t-lime-neon" />
      <p className="text-sm text-ink-secondary">{message}</p>
    </div>
  );
}

export function MatchCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-stadium-border bg-stadium-surface p-5"
    >
      <div className="flex items-center justify-between">
        <div className="h-3 w-14 rounded bg-stadium-elevated" />
        <div className="h-3 w-20 rounded bg-stadium-elevated" />
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-36 rounded bg-stadium-elevated" />
          <div className="h-8 w-28 rounded bg-stadium-elevated" />
        </div>
        <div className="h-10 w-20 rounded bg-stadium-elevated" />
      </div>
      <div className="mt-5 h-11 w-full rounded-xl bg-stadium-elevated" />
    </div>
  );
}

export function PanelSkeleton({ lines = 3 }) {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse space-y-2.5 rounded-2xl border border-stadium-border bg-stadium-surface p-4"
    >
      <div className="h-4 w-28 rounded bg-stadium-elevated" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div key={idx} className="h-3 w-full rounded bg-stadium-elevated" />
      ))}
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description }) {
  return (
    <div className="rounded-2xl border border-stadium-border bg-stadium-surface p-6 text-center">
      <p className="font-display text-2xl font-extrabold uppercase tracking-wide text-ink-primary">
        {title}
      </p>
      {description && <p className="mt-1.5 text-sm text-ink-secondary">{description}</p>}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-wicket-red/50 bg-wicket-red/10 p-5 text-center"
    >
      <p className="text-sm font-medium text-wicket-red">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-xl bg-lime-neon px-5 py-2.5 text-sm font-bold text-stadium-bg transition hover:bg-lime-hover"
        >
          Retry
        </button>
      )}
    </div>
  );
}
