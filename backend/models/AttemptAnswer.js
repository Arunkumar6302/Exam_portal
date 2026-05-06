const mongoose = require('mongoose');

const attemptAnswerSchema = new mongoose.Schema({
    attempt_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Attempt', required: true },
    question_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    selected_option: { type: String, enum: ['A', 'B', 'C', 'D'], required: true }
});

module.exports = mongoose.model('AttemptAnswer', attemptAnswerSchema);
