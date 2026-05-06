const pool = require('../config/db');

exports.saveSnapshot = async (req, res) => {
    const { attemptId, snapshot } = req.body;
    try {
        const [attempts] = await pool.query('SELECT * FROM exam_attempts WHERE id = ? AND student_id = ?', [attemptId, req.user.id]);
        if (attempts.length === 0) return res.status(403).json({ message: 'Unauthorized attempt access' });

        const [result] = await pool.query(
            'INSERT INTO proctoring_logs (attempt_id, log_type, log_data) VALUES (?, ?, ?)',
            [attemptId, 'snapshot', snapshot]
        );

        if (req.io) {
            req.io.to('admin-room').emit('newProctoringLog', {
                id: result.insertId,
                attempt_id: attemptId,
                log_type: 'snapshot',
                log_data: snapshot,
                created_at: new Date()
            });
        }

        res.status(200).json({ message: 'Snapshot saved' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.saveWarning = async (req, res) => {
    const { attemptId, warningMessage } = req.body;
    try {
        const [attempts] = await pool.query('SELECT * FROM exam_attempts WHERE id = ? AND student_id = ?', [attemptId, req.user.id]);
        if (attempts.length === 0) return res.status(403).json({ message: 'Unauthorized attempt access' });

        const [result] = await pool.query(
            'INSERT INTO proctoring_logs (attempt_id, log_type, log_data) VALUES (?, ?, ?)',
            [attemptId, 'warning', warningMessage]
        );

        if (req.io) {
            req.io.to('admin-room').emit('newProctoringLog', {
                id: result.insertId,
                attempt_id: attemptId,
                log_type: 'warning',
                log_data: warningMessage,
                created_at: new Date()
            });
        }

        res.status(200).json({ message: 'Warning saved' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getLiveAttemptDetails = async (req, res) => {
    const { attemptId } = req.params;
    try {
        // Admin verification logic: Make sure admin owns the organization the exam belongs to
        const [attempts] = await pool.query(`
            SELECT a.id, a.peer_id, s.username, e.title, e.organization_id 
            FROM exam_attempts a
            LEFT JOIN students s ON a.student_id = s.id
            LEFT JOIN exams e ON a.exam_id = e.id
            WHERE a.id = ?
        `, [attemptId]);

        if (attempts.length === 0) return res.status(404).json({ message: 'Attempt not found' });
        const attempt = attempts[0];

        const [orgs] = await pool.query('SELECT * FROM organizations WHERE id = ? AND admin_id = ?', [attempt.organization_id, req.user.id]);
        if (orgs.length === 0) return res.status(403).json({ message: 'Unauthorized' });

        const [logs] = await pool.query('SELECT id, log_type, log_data, created_at FROM proctoring_logs WHERE attempt_id = ? ORDER BY created_at DESC', [attemptId]);
        
        const formattedAttempt = {
            id: attempt.id,
            username: attempt.username || 'Unknown',
            title: attempt.title || 'Unknown',
            peer_id: attempt.peer_id || null
        };

        res.status(200).json({ attempt: formattedAttempt, logs });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getActiveAttemptsForAdmin = async (req, res) => {
    try {
        const [attempts] = await pool.query(`
            SELECT a.id as attempt_id, a.start_time, a.peer_id, s.username, e.title as exam_title, o.name as org_name
            FROM exam_attempts a
            JOIN exams e ON a.exam_id = e.id
            JOIN organizations o ON e.organization_id = o.id
            LEFT JOIN students s ON a.student_id = s.id
            WHERE o.admin_id = ? AND a.is_completed = FALSE
            ORDER BY a.start_time DESC
        `, [req.user.id]);

        res.status(200).json(attempts);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
