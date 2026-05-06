const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const pool = require('./config/db');

dotenv.config();

// Test MySQL connection
pool.getConnection()
    .then(connection => {
        console.log('MySQL Database connected successfully');
        connection.release();
    })
    .catch(err => {
        console.error('MySQL connection failed:', err.message);
    });

const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*', // For development, allow all origins
        methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
});

// Middleware to expose io inside controllers
app.use((req, res, next) => {
    req.io = io;
    next();
});

// Socket connections
io.on('connection', (socket) => {
    console.log('Client connected for real-time proctoring:', socket.id);
    
    socket.on('joinAdmin', () => {
        socket.join('admin-room');
        console.log('Admin joined monitoring room');
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/orgs', require('./routes/orgRoutes'));
app.use('/api/exams', require('./routes/examRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));
app.use('/api/student-exams', require('./routes/studentExamRoutes'));
app.use('/api/proctoring', require('./routes/proctoringRoutes'));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
