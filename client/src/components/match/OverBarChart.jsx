export default function OverBarChart({ oversChart = [] }) {
  const maxRuns = Math.max(10, ...oversChart.map((o) => o.runs));

  return (
    <section
      aria-label="Runs per over chart"
      className="rounded-2xl border border-stadium-border bg-stadium-surface p-4"
    >
      <p className="text-xs font-medium text-ink-secondary">
        Runs per over · red marks a wicket
      </p>

      {oversChart.length === 0 ? (
        <div className="mt-4 flex h-20 items-center justify-center rounded-xl border border-dashed border-stadium-border text-xs text-ink-muted">
          Over chart will appear after the first ball
        </div>
      ) : (
        <div
          className="mt-4 flex h-20 items-end gap-2"
          role="img"
          aria-label={`Runs per over for the last ${oversChart.length} overs`}
        >
          {oversChart.map((item) => {
            const pct = Math.max(14, Math.round((item.runs / maxRuns) * 100));
            return (
              <div
                key={item.over}
                title={`Over ${item.over + 1}: ${item.runs} runs${item.hasWicket ? ' (wicket)' : ''}`}
                className="flex h-full flex-1 flex-col items-center justify-end"
              >
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-full rounded-t-md transition-all duration-300 ${
                    item.hasWicket ? 'bg-wicket-red' : 'bg-cyan-neon'
                  }`}
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
