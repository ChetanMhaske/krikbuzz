import { useState } from 'react';
import { submitPrediction } from '../../services/api';

const BUCKETS = [
  { value: '0-5', label: '0–5' },
  { value: '6-10', label: '6–10' },
  { value: '11+', label: '11+' },
];

export default function PredictionPanel({ matchId, innings, targetOver }) {
  const [selectedByOver, setSelectedByOver] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const overKey = `${innings}-${targetOver}`;
  const savedBucket = selectedByOver[overKey] || null;

  const handlePredict = async (bucket) => {
    setError('');
    setFeedback('');
    setSubmitting(true);

    try {
      await submitPrediction(matchId, { innings, over: targetOver, bucket });
      setSelectedByOver((prev) => ({ ...prev, [overKey]: bucket }));
      setFeedback(`Prediction locked: ${bucket} runs for over ${targetOver}.`);
    } catch (err) {
      const status = err.response?.status;
      if (status === 404) {
        setError('Predictions API is not enabled on the server yet.');
      } else {
        setError(err.friendlyMessage || 'Could not save prediction.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label={`Predict over ${targetOver}`}
      className="rounded-2xl border border-stadium-border bg-stadium-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-black uppercase leading-none tracking-tight">
          Predict over {targetOver}
        </h2>
        <span
          className={`text-xs font-bold ${
            savedBucket ? 'text-cyan-neon' : 'text-lime-neon'
          }`}
        >
          {savedBucket ? 'Saved' : 'Open'}
        </span>
      </div>

      <div
        role="group"
        aria-label="Predicted runs bucket"
        className="mt-3.5 grid grid-cols-3 gap-2"
      >
        {BUCKETS.map((bucket) => {
          const isSelected = savedBucket === bucket.value;
          return (
            <button
              key={bucket.value}
              type="button"
              disabled={submitting || Boolean(savedBucket)}
              aria-pressed={isSelected}
              onClick={() => handlePredict(bucket.value)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed ${
                isSelected
                  ? 'border-lime-neon bg-lime-neon text-stadium-bg shadow-lime'
                  : 'border-stadium-border bg-stadium-bg/70 text-ink-primary hover:border-lime-neon disabled:opacity-60'
              }`}
            >
              {bucket.label}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-ink-secondary">
        Exact: 10 pts · Next bucket: 3 pts
      </p>

      {feedback && (
        <p role="status" className="mt-2 text-xs font-medium text-lime-neon">
          {feedback}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-wicket-red">
          {error}
        </p>
      )}
    </section>
  );
}
