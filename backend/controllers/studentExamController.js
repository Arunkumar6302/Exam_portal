const pool = require('../config/db');

exports.getAvailableExams = async (req, res) => {
    try {
        const [students] = await pool.query('SELECT organization_id FROM students WHERE id = ?', [req.user.id]);
        if (students.length === 0 || !students[0].organization_id) {
            return res.status(400).json({ message: 'Join an organization first' });
        }
        
        const orgId = students[0].organization_id;

        const [exams] = await pool.query('SELECT id, title, duration_minutes, scheduled_for FROM exams WHERE organization_id = ?', [orgId]);
        
        // Fetch completed attempts
        const [completedAttempts] = await pool.query('SELECT exam_id FROM exam_attempts WHERE student_id = ? AND is_completed = TRUE', [req.user.id]);
        const completedExamIds = completedAttempts.map(a => a.exam_id);
        
        const formatted = exams.filter(e => !completedExamIds.includes(e.id)).map(e => ({
            id: e.id,
            title: e.title,
            duration_minutes: e.duration_minutes,
            scheduled_for: e.scheduled_for
        }));
        
        res.status(200).json(formatted);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.startExam = async (req, res) => {
    const { examId } = req.params;
    const { peer_id } = req.body;
    try {
        // Check if already attempted
        const [attempts] = await pool.query('SELECT * FROM exam_attempts WHERE student_id = ? AND exam_id = ?', [req.user.id, examId]);
        let existingAttempt = attempts.length > 0 ? attempts[0] : null;
        
        if (existingAttempt && existingAttempt.is_completed) {
            return res.status(400).json({ message: 'Exam already completed' });
        }

        if (!existingAttempt) {
            const [result] = await pool.query(
                'INSERT INTO exam_attempts (student_id, exam_id, peer_id, status) VALUES (?, ?, ?, "in_progress")',
                [req.user.id, examId, peer_id || null]
            );
            const [newAttempts] = await pool.query('SELECT * FROM exam_attempts WHERE id = ?', [result.insertId]);
            existingAttempt = newAttempts[0];
        } else if (peer_id && existingAttempt.peer_id !== peer_id) {
            // Update peer id if reconnecting
            await pool.query('UPDATE exam_attempts SET peer_id = ? WHERE id = ?', [peer_id, existingAttempt.id]);
            existingAttempt.peer_id = peer_id;
        }

        // Fetch questions without correct_option
        const [questions] = await pool.query('SELECT id, question_text, option_a, option_b, option_c, option_d FROM questions WHERE exam_id = ?', [examId]);
        
        // Fetch exam info
        const [exams] = await pool.query('SELECT * FROM exams WHERE id = ?', [examId]);
        const examInfo = exams[0];

        if (examInfo.scheduled_for && new Date(examInfo.scheduled_for) > new Date()) {
            return res.status(403).json({ message: 'Exam is not available yet. Please wait for the scheduled time.' });
        }

        res.status(200).json({ attemptId: existingAttempt.id, examInfo, questions });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.submitExam = async (req, res) => {
    const { attemptId } = req.params;
    const { answers } = req.body; // Array of { question_id, selected_option }
    try {
        // Validation
        const [attempts] = await pool.query('SELECT * FROM exam_attempts WHERE id = ? AND student_id = ?', [attemptId, req.user.id]);
        if (attempts.length === 0) return res.status(404).json({ message: 'Attempt not found' });
        
        const attempt = attempts[0];
        if (attempt.is_completed) return res.status(400).json({ message: 'Already submitted' });

        const examId = attempt.exam_id;
        const [questions] = await pool.query('SELECT id, correct_option FROM questions WHERE exam_id = ?', [examId]);

        let score = 0;
        const total = questions.length;

        // Save answers and calculate score
        for (const ans of answers) {
            const q = questions.find(q => q.id.toString() === ans.question_id.toString());
            if (q && q.correct_option === ans.selected_option) {
                score++;
            }
            // Save answer (using INSERT IGNORE in case of duplicates)
            await pool.query(
                'INSERT IGNORE INTO attempt_answers (attempt_id, question_id, selected_option) VALUES (?, ?, ?)',
                [attemptId, ans.question_id, ans.selected_option || null]
            );
        }

        // Mark as submitted
        await pool.query(
            'UPDATE exam_attempts SET is_completed = TRUE, status = "submitted", end_time = NOW() WHERE id = ?',
            [attemptId]
        );

        // Save result
        const passStatus = (score / total) >= 0.4 ? 'Pass' : 'Fail';
        await pool.query(
            'INSERT INTO results (attempt_id, student_id, exam_id, score, total_questions, status, is_published) VALUES (?, ?, ?, ?, ?, ?, FALSE)',
            [attemptId, req.user.id, examId, score, total, passStatus]
        );

        res.status(200).json({ message: 'Exam submitted', result: { score, total } });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getExamResult = async (req, res) => {
    const { attemptId } = req.params;
    try {
        const [results] = await pool.query('SELECT * FROM results WHERE attempt_id = ?', [attemptId]);
        if (results.length === 0) return res.status(404).json({ message: 'Result not found' });
        
        const result = results[0];
        // Ensure student owns it
        if (result.student_id.toString() !== req.user.id.toString()) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getStudentHistory = async (req, res) => {
    try {
        const [attempts] = await pool.query(`
            SELECT a.id as attempt_id, a.end_time, e.title as exam_title, e.duration_minutes as exam_duration,
                   r.is_published, r.score, r.total_questions, r.status as pass_status
            FROM exam_attempts a
            JOIN exams e ON a.exam_id = e.id
            LEFT JOIN results r ON a.id = r.attempt_id
            WHERE a.student_id = ? AND a.is_completed = TRUE
        `, [req.user.id]);

        const history = attempts.map(attempt => {
            return {
                attempt_id: attempt.attempt_id,
                exam_title: attempt.exam_title || 'Unknown',
                exam_duration: attempt.exam_duration || 0,
                end_time: attempt.end_time,
                is_published: !!attempt.is_published,
                score: attempt.is_published ? attempt.score : null,
                total_questions: attempt.is_published ? attempt.total_questions : null,
                pass_status: attempt.is_published ? attempt.pass_status : 'Pending'
            };
        });

        res.status(200).json(history);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
