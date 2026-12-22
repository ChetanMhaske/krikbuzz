import { useState } from 'react';
import { askMatch } from '../../services/api';

export default function AskPanel({ matchId, idSuffix = 'main' }) {
  const [question, setQuestion] = useState('');
  const [lastQuestion, setLastQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;

    setLoading(true);
    setError('');
    setLastQuestion(trimmed);
    setAnswer('');

    try {
      const data = await askMatch(matchId, trimmed);
      setAnswer(data?.answer || 'No answer returned.');
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Ask the match API is not enabled on the server yet.');
      } else {
        setError(err.friendlyMessage || 'Could not get an answer right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Ask the match"
      className="rounded-2xl border border-stadium-border bg-stadium-surface p-4"
    >
      <h2 className="font-display text-2xl font-black uppercase leading-none tracking-tight">
        Ask the match
      </h2>

      <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
        <div>
          <label
            htmlFor={`ask-input-${idSuffix}`}
            className="mb-1 block text-xs font-medium text-ink-secondary"
          >
            Your question
          </label>
          <input
            id={`ask-input-${idSuffix}`}
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={300}
            placeholder="Who is the top scorer?"
            className="w-full rounded-xl border border-stadium-border bg-stadium-bg/70 px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-lime-neon focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="w-full rounded-xl bg-lime-neon px-4 py-2.5 text-sm font-extrabold text-stadium-bg shadow-lime transition hover:bg-lime-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Checking stats...' : 'Ask'}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-wicket-red/50 bg-wicket-red/10 px-3.5 py-2.5 text-xs font-medium text-wicket-red"
        >
          {error}
        </div>
      )}

      {answer ? (
        <div
          role="status"
          className="mt-3 rounded-xl border border-stadium-border bg-stadium-bg/60 p-3 text-sm"
        >
          <p className="text-xs italic text-ink-secondary">“{lastQuestion}”</p>
          <p className="mt-1 text-ink-primary">{answer}</p>
        </div>
      ) : (
        !loading &&
        !error && (
          <p className="mt-3 text-xs text-ink-muted">
            Try: “Who is the top scorer?” or “How many wickets fell?”
          </p>
        )
      )}
    </section>
  );
}
