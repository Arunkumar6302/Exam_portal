import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import { Building2, Search, ArrowRight, PlayCircle, AlertTriangle } from 'lucide-react';

const StudentDashboard = () => {
    const [allOrgs, setAllOrgs] = useState([]);
    const [availableExams, setAvailableExams] = useState([]);
    const [history, setHistory] = useState([]);
    const [userOrgId, setUserOrgId] = useState(null);
    const [selectedOrgToJoin, setSelectedOrgToJoin] = useState('');
    const [activeTab, setActiveTab] = useState('available');
    const [isLoading, setIsLoading] = useState(false);
    
    const navigate = useNavigate();

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (user && user.organization_id) {
            setUserOrgId(user.organization_id);
            if (activeTab === 'active' || activeTab === 'upcoming') fetchAvailableExams();
            if (activeTab === 'completed') fetchHistory();
        } 
        // Always fetch orgs to map orgId to name
        fetchAllOrgs();
    }, [userOrgId, activeTab]);

    const fetchAllOrgs = async () => {
        try {
            const res = await api.get('/orgs');
            setAllOrgs(res.data);
            if (res.data.length > 0) setSelectedOrgToJoin(res.data[0].id);
        } catch (err) {
            console.error('Failed to fetch orgs', err);
        }
    };

    const fetchAvailableExams = async () => {
        setIsLoading(true);
        try {
            const res = await api.get('/student-exams/available');
            setAvailableExams(res.data);
        } catch (err) {
            console.error('Failed to fetch exams', err);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchHistory = async () => {
        setIsLoading(true);
        try {
            const res = await api.get('/student-exams/history');
            setHistory(res.data);
        } catch (err) {
            console.error('Failed to fetch history', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleJoinOrg = async (e) => {
        e.preventDefault();
        try {
            await api.post('/orgs/join', { organization_id: selectedOrgToJoin });
            
            // Update local storage
            const user = JSON.parse(localStorage.getItem('user'));
            user.organization_id = selectedOrgToJoin;
            localStorage.setItem('user', JSON.stringify(user));
            
            setUserOrgId(selectedOrgToJoin);
        } catch (err) {
            alert('Error joining organization');
        }
    };

    const startExam = async (exam) => {
        if(exam.scheduled_for && new Date(exam.scheduled_for) > new Date()) {
            alert(`This exam has not started yet. It is scheduled for ${new Date(exam.scheduled_for).toLocaleString()}.`);
            return;
        }
        if(window.confirm('Are you ready to start this exam? Your webcam will be activated and your session will be recorded.')){
           navigate(`/exam/${exam.id}`); 
        }
    };

    if (!userOrgId) {
        return (
            <div className="container mt-4">
                <h2>Welcome to ExamProctor</h2>
                <div className="card mt-4 max-w-lg mx-auto" style={{ maxWidth: '500px', margin: '0 auto' }}>
                    <div className="flex items-center gap-2 mb-4" style={{ color: 'var(--primary-color)' }}>
                        <Building2 size={24} />
                        <h3>Join an Organization</h3>
                    </div>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                        To see your available exams, you need to link your account with your institution or organization.
                    </p>
                    <form onSubmit={handleJoinOrg}>
                        <div className="form-group">
                            <label className="form-label">Select Organization</label>
                            <select 
                                className="form-input" 
                                value={selectedOrgToJoin} 
                                onChange={e => setSelectedOrgToJoin(e.target.value)}
                            >
                                {allOrgs.map(org => (
                                    <option key={org.id} value={org.id}>{org.name}</option>
                                ))}
                            </select>
                        </div>
                        <button type="submit" className="btn btn-primary w-full">Join Organization</button>
                    </form>
                </div>
            </div>
        );
    }

    const user = JSON.parse(localStorage.getItem('user'));
    const organizationName = allOrgs.find(org => org.id === user?.organization_id)?.name || 'our';
    
    const activeExamsFilter = availableExams.filter(e => !e.scheduled_for || new Date(e.scheduled_for) <= new Date());
    const upcomingExamsFilter = availableExams.filter(e => e.scheduled_for && new Date(e.scheduled_for) > new Date());

    return (
        <div className="container mt-4">
            <div className="mb-6 p-6" style={{ background: 'linear-gradient(135deg, var(--primary-color) 0%, #312e81 100%)', color: 'white', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)' }}>
                <h1 className="mb-2" style={{ color: 'white', margin: 0 }}>
                    Hello, {user?.username} 👋
                </h1>
                <p style={{ fontSize: '1.25rem', opacity: 0.9, margin: 0 }}>
                    Welcome to the {organizationName} Exam Portal.
                </p>
            </div>
            
            <div className="card">
                <div className="flex gap-4 mb-6" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', overflowX: 'auto' }}>
                    <button 
                        className={`text-lg transition-colors ${activeTab === 'active' ? 'font-bold' : ''}`}
                        style={{ color: activeTab === 'active' ? 'var(--primary-color)' : 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}
                        onClick={() => setActiveTab('active')}
                    >
                        Active Exams ({activeExamsFilter.length})
                    </button>
                    <button 
                        className={`text-lg transition-colors ${activeTab === 'upcoming' ? 'font-bold' : ''}`}
                        style={{ color: activeTab === 'upcoming' ? 'var(--primary-color)' : 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}
                        onClick={() => setActiveTab('upcoming')}
                    >
                        Upcoming Exams ({upcomingExamsFilter.length})
                    </button>
                    <button 
                        className={`text-lg transition-colors ${activeTab === 'completed' ? 'font-bold' : ''}`}
                        style={{ color: activeTab === 'completed' ? 'var(--primary-color)' : 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}
                        onClick={() => setActiveTab('completed')}
                    >
                        Completed / Results
                    </button>
                </div>

                {isLoading ? (
                    <div className="text-center p-8 text-muted">Loading...</div>
                ) : activeTab === 'active' ? (
                    activeExamsFilter.length === 0 ? (
                        <div className="text-center p-8" style={{ color: 'var(--text-muted)', background: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
                            <p>No active exams available.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                            {activeExamsFilter.map(exam => (
                                <div key={exam.id} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', background: '#fff', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                    <div>
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 style={{ color: 'var(--primary-color)', margin: 0 }}>{exam.title}</h3>
                                            <span style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', backgroundColor: '#dcfce7', color: '#166534' }}>
                                                Active
                                            </span>
                                        </div>
                                        <div className="text-sm mb-4" style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                            <div style={{ display: 'inline-block', width: 8, height: 8, background: '#10b981', borderRadius: '50%' }}></div>
                                            Duration: <strong>{exam.duration_minutes} Mins</strong>
                                        </div>
                                        <div className="text-xs mb-4" style={{ color: 'var(--danger-color)', background: '#fee2e2', padding: '0.5rem', borderRadius: '4px' }}>
                                            <AlertTriangle size={12} style={{ display: 'inline', marginRight: 4 }}/> 
                                            Requires Webcam & Activity Monitoring
                                        </div>
                                    </div>
                                    <button className="btn btn-primary w-full" onClick={() => startExam(exam)}>
                                        <PlayCircle size={18} /> Start Exam
                                    </button>
                                </div>
                            ))}
                        </div>
                    )
                ) : activeTab === 'upcoming' ? (
                    upcomingExamsFilter.length === 0 ? (
                        <div className="text-center p-8" style={{ color: 'var(--text-muted)', background: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
                            <p>No upcoming exams scheduled.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                            {upcomingExamsFilter.map(exam => (
                                <div key={exam.id} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', background: '#fff', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                    <div>
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 style={{ color: 'var(--primary-color)', margin: 0 }}>{exam.title}</h3>
                                            <span style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', backgroundColor: '#fef9c3', color: '#854d0e' }}>
                                                Upcoming
                                            </span>
                                        </div>
                                        <div className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                                            Duration: <strong>{exam.duration_minutes} Mins</strong><br/>
                                            <div style={{marginTop: '4px', color: 'var(--primary-color)'}}>Scheduled: <strong>{new Date(exam.scheduled_for).toLocaleString()}</strong></div>
                                        </div>
                                    </div>
                                    <button className="btn btn-primary w-full" onClick={() => startExam(exam)} style={{ opacity: 0.7, cursor: 'not-allowed' }}>
                                        <PlayCircle size={18} /> Scheduled
                                    </button>
                                </div>
                            ))}
                        </div>
                    )
                ) : (
                    history.length === 0 ? (
                        <div className="text-center p-8" style={{ color: 'var(--text-muted)', background: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
                            <p>You haven't completed any exams yet.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                            {history.map(attempt => (
                                <div key={attempt.attempt_id} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', background: '#fff', boxShadow: 'var(--shadow-sm)' }}>
                                    <h3 className="mb-2" style={{ color: 'var(--primary-color)' }}>{attempt.exam_title}</h3>
                                    <div className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                                        Completed on: {new Date(attempt.end_time).toLocaleDateString()}
                                    </div>
                                    
                                    <div style={{ background: attempt.is_published ? '#f0fdf4' : '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)', border: `1px solid ${attempt.is_published ? '#bbf7d0' : '#e2e8f0'}` }}>
                                        {!attempt.is_published ? (
                                            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                                                <strong>Result Pending</strong> – Waiting for Admin Review.
                                            </div>
                                        ) : (
                                            <div>
                                                <div style={{ marginBottom: '0.5rem', fontSize: '1.125rem' }}>
                                                    Score: <strong>{attempt.score}</strong> / {attempt.total_questions}
                                                </div>
                                                <div style={{ fontWeight: 'bold', color: attempt.pass_status === 'Pass' ? 'var(--success-color)' : 'var(--danger-color)' }}>
                                                    Status: {attempt.pass_status}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                )}
            </div>
        </div>
    );
};

export default StudentDashboard;
