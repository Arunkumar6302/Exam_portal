const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    exam_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    peer_id: { type: String, default: null },
    start_time: { type: Date, default: Date.now },
    end_time: { type: Date, default: null },
    is_completed: { type: Boolean, default: false }
});

module.exports = mongoose.model('Attempt', attemptSchema);
