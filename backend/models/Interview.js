const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  type: { type: String, default: 'Technical' },
  difficulty: { type: String, default: 'medium' },
  points: { type: Number, default: 5 }
}, { _id: false });

const InterviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  jobRole: {
    type: String,
    required: true
  },
  skills: { type: Array, default: [] },
  questions: { type: Array, default: [] },
  answers: { type: Array, default: [] },
  evaluation: {
    totalScore: Number,
    maxScore: Number,
    percentage: Number,
    confidenceScore: Number,
    technicalAccuracy: Number,
    communicationQuality: Number,
    overallFeedback: String,
    strengths: { type: Array, default: [] },
    improvements: { type: Array, default: [] },
    questionFeedback: { type: Array, default: [] }
  },
  date: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Interview', InterviewSchema);
