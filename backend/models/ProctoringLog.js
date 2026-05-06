const mongoose = require('mongoose');

const proctoringLogSchema = new mongoose.Schema({
    attempt_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Attempt', required: true },
    log_type: { type: String, enum: ['snapshot', 'warning'], required: true },
    log_data: { type: String, required: true }, // Base64 image data or warning text
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ProctoringLog', proctoringLogSchema);
