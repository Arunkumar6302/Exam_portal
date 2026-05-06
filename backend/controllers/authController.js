const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

exports.registerAdmin = async (req, res) => {
    const { username, password } = req.body;
    try {
        const [existing] = await pool.query('SELECT id FROM admins WHERE username = ?', [username]);
        if (existing.length > 0) return res.status(400).json({ message: 'Username already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.query('INSERT INTO admins (username, password_hash) VALUES (?, ?)', [username, hashedPassword]);

        res.status(201).json({ message: 'Admin registered successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.loginAdmin = async (req, res) => {
    const { username, password } = req.body;
    try {
        const [admins] = await pool.query('SELECT * FROM admins WHERE username = ?', [username]);
        if (admins.length === 0) return res.status(404).json({ message: 'Admin not found' });

        const admin = admins[0];
        const isMatch = await bcrypt.compare(password, admin.password_hash);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: admin.id, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.json({ token, user: { id: admin.id, username: admin.username, role: 'admin' } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.registerStudent = async (req, res) => {
    const { username, password } = req.body;
    try {
        const [existing] = await pool.query('SELECT id FROM students WHERE username = ?', [username]);
        if (existing.length > 0) return res.status(400).json({ message: 'Username already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.query('INSERT INTO students (username, password_hash) VALUES (?, ?)', [username, hashedPassword]);

        res.status(201).json({ message: 'Student registered successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.loginStudent = async (req, res) => {
    const { username, password } = req.body;
    try {
        const [students] = await pool.query('SELECT * FROM students WHERE username = ?', [username]);
        if (students.length === 0) return res.status(404).json({ message: 'Student not found' });

        const student = students[0];
        const isMatch = await bcrypt.compare(password, student.password_hash);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ id: student.id, role: 'student' }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.json({ token, user: { id: student.id, username: student.username, role: 'student', organization_id: student.organization_id } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
