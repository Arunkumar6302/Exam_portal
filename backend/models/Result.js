const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
    attempt_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Attempt', required: true },
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    exam_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    score: { type: Number, required: true },
    total_questions: { type: Number, required: true },
    status: { type: String, enum: ['Pass', 'Fail', 'Pending'], default: 'Pending' },
    is_published: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Result', resultSchema);
