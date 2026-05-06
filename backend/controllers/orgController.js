const pool = require('../config/db');

exports.createOrg = async (req, res) => {
    const { name } = req.body;
    try {
        const [result] = await pool.query('INSERT INTO organizations (name, admin_id) VALUES (?, ?)', [name, req.user.id]);
        res.status(201).json({ message: 'Organization created', orgId: result.insertId });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getAdminOrgs = async (req, res) => {
    try {
        const [orgs] = await pool.query('SELECT * FROM organizations WHERE admin_id = ? ORDER BY created_at DESC', [req.user.id]);
        const formattedOrgs = orgs.map(org => ({ id: org.id, name: org.name, admin_id: org.admin_id, created_at: org.created_at }));
        res.status(200).json(formattedOrgs);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getAllOrgs = async (req, res) => {
    try {
        const [orgs] = await pool.query('SELECT id, name FROM organizations ORDER BY name ASC');
        res.status(200).json(orgs);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.updateOrg = async (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    try {
        const [result] = await pool.query('UPDATE organizations SET name = ? WHERE id = ? AND admin_id = ?', [name, id, req.user.id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Organization not found or unauthorized' });
        res.status(200).json({ message: 'Organization updated' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.deleteOrg = async (req, res) => {
    const { id } = req.params;
    try {
        const [result] = await pool.query('DELETE FROM organizations WHERE id = ? AND admin_id = ?', [id, req.user.id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Organization not found or unauthorized' });
        res.status(200).json({ message: 'Organization deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.joinOrg = async (req, res) => {
    const { organization_id } = req.body;
    try {
        const [result] = await pool.query('UPDATE students SET organization_id = ? WHERE id = ?', [organization_id, req.user.id]);
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Student not found' });
        res.status(200).json({ message: 'Joined organization successfully', organization_id });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};
