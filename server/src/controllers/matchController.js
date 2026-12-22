const { Match, Ball } = require('../models');
const { serializeBall } = require('../services/scoring');
const AppError = require('../utils/AppError');

async function listMatches(_req, res, next) {
  try {
    const matches = await Match.find().sort({ createdAt: 1 }).lean();
    const formatted = matches.map((match) => ({
      id: match._id,
      _id: match._id,
      teams: match.teams,
      status: match.status,
      innings: match.innings,
      currentOver: match.currentOver,
      updatedAt: match.updatedAt,
    }));

    return res.status(200).json({ matches: formatted });
  } catch (err) {
    return next(err);
  }
}

async function getBallsSince(req, res, next) {
  try {
    const matchId = req.params.id;
    const rawSince = req.query.since;
    const since = rawSince === undefined || rawSince === ''
      ? 0
      : Number.parseInt(rawSince, 10);

    const matchExists = await Match.exists({ _id: matchId });
    if (!matchExists) {
      throw new AppError('Match not found', 404);
    }

    const balls = await Ball.find({
      matchId,
      seq: { $gt: since },
    }).sort({ seq: 1 }).lean();

    return res.status(200).json({
      balls: balls.map(serializeBall),
    });
  } catch (err) {
    return next(err);
  }
}

async function controlSimulation(req, res, next) {
  try {
    const matchId = req.params.id;
    const simulator = req.app.locals.simulator;

    if (!simulator || simulator.matchId !== matchId) {
      throw new AppError('Simulator not available for this match', 404);
    }

    const action = (req.body && req.body.action) || 'status';

    if (action === 'start') {
      const status = await simulator.start();
      return res.status(200).json({ status });
    }

    if (action === 'stop') {
      const status = await simulator.stop();
      return res.status(200).json({ status });
    }

    if (action === 'step') {
      const ball = await simulator.step();
      return res.status(200).json({
        ball: serializeBall(ball),
        status: simulator.getStatus(),
      });
    }

    return res.status(200).json({ status: simulator.getStatus() });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listMatches,
  getBallsSince,
  controlSimulation,
};
