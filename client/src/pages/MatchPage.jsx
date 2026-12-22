import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMatchSocket } from '../hooks/useMatchSocket';
import { getLeaderboard, getMatches } from '../services/api';
import { computeMatchSummary } from '../utils/cricket';
import TopHeader from '../components/TopHeader';
import { ErrorState, LoadingState } from '../components/StatusState';
import { MiniScoreStrip, Scoreboard } from '../components/match/Scoreboard';
import OverBarChart from '../components/match/OverBarChart';
import BallFeed, { RecentBallChips, WicketBanner } from '../components/match/BallFeed';
import PredictionPanel from '../components/match/PredictionPanel';
import Leaderboard from '../components/match/Leaderboard';
import ChatPanel from '../components/match/ChatPanel';
import AskPanel from '../components/match/AskPanel';

const MOBILE_TABS = [
  { id: 'live', label: 'Live' },
  { id: 'chat', label: 'Chat' },
  { id: 'ask', label: 'Ask' },
  { id: 'ranks', label: 'Ranks' },
];

export default function MatchPage() {
  const { id: matchId } = useParams();
  const { user } = useAuth();
  const leaderboardRef = useRef(null);

  const [activeTab, setActiveTab] = useState('live');
  const [matchMeta, setMatchMeta] = useState(null);
  const [metaError, setMetaError] = useState('');
  const [metaLoading, setMetaLoading] = useState(true);

  const [initialLeaderboard, setInitialLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState('');

  const {
    balls,
    status: wsStatus,
    error: wsError,
    chatMessages,
    leaderboard: liveLeaderboard,
    reconnect,
  } = useMatchSocket(matchId);

  const loadMatchMeta = useCallback(async () => {
    setMetaLoading(true);
    setMetaError('');
    try {
      const data = await getMatches();
      const found = (data?.matches || []).find((m) => m.id === matchId);
      if (!found) {
        setMetaError(`Match "${matchId}" was not found.`);
        setMatchMeta(null);
      } else {
        setMatchMeta(found);
      }
    } catch (err) {
      setMetaError(err.friendlyMessage || 'Could not load match details.');
    } finally {
      setMetaLoading(false);
    }
  }, [matchId]);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError('');
    try {
      const data = await getLeaderboard(matchId);
      setInitialLeaderboard(Array.isArray(data?.entries) ? data.entries : data?.leaderboard || []);
    } catch (err) {
      // Gracefully keep UI usable before leaderboard endpoint is added on backend.
      if (err.response?.status === 404) {
        setInitialLeaderboard([]);
      } else {
        setLeaderboardError(err.friendlyMessage || 'Could not load leaderboard.');
      }
    } finally {
      setLeaderboardLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadMatchMeta();
    loadLeaderboard();
  }, [loadMatchMeta, loadLeaderboard]);

  const summary = useMemo(
    () => computeMatchSummary(balls, matchMeta?.innings || 1),
    [balls, matchMeta?.innings]
  );

  const leaderboardEntries = liveLeaderboard.length > 0 ? liveLeaderboard : initialLeaderboard;

  const battingTeam = useMemo(() => {
    if (!matchMeta?.teams) return matchId === 'demo' ? 'India' : 'Home XI';
    return summary.innings % 2 === 1 ? matchMeta.teams.home : matchMeta.teams.away;
  }, [matchMeta, matchId, summary.innings]);

  const handleOpenLeaderboard = () => {
    setActiveTab('ranks');
    if (leaderboardRef.current) {
      leaderboardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (metaLoading && !matchMeta && balls.length === 0) {
    return (
      <div className="min-h-screen bg-stadium-bg text-ink-primary">
        <TopHeader />
        <main className="mx-auto max-w-5xl px-4 py-8">
          <LoadingState message="Connecting to match centre..." />
        </main>
      </div>
    );
  }

  if (metaError && !matchMeta) {
    return (
      <div className="min-h-screen bg-stadium-bg text-ink-primary">
        <TopHeader isLive={false} />
        <main className="mx-auto max-w-xl px-4 py-8">
          <ErrorState message={metaError} onRetry={loadMatchMeta} />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stadium-bg text-ink-primary pb-24 lg:pb-10">
      <TopHeader
        isLive={matchMeta?.status === 'live' || wsStatus === 'connected'}
        onOpenLeaderboard={handleOpenLeaderboard}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        {/* Connection status banner for reconnect / socket errors */}
        {(wsStatus === 'reconnecting' || wsStatus === 'error') && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-wicket-red/50 bg-wicket-red/10 px-4 py-2.5 text-xs font-medium text-wicket-red"
          >
            <span>
              {wsError || 'Connection lost. Catching up with missed balls...'}
            </span>
            <button
              type="button"
              onClick={reconnect}
              className="shrink-0 rounded-lg bg-lime-neon px-3 py-1 text-xs font-bold text-stadium-bg transition hover:bg-lime-hover"
            >
              Retry
            </button>
          </div>
        )}

        {/* MOBILE / TABLET (< lg): Single column switched by bottom tabs */}
        <div className="space-y-4 lg:hidden">
          {activeTab === 'live' && (
            <>
              <Scoreboard
                summary={summary}
                battingTeam={battingTeam}
                isLive={matchMeta?.status === 'live'}
              />
              <RecentBallChips balls={summary.recentBalls} />
              <OverBarChart oversChart={summary.oversChart} />
              <WicketBanner ball={summary.latestWicket} />
              <BallFeed
                balls={balls}
                loading={wsStatus === 'connecting' && balls.length === 0}
              />
              <PredictionPanel
                matchId={matchId}
                innings={summary.innings}
                targetOver={summary.nextPredictOver}
              />
            </>
          )}

          {activeTab === 'chat' && (
            <>
              <MiniScoreStrip summary={summary} />
              <ChatPanel
                matchId={matchId}
                socketMessages={chatMessages}
                currentUserId={user?.id}
              />
            </>
          )}

          {activeTab === 'ask' && (
            <>
              <PredictionPanel
                matchId={matchId}
                innings={summary.innings}
                targetOver={summary.nextPredictOver}
              />
              <AskPanel matchId={matchId} idSuffix="mobile" />
            </>
          )}

          {activeTab === 'ranks' && (
            <Leaderboard
              entries={leaderboardEntries}
              currentUserId={user?.id}
              loading={leaderboardLoading}
              error={leaderboardError}
              onRetry={loadLeaderboard}
              showPodium
            />
          )}
        </div>

        {/* DESKTOP (>= lg): 3-column match centre matching design/6 */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:items-start lg:gap-5">
          {/* Left column: Predict + Leaderboard */}
          <aside className="space-y-5 lg:col-span-3">
            <PredictionPanel
              matchId={matchId}
              innings={summary.innings}
              targetOver={summary.nextPredictOver}
            />
            <div ref={leaderboardRef}>
              <Leaderboard
                entries={leaderboardEntries}
                currentUserId={user?.id}
                loading={leaderboardLoading}
                error={leaderboardError}
                onRetry={loadLeaderboard}
              />
            </div>
          </aside>

          {/* Center column: Scoreboard + recent balls + chart + wicket alert + feed */}
          <section className="space-y-4 lg:col-span-6">
            <Scoreboard
              summary={summary}
              battingTeam={battingTeam}
              isLive={matchMeta?.status === 'live'}
            />
            <RecentBallChips balls={summary.recentBalls} />
            <OverBarChart oversChart={summary.oversChart} />
            <WicketBanner ball={summary.latestWicket} />
            <BallFeed
              balls={balls}
              loading={wsStatus === 'connecting' && balls.length === 0}
            />
          </section>

          {/* Right column: Fan chat + Ask the match */}
          <aside className="space-y-5 lg:col-span-3">
            <ChatPanel
              matchId={matchId}
              socketMessages={chatMessages}
              currentUserId={user?.id}
              compact
            />
            <AskPanel matchId={matchId} idSuffix="desktop" />
          </aside>
        </div>
      </main>

      {/* Mobile bottom tabs matching design/3, 4, 5 */}
      <nav
        role="tablist"
        aria-label="Match sections"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-stadium-border/70 bg-stadium-bg/95 px-3 py-2.5 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-2">
          {MOBILE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-lime-neon text-stadium-bg shadow-lime'
                    : 'border border-stadium-border bg-stadium-surface text-ink-primary hover:border-ink-secondary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
