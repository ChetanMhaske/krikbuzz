export function isLegalBall(ball) {
  return ball?.extraType !== 'wide' && ball?.extraType !== 'noball';
}

export function getBallTotalRuns(ball) {
  return (ball?.runs || 0) + (ball?.extraRuns || 0);
}

export function formatOvers(legalBalls) {
  const safe = Math.max(0, legalBalls || 0);
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

export function getShortName(name = '') {
  const parts = String(name).trim().split(/\s+/);
  return parts[parts.length - 1] || name;
}

export function computeMatchSummary(balls = [], fallbackInnings = 1) {
  if (!Array.isArray(balls) || balls.length === 0) {
    return {
      innings: fallbackInnings,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      overs: '0.0',
      runRate: '0.00',
      currentOver: 0,
      nextPredictOver: 1,
      recentBalls: [],
      latestWicket: null,
      batters: [],
      bowler: null,
      oversChart: [],
      inningsBalls: [],
    };
  }

  const innings = balls[balls.length - 1].innings || fallbackInnings;
  const inningsBalls = balls.filter((b) => b.innings === innings);

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  const batterMap = new Map();
  const bowlerMap = new Map();
  const overMap = new Map();

  for (const ball of inningsBalls) {
    const totalRuns = getBallTotalRuns(ball);
    const legal = isLegalBall(ball);

    runs += totalRuns;
    if (ball.wicket) wickets += 1;
    if (legal) legalBalls += 1;

    // Batter stats (wides don't count as balls faced by the batter)
    if (ball.batter) {
      const bStat = batterMap.get(ball.batter) || {
        name: ball.batter,
        runs: 0,
        balls: 0,
        out: false,
        lastSeq: 0,
      };
      bStat.runs += ball.runs || 0;
      if (ball.extraType !== 'wide') {
        bStat.balls += 1;
      }
      if (ball.wicket) {
        bStat.out = true;
      }
      bStat.lastSeq = ball.seq;
      batterMap.set(ball.batter, bStat);
    }

    // Bowler stats (byes and legbyes are not charged to the bowler)
    if (ball.bowler) {
      const bwStat = bowlerMap.get(ball.bowler) || {
        name: ball.bowler,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        lastSeq: 0,
      };
      const chargedToBowler =
        ball.extraType === 'bye' || ball.extraType === 'legbye' ? 0 : totalRuns;
      bwStat.runs += chargedToBowler;
      if (legal) bwStat.legalBalls += 1;
      if (ball.wicket) bwStat.wickets += 1;
      bwStat.lastSeq = ball.seq;
      bowlerMap.set(ball.bowler, bwStat);
    }

    // Runs per over chart data
    const overIdx = ball.over ?? 0;
    const oStat = overMap.get(overIdx) || { over: overIdx, runs: 0, hasWicket: false };
    oStat.runs += totalRuns;
    if (ball.wicket) oStat.hasWicket = true;
    overMap.set(overIdx, oStat);
  }

  const runRateNum = legalBalls > 0 ? (runs / legalBalls) * 6 : 0;
  const currentOver = Math.floor(legalBalls / 6);
  const recentBalls = inningsBalls.slice(-6);

  // Surface a wicket banner when any of the last 2 balls was a wicket
  const tail = inningsBalls.slice(-2);
  const latestWicket = [...tail].reverse().find((b) => b.wicket) || null;

  const activeBatters = Array.from(batterMap.values())
    .filter((b) => !b.out)
    .sort((a, b) => b.lastSeq - a.lastSeq)
    .slice(0, 2);

  const batters =
    activeBatters.length > 0
      ? activeBatters
      : Array.from(batterMap.values())
          .sort((a, b) => b.lastSeq - a.lastSeq)
          .slice(0, 2);

  const latestBall = inningsBalls[inningsBalls.length - 1];
  const rawBowler = latestBall?.bowler ? bowlerMap.get(latestBall.bowler) : null;
  const bowler = rawBowler
    ? {
        name: rawBowler.name,
        wickets: rawBowler.wickets,
        runs: rawBowler.runs,
        overs: formatOvers(rawBowler.legalBalls),
      }
    : null;

  const oversChart = Array.from(overMap.values())
    .sort((a, b) => a.over - b.over)
    .slice(-10);

  return {
    innings,
    runs,
    wickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate: runRateNum.toFixed(2),
    currentOver,
    nextPredictOver: currentOver + 1,
    recentBalls,
    latestWicket,
    batters,
    bowler,
    oversChart,
    inningsBalls,
  };
}

export function getBallBadge(ball) {
  if (ball?.wicket) {
    return { text: 'W', className: 'bg-wicket-red text-stadium-bg' };
  }
  if (ball?.extraType === 'wide') {
    return { text: 'WD', className: 'bg-stadium-elevated text-cyan-neon border border-cyan-neon/40' };
  }
  if (ball?.extraType === 'noball') {
    return { text: 'NB', className: 'bg-stadium-elevated text-lime-neon border border-lime-neon/40' };
  }
  if (ball?.extraType === 'bye') {
    return { text: `${ball.extraRuns || 1}B`, className: 'bg-stadium-elevated text-ink-primary' };
  }
  if (ball?.extraType === 'legbye') {
    return { text: `${ball.extraRuns || 1}LB`, className: 'bg-stadium-elevated text-ink-primary' };
  }
  if (ball?.runs === 6) {
    return { text: '6', className: 'bg-lime-neon text-stadium-bg' };
  }
  if (ball?.runs === 4) {
    return { text: '4', className: 'bg-cyan-neon text-stadium-bg' };
  }
  return { text: String(ball?.runs ?? 0), className: 'bg-stadium-elevated text-ink-primary' };
}

export function formatDeliveryText(ball) {
  if (ball?.commentary && ball.commentary.trim()) {
    return ball.commentary.trim();
  }
  if (ball?.wicket) {
    return `OUT! ${getShortName(ball.batter)} dismissed by ${getShortName(ball.bowler)}.`;
  }
  if (ball?.extraType === 'wide') {
    return `Wide ball from ${getShortName(ball.bowler)}, +${getBallTotalRuns(ball)} extra.`;
  }
  if (ball?.extraType === 'noball') {
    const batRuns = ball.runs > 0 ? ` and ${ball.runs} off the bat` : '';
    return `No-ball by ${getShortName(ball.bowler)}${batRuns}.`;
  }
  if (ball?.extraType === 'bye' || ball?.extraType === 'legbye') {
    const label = ball.extraType === 'bye' ? 'Bye' : 'Leg bye';
    return `${label}, ${getBallTotalRuns(ball)} run${getBallTotalRuns(ball) === 1 ? '' : 's'} taken.`;
  }
  if (ball?.runs === 6) {
    return `SIX! ${getShortName(ball.batter)} launches ${getShortName(ball.bowler)} over the rope.`;
  }
  if (ball?.runs === 4) {
    return `FOUR! ${getShortName(ball.batter)} finds the boundary off ${getShortName(ball.bowler)}.`;
  }
  if (ball?.runs === 0) {
    return `Dot ball, ${getShortName(ball.batter)} defends ${getShortName(ball.bowler)}.`;
  }
  return `${getShortName(ball.batter)} takes ${ball.runs} run${ball.runs === 1 ? '' : 's'} off ${getShortName(ball.bowler)}.`;
}
