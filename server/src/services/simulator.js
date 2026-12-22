const { Match, Ball } = require('../models');
const { isLegalBall } = require('./scoring');

const DEMO_MATCH_ID = 'demo';

const TEAMS = {
  home: {
    name: 'India',
    batters: [
      'Rohit Sharma',
      'Shubman Gill',
      'Virat Kohli',
      'Suryakumar Yadav',
      'KL Rahul',
      'Hardik Pandya',
      'Ravindra Jadeja',
      'Axar Patel',
      'Kuldeep Yadav',
      'Jasprit Bumrah',
      'Mohammed Siraj',
    ],
    bowlers: [
      'Jasprit Bumrah',
      'Mohammed Siraj',
      'Hardik Pandya',
      'Ravindra Jadeja',
      'Kuldeep Yadav',
      'Axar Patel',
    ],
  },
  away: {
    name: 'Australia',
    batters: [
      'Travis Head',
      'Mitchell Marsh',
      'Steve Smith',
      'Marnus Labuschagne',
      'Glenn Maxwell',
      'Josh Inglis',
      'Marcus Stoinis',
      'Pat Cummins',
      'Mitchell Starc',
      'Adam Zampa',
      'Josh Hazlewood',
    ],
    bowlers: [
      'Mitchell Starc',
      'Pat Cummins',
      'Josh Hazlewood',
      'Adam Zampa',
      'Glenn Maxwell',
      'Marcus Stoinis',
    ],
  },
};

// Weighted outcomes so demo matches feel lively and include wides/no-balls.
const OUTCOMES = [
  { weight: 28, runs: 0, extraType: null, extraRuns: 0, wicket: false },
  { weight: 28, runs: 1, extraType: null, extraRuns: 0, wicket: false },
  { weight: 10, runs: 2, extraType: null, extraRuns: 0, wicket: false },
  { weight: 2, runs: 3, extraType: null, extraRuns: 0, wicket: false },
  { weight: 11, runs: 4, extraType: null, extraRuns: 0, wicket: false },
  { weight: 5, runs: 6, extraType: null, extraRuns: 0, wicket: false },
  { weight: 5, runs: 0, extraType: 'wide', extraRuns: 1, wicket: false },
  { weight: 3, runs: 0, extraType: 'noball', extraRuns: 1, wicket: false },
  { weight: 1, runs: 1, extraType: 'noball', extraRuns: 1, wicket: false },
  { weight: 1, runs: 0, extraType: 'bye', extraRuns: 1, wicket: false },
  { weight: 1, runs: 0, extraType: 'legbye', extraRuns: 1, wicket: false },
  { weight: 5, runs: 0, extraType: null, extraRuns: 0, wicket: true },
];

const TOTAL_WEIGHT = OUTCOMES.reduce((sum, item) => sum + item.weight, 0);

function pickOutcome(rng = Math.random) {
  let target = rng() * TOTAL_WEIGHT;
  for (const outcome of OUTCOMES) {
    target -= outcome.weight;
    if (target < 0) return outcome;
  }
  return OUTCOMES[0];
}

function getTeamsForInnings(innings) {
  // Odd innings: home bats, away bowls. Even innings: away bats, home bowls.
  const homeBatting = innings % 2 === 1;
  return {
    batting: homeBatting ? TEAMS.home : TEAMS.away,
    bowling: homeBatting ? TEAMS.away : TEAMS.home,
  };
}

function createBallSimulator({
  matchId = DEMO_MATCH_ID,
  intervalMs = 2500,
  oversPerInnings = 5,
  onBall = null,
  rng = Math.random,
} = {}) {
  let timer = null;
  let running = false;
  let inFlight = null;
  let state = null;

  function initInningsState(nextSeq, innings) {
    const { batting, bowling } = getTeamsForInnings(innings);
    return {
      seq: nextSeq,
      innings,
      over: 0,
      legalBallsInOver: 0,
      wickets: 0,
      strikerIdx: 0,
      nonStrikerIdx: 1,
      nextBatterIdx: 2,
      bowlerIdx: 0,
      batting,
      bowling,
    };
  }

  async function ensureMatch(status = 'live') {
    await Match.findOneAndUpdate(
      { _id: matchId },
      {
        $setOnInsert: {
          _id: matchId,
          teams: { home: TEAMS.home.name, away: TEAMS.away.name },
          innings: 1,
          currentOver: 0,
        },
        $set: { status },
      },
      { upsert: true, new: true }
    );
  }

  async function loadStateFromDB() {
    const lastBall = await Ball.findOne({ matchId }).sort({ seq: -1 }).lean();

    if (!lastBall) {
      state = initInningsState(0, 1);
      return state;
    }

    const inningsBalls = await Ball.find({
      matchId,
      innings: lastBall.innings,
    }).sort({ seq: 1 }).lean();

    let legalBallsInInnings = 0;
    let wickets = 0;
    for (const b of inningsBalls) {
      if (isLegalBall(b)) legalBallsInInnings += 1;
      if (b.wicket) wickets += 1;
    }

    const completedOvers = Math.floor(legalBallsInInnings / 6);
    const legalBallsInOver = legalBallsInInnings % 6;

    // If the persisted innings already finished, advance immediately while keeping seq & innings climbing.
    if (completedOvers >= oversPerInnings || wickets >= 10) {
      state = initInningsState(lastBall.seq, lastBall.innings + 1);
      return state;
    }

    const { batting, bowling } = getTeamsForInnings(lastBall.innings);
    const nextBatterIdx = Math.min(batting.batters.length, 2 + wickets);
    state = {
      seq: lastBall.seq,
      innings: lastBall.innings,
      over: completedOvers,
      legalBallsInOver,
      wickets,
      strikerIdx: Math.min(batting.batters.length - 1, wickets),
      nonStrikerIdx: Math.min(batting.batters.length - 1, wickets + 1),
      nextBatterIdx,
      bowlerIdx: completedOvers % bowling.bowlers.length,
      batting,
      bowling,
    };
    return state;
  }

  function advanceAfterDelivery(current, outcome) {
    const legal = isLegalBall(outcome);

    if (outcome.wicket) {
      current.wickets += 1;
      if (current.wickets < 10 && current.nextBatterIdx < current.batting.batters.length) {
        current.strikerIdx = current.nextBatterIdx;
        current.nextBatterIdx += 1;
      }
    } else if (outcome.runs % 2 === 1) {
      // Rotate strike on odd runs off the bat.
      [current.strikerIdx, current.nonStrikerIdx] = [current.nonStrikerIdx, current.strikerIdx];
    } else if ((outcome.extraType === 'bye' || outcome.extraType === 'legbye') && outcome.extraRuns % 2 === 1) {
      [current.strikerIdx, current.nonStrikerIdx] = [current.nonStrikerIdx, current.strikerIdx];
    }

    if (legal) {
      current.legalBallsInOver += 1;
    }

    // End of over: 6 legal balls completed.
    if (current.legalBallsInOver >= 6) {
      current.over += 1;
      current.legalBallsInOver = 0;
      [current.strikerIdx, current.nonStrikerIdx] = [current.nonStrikerIdx, current.strikerIdx];
      current.bowlerIdx = (current.over) % current.bowling.bowlers.length;
    }

    // End of innings: loop into next innings with strictly increasing seq & innings.
    if (current.over >= oversPerInnings || current.wickets >= 10) {
      state = initInningsState(current.seq, current.innings + 1);
    }
  }

  async function bowlOneBall() {
    if (!state) {
      await ensureMatch(running ? 'live' : 'upcoming');
      await loadStateFromDB();
    }

    const outcome = pickOutcome(rng);
    const legal = isLegalBall(outcome);
    const nextSeq = state.seq + 1;
    const deliveryOver = state.over;
    // Wides/no-balls do not increment the legal ball counter in the over.
    const deliveryBallNo = legal ? state.legalBallsInOver + 1 : state.legalBallsInOver;
    const batter = state.batting.batters[state.strikerIdx] || state.batting.batters[0];
    const bowler = state.bowling.bowlers[state.bowlerIdx] || state.bowling.bowlers[0];

    const doc = await Ball.create({
      matchId,
      seq: nextSeq,
      innings: state.innings,
      over: deliveryOver,
      ballNo: deliveryBallNo,
      batter,
      bowler,
      runs: outcome.runs,
      extraType: outcome.extraType,
      extraRuns: outcome.extraRuns,
      wicket: outcome.wicket,
      commentary: '',
    });

    // Update local state only after DB persist succeeds so seq stays contiguous.
    state.seq = nextSeq;
    advanceAfterDelivery(state, outcome);

    await Match.updateOne(
      { _id: matchId },
      {
        $set: {
          status: 'live',
          innings: state.innings,
          currentOver: state.over,
        },
      }
    );

    const ball = doc.toObject();
    if (typeof onBall === 'function') {
      await onBall(ball);
    }
    return ball;
  }

  // Serializes every delivery so overlapping ticks can never produce duplicate/out-of-order seq.
  function step() {
    if (inFlight) return inFlight;

    inFlight = bowlOneBall().finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  function scheduleNext() {
    if (!running) return;
    timer = setTimeout(async () => {
      if (!running) return;
      try {
        await step();
      } catch (err) {
        console.error(`[Simulator:${matchId}] Tick failed:`, err.message);
        if (err.code === 11000) {
          // Resync from DB if another writer inserted a ball with the same seq.
          try {
            await loadStateFromDB();
          } catch (syncErr) {
            console.error(`[Simulator:${matchId}] Resync failed:`, syncErr.message);
          }
        }
      } finally {
        scheduleNext();
      }
    }, intervalMs);
  }

  async function start() {
    if (running) return getStatus();
    await ensureMatch('live');
    await loadStateFromDB();
    running = true;
    scheduleNext();
    return getStatus();
  }

  async function stop() {
    running = false;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (inFlight) {
      await inFlight.catch(() => {});
    }
    return getStatus();
  }

  function getStatus() {
    return {
      matchId,
      running,
      intervalMs,
      oversPerInnings,
      seq: state ? state.seq : 0,
      innings: state ? state.innings : 1,
      over: state ? state.over : 0,
      legalBallsInOver: state ? state.legalBallsInOver : 0,
      wickets: state ? state.wickets : 0,
    };
  }

  return {
    matchId,
    start,
    stop,
    step,
    ensureMatch,
    loadStateFromDB,
    getStatus,
  };
}

module.exports = {
  DEMO_MATCH_ID,
  createBallSimulator,
  pickOutcome,
};
