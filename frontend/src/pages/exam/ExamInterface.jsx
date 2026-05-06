import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';
import { Video, Clock, CheckCircle } from 'lucide-react';
import Peer from 'peerjs';

const ExamInterface = () => {
    const { examId } = useParams();
    const navigate = useNavigate();

    const [attemptId, setAttemptId] = useState(null);
    const [examInfo, setExamInfo] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({}); // { question_id: selected_option }
    
    const [timer, setTimer] = useState(0); // in seconds
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [result, setResult] = useState(null);

    // Proctoring refs
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const intervalRef = useRef(null);
    const proctoringIntervalRef = useRef(null);
    const peerRef = useRef(null);

    // Face detection state
    const [faceDetectionReady, setFaceDetectionReady] = useState(false);

    useEffect(() => {
        loadFaceModels();
        startExamFlow();
        setupAntiCheat();

        return () => {
            stopWebcam();
            if (intervalRef.current) clearInterval(intervalRef.current);
            if (proctoringIntervalRef.current) clearInterval(proctoringIntervalRef.current);
            if (peerRef.current) peerRef.current.destroy();
            window.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('offline', handleOffline);
            document.removeEventListener('copy', preventCopy);
            document.removeEventListener('paste', preventCopy);
            document.removeEventListener('contextmenu', preventCopy);
        };
    }, [examId]);

    const loadFaceModels = async () => {
        try {
            await window.faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/');
            setFaceDetectionReady(true);
        } catch (err) {
            console.error('Failed to load face detection models', err);
        }
    };

    // Timer logic
    useEffect(() => {
        if (!examInfo || timer <= 0 || result) return;
        
        const t = setInterval(() => {
            setTimer(prev => prev - 1);
        }, 1000);
        
        return () => clearInterval(t);
    }, [timer, examInfo, result]);

    // Format timer
    const formatTime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    // Auto-submit when timer hits 0
    useEffect(() => {
        if (timer === 0 && attemptId && !result && !isSubmitting) {
            submitExam();
        }
    }, [timer]);

    const startExamFlow = async () => {
        try {
            // Give permission for webcam first
            await startWebcam();
            
            // Initialization of PeerJS
            const peer = new Peer();
            peerRef.current = peer;

            peer.on('open', async (id) => {
                // Once webcam is active and peer ID is generated, API hit to start attempt
                const res = await api.post(`/student-exams/start/${examId}`, { peer_id: id });
                setAttemptId(res.data.attemptId);
                setExamInfo(res.data.examInfo);
                setTimer(res.data.examInfo.duration_minutes * 60);
                
                // Randomize questions slightly
                const shuffledQ = res.data.questions.sort(() => 0.5 - Math.random());
                setQuestions(shuffledQ);

                // Start sending snapshots
                intervalRef.current = setInterval(() => {
                    sendSnapshot(res.data.attemptId);
                }, 10000);

                // Start face detection logic every 3 seconds
                proctoringIntervalRef.current = setInterval(() => {
                    analyzeProctoring(res.data.attemptId);
                }, 3000);
            });

            peer.on('call', (call) => {
                console.log("Incoming call from Admin...");
                // Automatically answer incoming calls from Admin with our live video stream
                if (streamRef.current) {
                    call.answer(streamRef.current);
                    
                    // Listen to their dummy stream to ensure the WebRTC data channel stays open
                    call.on('stream', (adminStream) => {
                        console.log("Admin connection established.");
                    });
                } else {
                    console.log("No stream available to answer.");
                }
            });

        } catch (err) {
            console.error('Failed to start exam', err);
            alert(err.response?.data?.message || 'Failed to initialize exam. Please check webcam permissions.');
            navigate('/student');
        }
    };

    const startWebcam = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            streamRef.current = stream;
            
            // Detect camera disconnect
            stream.getVideoTracks()[0].onended = () => {
                alert('WARNING: Camera disconnected!');
                if (attemptId) {
                    api.post('/proctoring/warning', { attemptId, warningMessage: 'Camera disabled or disconnected by user.' }).catch(e=>console.log(e));
                }
            };
            // The videoRef will be populated later when the component renders the main UI
        } catch (err) {
            alert('Camera permission is required to take this exam.');
            throw new Error('Webcam access denied or unavailable.');
        }
    };

    // Attach webcam stream to video element when it becomes available
    useEffect(() => {
        if (examInfo && videoRef.current && streamRef.current) {
            if (videoRef.current.srcObject !== streamRef.current) {
                videoRef.current.srcObject = streamRef.current;
            }
        }
    }, [examInfo]);

    const stopWebcam = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
    };

    const sendSnapshot = async (id) => {
        if (!videoRef.current || !canvasRef.current) return;
        
        const video = videoRef.current;
        const canvas = canvasRef.current;
        
        // Draw video frame to canvas
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to base64 jpeg
        const base64Data = canvas.toDataURL('image/jpeg', 0.5); // 0.5 quality to save bandwidth
        
        try {
            await api.post('/proctoring/snapshot', { attemptId: id, snapshot: base64Data });
        } catch (err) {
            console.error('Failed to upload snapshot');
        }
    };

    const analyzeProctoring = async (id) => {
        if (!faceDetectionReady || !videoRef.current) return;
        
        try {
            const detections = await window.faceapi.detectAllFaces(videoRef.current, new window.faceapi.TinyFaceDetectorOptions());
            
            if (detections.length === 0) {
                api.post('/proctoring/warning', { attemptId: id, warningMessage: 'Suspicious Behavior: No face detected in frame.' }).catch(e=>console.log(e));
            } else if (detections.length > 1) {
                api.post('/proctoring/warning', { attemptId: id, warningMessage: 'Suspicious Behavior: Multiple faces detected!' }).catch(e=>console.log(e));
            }
        } catch (err) {
            console.error('Face detection error', err);
        }
    };

    const handleVisibilityChange = async () => {
        if (document.visibilityState === 'hidden' && attemptId) {
            // User switched tabs
            alert('WARNING: Tab switching detected. This activity has been logged.');
            try {
                await api.post('/proctoring/warning', { attemptId, warningMessage: 'Tab switch warning: Student switched tabs or minimized the browser.' });
            } catch (err) {}
        }
    };

    const handleOffline = () => {
        alert('ERROR: Internet connection lost. Please reconnect immediately to avoid submission failure.');
    };

    const preventCopy = (e) => {
        e.preventDefault();
        alert('Copy, paste, and right-click are disabled during the exam.');
    };

    const setupAntiCheat = () => {
        window.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('offline', handleOffline);
        document.addEventListener('copy', preventCopy);
        document.addEventListener('paste', preventCopy);
        document.addEventListener('contextmenu', preventCopy);
    };

    const handleOptionSelect = (qId, option) => {
        setAnswers(prev => ({ ...prev, [qId]: option }));
    };

    const submitExam = async (isAutoSubmit = false) => {
        if (!isAutoSubmit && !window.confirm('Are you sure you want to submit your exam now? You cannot change your answers after submission.')) {
            return;
        }

        setIsSubmitting(true);
        try {
            const formattedAnswers = Object.entries(answers).map(([qId, opt]) => ({ question_id: qId, selected_option: opt }));
            await api.post(`/student-exams/submit/${attemptId}`, { answers: formattedAnswers });
            
            stopWebcam();
            if (intervalRef.current) clearInterval(intervalRef.current);
            navigate('/result-waiting');
        } catch (err) {
            alert('Failed to submit exam');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!examInfo) {
        return <div className="container mt-4 text-center"><p>Initializing Proctoring Environment...</p></div>;
    }

    return (
        <div className="container mt-4" style={{ display: 'flex', gap: '2rem', userSelect: 'none' }}>
            {/* Main Exam Area */}
            <div style={{ flex: 1 }}>
                <div className="card mb-4" style={{ position: 'sticky', top: '80px', zIndex: 10 }}>
                    <div className="flex justify-between items-center">
                        <h2 className="mb-0">{examInfo.title}</h2>
                        <div className="flex items-center gap-2" style={{ background: timer < 300 ? '#fee2e2' : '#e0e7ff', color: timer < 300 ? 'var(--danger-color)' : 'var(--primary-color)', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', fontWeight: 600 }}>
                            <Clock size={20} />
                            {formatTime(timer)} Remaining
                        </div>
                    </div>
                </div>

                <div className="questions-list flex-col gap-6">
                    {questions.map((q, idx) => (
                        <div key={q.id} className="card">
                            <h3 className="text-lg mb-4" style={{ fontWeight: 500 }}>{idx + 1}. {q.question_text}</h3>
                            <div className="flex-col gap-3">
                                {['A', 'B', 'C', 'D'].map(opt => {
                                    const text = opt === 'A' ? q.option_a : opt === 'B' ? q.option_b : opt === 'C' ? q.option_c : q.option_d;
                                    const isSelected = answers[q.id] === opt;
                                    return (
                                        <div 
                                            key={opt}
                                            onClick={() => handleOptionSelect(q.id, opt)}
                                            style={{ 
                                                padding: '1rem', 
                                                border: `2px solid ${isSelected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                                                borderRadius: 'var(--radius-md)',
                                                cursor: 'pointer',
                                                background: isSelected ? '#eef2ff' : '#fff',
                                                transition: 'all 0.2s',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '1rem'
                                            }}
                                        >
                                            <div style={{ width: 24, height: 24, borderRadius: '50%', border: `2px solid ${isSelected ? 'var(--primary-color)' : '#9ca3af'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isSelected ? 'var(--primary-color)' : 'transparent' }}>
                                                {isSelected && <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#fff' }}></div>}
                                            </div>
                                            <span>{text}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="card mt-6 mb-12 text-center">
                    <button 
                        className="btn btn-primary btn-lg" 
                        onClick={() => window.confirm('Are you sure you want to submit your exam?') && submitExam()}
                        disabled={isSubmitting}
                        style={{ padding: '1rem 3rem', fontSize: '1.125rem' }}
                    >
                        {isSubmitting ? 'Submitting...' : 'Submit Exam'}
                    </button>
                </div>
            </div>

            {/* Sidebar Proctoring Area */}
            <div style={{ width: '300px' }}>
                <div className="card" style={{ position: 'sticky', top: '80px' }}>
                    <div className="flex items-center gap-2 mb-4 text-sm font-semibold" style={{ color: 'var(--danger-color)' }}>
                        <Video size={16} /> Live Proctoring Active
                    </div>
                    
                    <div style={{ background: '#000', borderRadius: 'var(--radius-md)', overflow: 'hidden', position: 'relative' }}>
                        <video 
                            ref={videoRef} 
                            autoPlay 
                            playsInline 
                            muted 
                            style={{ width: '100%', display: 'block', transform: 'scaleX(-1)' }} 
                        />
                        <div style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(239, 68, 68, 0.9)', color: 'white', fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff', animation: 'pulse 1.5s infinite' }}></div>
                            REC
                        </div>
                    </div>
                    
                    <p className="mt-4 text-xs text-muted" style={{ lineHeight: 1.5 }}>
                        Your microphone and camera are constantly being monitored. Do not leave the frame or switch away from this browser tab.
                    </p>

                    {/* Hidden canvas for taking snapshots */}
                    <canvas ref={canvasRef} style={{ display: 'none' }} />
                </div>
            </div>

            <style>{`
                @keyframes pulse {
                    0% { opacity: 1; }
                    50% { opacity: 0.5; }
                    100% { opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default ExamInterface;
