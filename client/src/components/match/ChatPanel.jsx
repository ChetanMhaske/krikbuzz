import { useMemo, useState } from 'react';
import { sendChat } from '../../services/api';

const QUICK_EMOJIS = ['🔥', '👏', '😱', '🏏'];

export default function ChatPanel({
  matchId,
  socketMessages = [],
  currentUserId,
  compact = false,
}) {
  const [text, setText] = useState('');
  const [localMessages, setLocalMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [statusError, setStatusError] = useState('');

  const messages = useMemo(() => {
    const merged = [...socketMessages, ...localMessages];
    const seen = new Set();
    const out = [];
    for (const msg of merged) {
      const key = msg.id || msg._id;
      if (key) {
        if (seen.has(key)) continue;
        seen.add(key);
      }
      out.push(msg);
    }
    return out.slice(-40);
  }, [socketMessages, localMessages]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    setStatusError('');
    setSending(true);
    try {
      const data = await sendChat(matchId, trimmed);
      const saved = data?.message || data?.chat;
      if (saved) {
        setLocalMessages((prev) => [...prev, saved]);
      }
      setText('');
    } catch (err) {
      const code = err.response?.status;
      if (code === 422) {
        setStatusError('Message blocked by moderation');
      } else if (code === 429) {
        setStatusError('Too fast! Limit: 5 messages per 10 seconds.');
      } else if (code === 404) {
        setStatusError('Chat API is not enabled on the server yet.');
      } else {
        setStatusError(err.friendlyMessage || 'Could not send message.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-label="Fan chat"
      className="flex flex-col rounded-2xl border border-stadium-border bg-stadium-surface p-4"
    >
      <h2 className="font-display text-2xl font-black uppercase leading-none tracking-tight">
        Fan chat
      </h2>

      <div
        className={`mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1 ${
          compact ? 'max-h-56 min-h-[7rem]' : 'min-h-[16rem] max-h-[52vh]'
        }`}
      >
        {messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-muted">
            No messages yet. Start the banter!
          </p>
        ) : (
          messages.map((msg, idx) => {
            const msgUserId = msg.userId || msg.user?.id;
            const isYou = Boolean(currentUserId && msgUserId === currentUserId);
            const author = isYou ? 'You' : msg.userName || msg.user?.name || 'Fan';
            return (
              <div
                key={msg.id || msg._id || idx}
                className={`flex ${isYou ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                    isYou
                      ? 'bg-lime-neon text-stadium-bg'
                      : 'bg-stadium-elevated text-ink-primary'
                  }`}
                >
                  <p
                    className={`text-[11px] font-bold ${
                      isYou ? 'text-stadium-bg/80' : 'text-ink-primary'
                    }`}
                  >
                    {author}
                  </p>
                  <p className="break-words">{msg.text}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {statusError && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-wicket-red/50 bg-wicket-red/10 px-3.5 py-2.5 text-xs font-medium text-wicket-red"
        >
          {statusError}
        </div>
      )}

      {/* Quick emoji buttons matching design/4 */}
      {!compact && (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`Insert ${emoji}`}
              onClick={() => setText((prev) => `${prev}${prev ? ' ' : ''}${emoji}`)}
              className="rounded-xl border border-stadium-border bg-stadium-bg/60 py-2 text-lg transition hover:border-lime-neon"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
        <div>
          <label
            htmlFor={`chat-input-${compact ? 'desktop' : 'mobile'}`}
            className="mb-1 block text-xs font-medium text-ink-secondary"
          >
            Message{compact ? '' : ' (5 per 10 seconds)'}
          </label>
          <input
            id={`chat-input-${compact ? 'desktop' : 'mobile'}`}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Say something about the match..."
            className="w-full rounded-xl border border-stadium-border bg-stadium-bg/70 px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-lime-neon focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="w-full rounded-xl bg-lime-neon px-4 py-2.5 text-sm font-extrabold text-stadium-bg shadow-lime transition hover:bg-lime-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  );
}
