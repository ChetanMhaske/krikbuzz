const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    matchId: {
      type: String,
      required: true,
      ref: 'Match',
    },
    innings: {
      type: Number,
      required: true,
      min: 1,
    },
    over: {
      type: Number,
      required: true,
      min: 0,
    },
    bucket: {
      type: String,
      required: true,
      enum: ['0-5', '6-10', '11+'],
    },
    points: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Enforces one prediction per fan per over in a match.
predictionSchema.index(
  { userId: 1, matchId: 1, innings: 1, over: 1 },
  { unique: true }
);

// Speeds up scoring all predictions for a completed over.
predictionSchema.index({ matchId: 1, innings: 1, over: 1 });

module.exports = mongoose.model('Prediction', predictionSchema);
