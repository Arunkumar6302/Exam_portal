import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api';
import { ArrowLeft, Activity, Image as ImageIcon, AlertTriangle, Video, ArrowRight } from 'lucide-react';
import { io } from 'socket.io-client';
import Peer from 'peerjs';

// Subcomponent to handle individual WebRTC streams in the grid
const GridVideoFeed = ({ peerId }) => {
    const videoRef = useRef(null);
    const peerInstanceRef = useRef(null);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        if (!peerId) return;

        const peer = new Peer();
        peerInstanceRef.current = peer;

        peer.on('open', () => {
            console.log(`[GridVideoFeed] Peer connected. Calling student peer: ${peerId}`);
            // Create a dummy canvas stream to initiate the call properly
            const canvas = document.createElement('canvas');
            canvas.width = 1; canvas.height = 1;
            const dummyStream = canvas.captureStream(1); // 1 fps
            
            const call = peer.call(peerId, dummyStream);
            
            call.on('stream', (remoteStream) => {
                console.log(`[GridVideoFeed] Received stream from ${peerId}`, remoteStream.getTracks());
                setIsConnected(true);
                if (videoRef.current) {
                    videoRef.current.srcObject = remoteStream;
                    // Force play in case autoplay gets blocked
                    videoRef.current.play().catch(e => console.error("Video play blocked:", e));
                }
            });

            call.on('close', () => {
                console.log(`[GridVideoFeed] Call closed for ${peerId}`);
                setIsConnected(false);
            });
            call.on('error', (err) => {
                console.error(`[GridVideoFeed] Call error for ${peerId}:`, err);
                setIsConnected(false);
            });
        });

        // Peer-level errors
        peer.on('error', (err) => {
            console.error(`[GridVideoFeed] PeerJS Error for ${peerId}:`, err);
            setIsConnected(false);
        });

        return () => {
            if (peerInstanceRef.current) {
                peerInstanceRef.current.destroy();
            }
        };
    }, [peerId]);

    return (
        <div style={{ width: '100%', height: '180px', background: '#000', borderRadius: '4px', position: 'relative', overflow: 'hidden', marginBottom: '1rem' }}>
            <video 
                ref={videoRef}
                autoPlay={true}
                playsInline={true}
                muted={true}
                controls={false}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: isConnected ? 'block' : 'none' }} 
            />
            {!isConnected && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: '0.8rem', background: '#1f2937' }}>
                    {peerId ? 'Connecting to camera...' : 'No camera ID (Snapshot only)'}
                </div>
            )}
            {isConnected && (
                <div style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(220, 38, 38, 0.8)', color: 'white', fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff', animation: 'pulse 1.5s infinite' }}></div>
                    LIVE
                </div>
            )}
        </div>
    );
};

const LiveMonitoring = () => {
    const { attemptId } = useParams(); // 'all' or specific attempt id
    const [activeAttempts, setActiveAttempts] = useState([]);
    const [selectedAttempt, setSelectedAttempt] = useState(null);
    const [attemptLogs, setAttemptLogs] = useState([]);
    
    // WebRTC Real-time Video
    const videoRef = useRef(null);
    const peerRef = useRef(null);
    const [isVideoConnected, setIsVideoConnected] = useState(false);

    useEffect(() => {
        // Socket Connection
        const socket = io('http://localhost:5000');
        socket.emit('joinAdmin');

        socket.on('newProctoringLog', (log) => {
            // Update attemptLogs if we are viewing a specific student
            if (attemptId && attemptId !== 'all') {
                if (log.attempt_id.toString() === attemptId.toString()) {
                    setAttemptLogs(prev => [log, ...prev]);
                }
            }
        });

        if (!attemptId || attemptId === 'all') {
            fetchActiveAttempts();
            const interval = setInterval(fetchActiveAttempts, 10000); // Polling for new attempts
            return () => {
                clearInterval(interval);
                socket.disconnect();
                if (peerRef.current) peerRef.current.destroy();
            };
        } else {
            fetchAttemptDetails(attemptId);
            return () => {
                socket.disconnect();
                if (peerRef.current) peerRef.current.destroy();
            };
        }
    }, [attemptId]);

    const fetchActiveAttempts = async () => {
        try {
            const res = await api.get('/proctoring/active');
            console.log("FETCHED ACTIVE ATTEMPTS API RESPONSE:", res.data);
            
            // Ensure data is an array before setting
            if (Array.isArray(res.data)) {
                // Filter out any null elements just in case
                setActiveAttempts(res.data.filter(a => a != null));
            } else {
                setActiveAttempts([]);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchAttemptDetails = async (id) => {
        try {
            const res = await api.get(`/proctoring/attempt/${id}`);
            setSelectedAttempt(res.data.attempt);
            setAttemptLogs(res.data.logs);
            
            // Initiate WebRTC Call if student has a peer_id registered
            if (res.data.attempt.peer_id) {
                initiateLiveVideoCall(res.data.attempt.peer_id);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const initiateLiveVideoCall = (studentPeerId) => {
        // Destroy existing peer if any
        if (peerRef.current) peerRef.current.destroy();
        
        const peer = new Peer();
        peerRef.current = peer;

        peer.on('open', () => {
            console.log(`[FullVideoFeed] Peer connected. Calling student peer: ${studentPeerId}`);
            // Call the student using a dummy stream to ensure the connection negotiates
            const canvas = document.createElement('canvas');
            canvas.width = 1; canvas.height = 1;
            const dummyStream = canvas.captureStream(1);

            const call = peer.call(studentPeerId, dummyStream); 
            
            call.on('stream', (remoteStream) => {
                console.log(`[FullVideoFeed] Received stream from ${studentPeerId}`, remoteStream.getTracks());
                // When we receive the student's video stream
                setIsVideoConnected(true);
                if (videoRef.current) {
                    videoRef.current.srcObject = remoteStream;
                    videoRef.current.play().catch(e => console.error("Video play blocked:", e));
                }
            });

            call.on('close', () => {
                console.log(`[FullVideoFeed] Call closed for ${studentPeerId}`);
                setIsVideoConnected(false);
            });
            
            call.on('error', (err) => {
                console.error(`[FullVideoFeed] Call error for ${studentPeerId}:`, err);
                setIsVideoConnected(false);
            });
        });

        peer.on('error', (err) => {
            console.error(`[FullVideoFeed] PeerJS Error for ${studentPeerId}:`, err);
            setIsVideoConnected(false);
        });
    };

    if (attemptId && attemptId !== 'all') {
        const snapshots = attemptLogs.filter(l => l.log_type === 'snapshot');
        const warnings = attemptLogs.filter(l => l.log_type === 'warning');

        return (
            <div className="container mt-4">
                <Link to="/admin/monitor/all" className="btn btn-outline mb-4">
                    <ArrowLeft size={18} /> Back to Live Students
                </Link>
                {selectedAttempt && (
                    <div className="flex justify-between items-center mb-6">
                        <h2>Monitoring: {selectedAttempt.username}</h2>
                        <span className="badge badge-success">Live via Proctoring DB</span>
                    </div>
                )}
                
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 300px', gap: '2rem' }}>
                    <div>
                        {/* LIVE VIDEO FEED */}
                        <div className="card mb-4" style={{ overflow: 'hidden', padding: 0 }}>
                            <div style={{ padding: '1rem', background: '#111827', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h3 className="flex items-center gap-2 mb-0 text-white" style={{ margin: 0 }}>
                                    <Video size={20} color="var(--success-color)" /> Live WebRTC Video Feed
                                </h3>
                                {isVideoConnected ? (
                                    <span className="badge badge-success" style={{ animation: 'pulse 1.5s infinite' }}>● Live</span>
                                ) : (
                                    <span className="badge badge-warning">Connecting...</span>
                                )}
                            </div>
                            
                            <div style={{ background: '#000', height: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <video 
                                    ref={videoRef}
                                    autoPlay 
                                    playsInline 
                                    controls={false}
                                    muted={false} // Allow admin to hear student
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: isVideoConnected ? 'block' : 'none' }} 
                                />
                                {!isVideoConnected && (
                                    <div style={{ color: '#6b7280' }}>Waiting for student video stream...</div>
                                )}
                            </div>
                        </div>

                        {/* HISTORICAL SNAPSHOTS */}
                        <div className="card">
                            <h3 className="flex items-center gap-2 mb-4 text-sm text-muted">
                                <ImageIcon size={16} /> Latest Interval Snapshots (Fallback)
                            </h3>
                            
                            <div className="flex gap-2" style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
                                {snapshots.length === 0 ? (
                                    <div className="text-sm text-muted">No periodic snapshots received yet.</div>
                                ) : (
                                    snapshots.slice(0, 5).map(s => (
                                        <img key={s.id} src={s.log_data} alt="history" style={{ width: '120px', height: '90px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #d1d5db' }} />
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    <div>
                        <div className="card h-full">
                            <h3 className="flex items-center gap-2 mb-4" style={{ color: 'var(--danger-color)' }}>
                                <AlertTriangle size={20} /> Warnings ({warnings.length})
                            </h3>
                            <div className="flex-col gap-2">
                                {warnings.length === 0 ? (
                                    <div className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>No suspicious activity detected.</div>
                                ) : (
                                    warnings.map(w => (
                                        <div key={w.id} style={{ background: '#fee2e2', padding: '0.75rem', borderRadius: 'var(--radius-md)', fontSize: '0.875rem' }}>
                                            <div className="font-semibold text-danger">{w.log_data}</div>
                                            <div className="text-xs text-muted">{new Date(w.created_at).toLocaleTimeString()}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Grid of all active standard attempts
    return (
        <div className="container mt-4">
            <Link to="/admin" className="btn btn-outline mb-4">
                <ArrowLeft size={18} /> Back to Dashboard
            </Link>

            <div className="flex items-center gap-2 mb-6">
                <Activity size={24} color="var(--success-color)" />
                <h1 className="mb-0">Active Exams Monitoring</h1>
            </div>

            <div className="exams-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                {activeAttempts.map(attempt => {
                    if (!attempt || !attempt.attempt_id) return null;
                    return (
                        <div key={attempt.attempt_id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="mb-0 text-lg" style={{ fontWeight: 600 }}>{attempt.username || 'Unknown Student'}</h3>
                                <span className="badge badge-warning" style={{ fontSize: '0.7rem', display: 'flex', alignItems: 'center' }}><span style={{width: 8, height: 8, background: 'orange', borderRadius: '50%', marginRight: 4}}></span> Live</span>
                            </div>
                            <div className="text-sm text-muted mb-2">
                                <strong>{attempt.org_name || 'N/A'}</strong>
                            </div>
                            <div className="text-sm text-muted mb-4">
                                Exam: <strong>{attempt.exam_title || 'N/A'}</strong><br/>
                                Started: {attempt.start_time ? new Date(attempt.start_time).toLocaleTimeString() : 'N/A'}
                            </div>
                            
                            <GridVideoFeed peerId={attempt.peer_id} />
                            
                            <div style={{ marginTop: 'auto' }}>
                                <Link to={`/admin/monitor/${attempt.attempt_id}`} className="btn btn-primary w-full h-full" style={{ padding: '0.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                                    View Full Assessment <ArrowRight size={16} />
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </div>

            {activeAttempts.length === 0 && (
                <div className="card text-center flex-col items-center justify-center p-8">
                    <ImageIcon size={48} color="var(--text-muted)" className="mb-4" />
                    <h3 style={{ color: 'var(--text-muted)' }}>No students are currently taking an exam</h3>
                    <p style={{ color: 'var(--text-muted)' }}>Wait for students to start an attempt to see their live stream here.</p>
                </div>
            )}
        </div>
    );
};

export default LiveMonitoring;
