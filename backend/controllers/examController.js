const pool = require('../config/db');

exports.createExam = async (req, res) => {
    const { title, duration_minutes, organization_id, scheduled_for } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO exams (title, duration_minutes, organization_id, scheduled_for) VALUES (?, ?, ?, ?)',
            [title, duration_minutes, organization_id, scheduled_for || null]
        );
        res.status(201).json({ message: 'Exam created', examId: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getExamsByOrgAdmin = async (req, res) => {
    const { orgId } = req.params;
    try {
        const [exams] = await pool.query('SELECT * FROM exams WHERE organization_id = ? ORDER BY created_at DESC', [orgId]);
        const formattedExams = exams.map(e => ({ id: e.id, title: e.title, duration_minutes: e.duration_minutes, scheduled_for: e.scheduled_for, created_at: e.created_at }));
        res.status(200).json(formattedExams);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.addQuestion = async (req, res) => {
    const { examId } = req.params;
    const { question_text, option_a, option_b, option_c, option_d, correct_option } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [examId, question_text, option_a, option_b, option_c, option_d, correct_option]
        );
        res.status(201).json({ message: 'Question added', questionId: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getExamQuestionsAdmin = async (req, res) => {
    const { examId } = req.params;
    try {
        const [questions] = await pool.query('SELECT * FROM questions WHERE exam_id = ?', [examId]);
        const formattedQuestions = questions.map(q => ({
            id: q.id,
            question_text: q.question_text,
            option_a: q.option_a,
            option_b: q.option_b,
            option_c: q.option_c,
            option_d: q.option_d,
            correct_option: q.correct_option
        }));
        res.status(200).json(formattedQuestions);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getExamResultsAdmin = async (req, res) => {
    const { examId } = req.params;
    try {
        const [attempts] = await pool.query(`
            SELECT a.*, s.username 
            FROM exam_attempts a
            LEFT JOIN students s ON a.student_id = s.id
            WHERE a.exam_id = ?
        `, [examId]);
        
        const [results] = await pool.query('SELECT * FROM results WHERE exam_id = ?', [examId]);
        
        const [logs] = await pool.query(`
            SELECT attempt_id, COUNT(*) as count 
            FROM proctoring_logs 
            WHERE log_type = 'warning' 
            GROUP BY attempt_id
        `);

        const formatted = attempts.map(attempt => {
            const result = results.find(r => r.attempt_id === attempt.id);
            const warningCount = logs.find(l => l.attempt_id === attempt.id)?.count || 0;
            return {
                attempt_id: attempt.id,
                student_name: attempt.username || 'Unknown',
                exam_status: attempt.is_completed ? 'Completed' : 'Pending',
                result_id: result ? result.id : null,
                score: result ? result.score : null,
                total_marks: result ? result.total_questions : null,
                is_published: result ? !!result.is_published : false,
                pass_status: result ? result.status : 'Pending',
                warnings: warningCount
            };
        });

        res.status(200).json(formatted);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.updateResultAdmin = async (req, res) => {
    const { resultId } = req.params;
    const { score } = req.body;
    try {
        const [results] = await pool.query('SELECT * FROM results WHERE id = ?', [resultId]);
        if (results.length === 0) return res.status(404).json({ message: 'Result not found' });
        
        const result = results[0];
        const status = (score / result.total_questions) >= 0.4 ? 'Pass' : 'Fail';
        
        await pool.query('UPDATE results SET score = ?, status = ? WHERE id = ?', [score, status, resultId]);
        
        res.status(200).json({ message: 'Marks updated successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.publishExamResults = async (req, res) => {
    const { examId } = req.params;
    try {
        await pool.query('UPDATE results SET is_published = TRUE WHERE exam_id = ?', [examId]);
        res.status(200).json({ message: 'Results published successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
