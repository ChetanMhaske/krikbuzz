function isLegalBall(ball) {
  return ball.extraType !== 'wide' && ball.extraType !== 'noball';
}

function getBallTotalRuns(ball) {
  return (ball.runs || 0) + (ball.extraRuns || 0);
}

function formatOvers(legalBalls) {
  const safeBalls = Math.max(0, legalBalls || 0);
  return `${Math.floor(safeBalls / 6)}.${safeBalls % 6}`;
}

function computeScoreboard(balls, targetInnings = null) {
  if (!Array.isArray(balls) || balls.length === 0) {
    return {
      innings: targetInnings || 1,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      overs: '0.0',
      runRate: 0,
    };
  }

  const innings = targetInnings !== null
    ? targetInnings
    : balls[balls.length - 1].innings;

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const ball of balls) {
    if (ball.innings !== innings) continue;
    runs += getBallTotalRuns(ball);
    if (ball.wicket) wickets += 1;
    if (isLegalBall(ball)) legalBalls += 1;
  }

  const runRate = legalBalls > 0
    ? Number(((runs / legalBalls) * 6).toFixed(2))
    : 0;

  return {
    innings,
    runs,
    wickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate,
  };
}

function serializeBall(ball) {
  return {
    matchId: ball.matchId,
    seq: ball.seq,
    innings: ball.innings,
    over: ball.over,
    ballNo: ball.ballNo,
    batter: ball.batter,
    bowler: ball.bowler,
    runs: ball.runs,
    extraType: ball.extraType ?? null,
    extraRuns: ball.extraRuns ?? 0,
    wicket: Boolean(ball.wicket),
    commentary: ball.commentary || '',
  };
}

function toBallMessage(ball) {
  return {
    type: 'ball',
    ...serializeBall(ball),
  };
}

module.exports = {
  isLegalBall,
  getBallTotalRuns,
  formatOvers,
  computeScoreboard,
  serializeBall,
  toBallMessage,
};
