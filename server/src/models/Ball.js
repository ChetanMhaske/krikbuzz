const mongoose = require('mongoose');

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      ref: 'Match',
      index: true,
    },
    seq: {
      type: Number,
      required: true,
      min: 1,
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
    ballNo: {
      type: Number,
      required: true,
      min: 0,
    },
    batter: {
      type: String,
      required: true,
      trim: true,
    },
    bowler: {
      type: String,
      required: true,
      trim: true,
    },
    runs: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    extraType: {
      type: String,
      enum: [null, 'wide', 'noball', 'bye', 'legbye'],
      default: null,
    },
    extraRuns: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    wicket: {
      type: Boolean,
      required: true,
      default: false,
    },
    commentary: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Guarantees ordered, deduplicated delivery sequencing per match.
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

module.exports = mongoose.model('Ball', ballSchema);
