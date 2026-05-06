const pool = require('../config/db');

exports.getAllStudents = async (req, res) => {
    try {
        const [students] = await pool.query(`
            SELECT s.*, o.name as organization_name 
            FROM students s 
            LEFT JOIN organizations o ON s.organization_id = o.id 
            ORDER BY s.created_at DESC
        `);
        const formatted = students.map(s => ({
            id: s.id,
            username: s.username,
            organization_id: s.organization_id,
            organization_name: s.organization_name,
            created_at: s.created_at
        }));
        res.status(200).json(formatted);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getStudentsByOrg = async (req, res) => {
    const { orgId } = req.params;
    try {
        const [orgs] = await pool.query('SELECT * FROM organizations WHERE id = ? AND admin_id = ?', [orgId, req.user.id]);
        if (orgs.length === 0) return res.status(403).json({ message: 'Unauthorized for this organization' });

        const [students] = await pool.query('SELECT id, username, created_at FROM students WHERE organization_id = ?', [orgId]);
        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.assignStudentToOrg = async (req, res) => {
    const { studentId, organization_id } = req.body;
    try {
        const [orgs] = await pool.query('SELECT * FROM organizations WHERE id = ? AND admin_id = ?', [organization_id, req.user.id]);
        if (orgs.length === 0) return res.status(403).json({ message: 'Unauthorized for this organization' });

        const [result] = await pool.query('UPDATE students SET organization_id = ? WHERE id = ?', [organization_id, studentId]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Student not found' });
        
        res.status(200).json({ message: 'Student assigned to organization' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
