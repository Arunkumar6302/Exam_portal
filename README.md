# Exam Portal

A comprehensive online exam proctoring system with real-time video monitoring.

## Features
- **Student Dashboard:** Take exams with real-time WebRTC camera proctoring, answering multiple-choice questions, and viewing results.
- **Admin Dashboard:** Create organizations, manage students, add exams & questions, and monitor live students actively taking exams.
- **Live Proctoring:** Real-time Zoom-style video feed with automated face detection to warn against tab switching, camera off, and multiple faces.
- **Historical Snapshots:** Captures snapshots of the user during the exam to ensure testing integrity.

## Tech Stack
- **Frontend:** React, Vite, TailwindCSS (or Vanilla CSS), PeerJS, Socket.IO, Face-API.js
- **Backend:** Node.js, Express, MySQL2, PeerJS server, Socket.IO, JWT Auth

## Setup Instructions

### Backend
1. Go to the `backend/` directory.
2. Run `npm install` to install dependencies.
3. Import the `database/schema.sql` file into your local MySQL server.
4. Copy `.env.example` to `.env` (or create a `.env` file) and fill in your DB credentials:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=exam_proctoring
   JWT_SECRET=super_secret_exam_key_12345
   PORT=5000
   ```
5. Start the server with `npm start` or `npm run dev`.

### Frontend
1. Go to the `frontend/` directory.
2. Run `npm install`.
3. Start the Vite dev server with `npm run dev`.
4. The application will be available on `http://localhost:5173`.
