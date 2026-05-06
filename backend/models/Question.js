const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    exam_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    question_text: { type: String, required: true },
    option_a: { type: String, required: true },
    option_b: { type: String, required: true },
    option_c: { type: String, required: true },
    option_d: { type: String, required: true },
    correct_option: { type: String, enum: ['A', 'B', 'C', 'D'], required: true }
});

module.exports = mongoose.model('Question', questionSchema);
