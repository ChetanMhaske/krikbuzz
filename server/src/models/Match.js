const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
      trim: true,
    },
    teams: {
      home: {
        type: String,
        required: true,
        trim: true,
      },
      away: {
        type: String,
        required: true,
        trim: true,
      },
    },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'innings_break', 'completed'],
      default: 'upcoming',
      required: true,
    },
    innings: {
      type: Number,
      default: 1,
      min: 1,
    },
    currentOver: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    _id: false,
  }
);

module.exports = mongoose.model('Match', matchSchema);
