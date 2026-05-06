import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api';
import { Building2, FileText, Plus, ArrowRight, Eye } from 'lucide-react';

const AdminDashboard = () => {
    const [orgs, setOrgs] = useState([]);
    const [newOrgName, setNewOrgName] = useState('');
    
    // Using a map to store exams by orgId
    const [examsByOrg, setExamsByOrg] = useState({});
    
    // Exam create form state
    const [showExamFormFor, setShowExamFormFor] = useState(null);
    const [examTitle, setExamTitle] = useState('');
    const [examDuration, setExamDuration] = useState('60');
    const [examScheduledFor, setExamScheduledFor] = useState('');

    const navigate = useNavigate();

    useEffect(() => {
        fetchOrgs();
    }, []);

    const fetchOrgs = async () => {
        try {
            const res = await api.get('/orgs/admin');
            setOrgs(res.data);
            res.data.forEach(org => fetchExams(org.id));
        } catch (err) {
            console.error('Failed to fetch orgs', err);
        }
    };

    const fetchExams = async (orgId) => {
        try {
            const res = await api.get(`/exams/org/${orgId}`);
            setExamsByOrg(prev => ({ ...prev, [orgId]: res.data }));
        } catch (err) {
            console.error('Failed to fetch exams for org', orgId, err);
        }
    };

    const handleCreateOrg = async (e) => {
        e.preventDefault();
        try {
            await api.post('/orgs', { name: newOrgName });
            setNewOrgName('');
            fetchOrgs();
        } catch (err) {
            alert('Error creating organization');
        }
    };

    const handleCreateExam = async (e, orgId) => {
        e.preventDefault();
        try {
            await api.post('/exams', { 
                title: examTitle, 
                duration_minutes: parseInt(examDuration), 
                organization_id: orgId,
                scheduled_for: examScheduledFor || null
            });
            setExamTitle('');
            setExamDuration('60');
            setExamScheduledFor('');
            setShowExamFormFor(null);
            fetchExams(orgId);
        } catch (err) {
            alert('Error creating exam');
        }
    };

    return (
        <div className="container mt-4">
            <div className="flex justify-between items-center mb-6">
                <h1>Admin Dashboard</h1>
                <Link to="/admin/monitor/all" className="btn btn-primary" style={{ background: 'var(--success-color)' }}>
                    <Eye size={18} /> Live Monitoring Area
                </Link>
            </div>

            <div className="card mb-6">
                <h2>Create Organization</h2>
                <form onSubmit={handleCreateOrg} className="flex gap-4 items-end">
                    <div className="form-group w-full mb-0">
                        <label className="form-label">Organization Name</label>
                        <input 
                            type="text" 
                            className="form-input" 
                            value={newOrgName}
                            onChange={e => setNewOrgName(e.target.value)}
                            placeholder="e.g. Acme University"
                            required
                        />
                    </div>
                    <button type="submit" className="btn btn-primary h-full">
                        <Plus size={18} /> Add
                    </button>
                </form>
            </div>

            <div className="flex-col gap-4">
                {orgs.map(org => (
                    <div key={org.id} className="card">
                        <div className="flex justify-between items-center mb-4" style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                            <div className="flex items-center gap-2">
                                <span style={{ padding: '0.5rem', background: '#e0e7ff', color: '#4f46e5', borderRadius: '50%' }}>
                                    <Building2 size={24} />
                                </span>
                                <h3>{org.name}</h3>
                            </div>
                            <button className="btn btn-outline" onClick={() => setShowExamFormFor(showExamFormFor === org.id ? null : org.id)}>
                                <Plus size={16} /> New Exam
                            </button>
                        </div>

                        {showExamFormFor === org.id && (
                            <form onSubmit={(e) => handleCreateExam(e, org.id)} className="flex gap-4 items-end mb-4 p-4" style={{ backgroundColor: '#f8fafc', borderRadius: 'var(--radius-md)', flexWrap: 'wrap' }}>
                                <div className="form-group w-full mb-0" style={{flex: 1, minWidth: '200px'}}>
                                    <label className="form-label text-sm">Exam Title</label>
                                    <input type="text" className="form-input" value={examTitle} onChange={e => setExamTitle(e.target.value)} required placeholder="Midterm Math 101" />
                                </div>
                                <div className="form-group mb-0" style={{ width: '120px' }}>
                                    <label className="form-label text-sm">Duration (min)</label>
                                    <input type="number" className="form-input" value={examDuration} onChange={e => setExamDuration(e.target.value)} required min="1" />
                                </div>
                                <div className="form-group mb-0" style={{ width: '200px' }}>
                                    <label className="form-label text-sm">Scheduled Date (Optional)</label>
                                    <input type="datetime-local" className="form-input" value={examScheduledFor} onChange={e => setExamScheduledFor(e.target.value)} />
                                </div>
                                <button type="submit" className="btn btn-primary">Save</button>
                            </form>
                        )}

                        <div className="exams-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                            {examsByOrg[org.id]?.map(exam => (
                                <div key={exam.id} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1rem', background: '#f8fafc' }}>
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-2 font-semibold">
                                            <FileText size={18} color="var(--primary-color)"/>
                                            <span>{exam.title}</span>
                                        </div>
                                        <span style={{ 
                                            padding: '0.25rem 0.5rem', 
                                            borderRadius: '4px', 
                                            fontSize: '0.75rem', 
                                            fontWeight: 'bold', 
                                            backgroundColor: (exam.scheduled_for && new Date(exam.scheduled_for) > new Date()) ? '#fef9c3' : '#dcfce7', 
                                            color: (exam.scheduled_for && new Date(exam.scheduled_for) > new Date()) ? '#854d0e' : '#166534' 
                                        }}>
                                            {(exam.scheduled_for && new Date(exam.scheduled_for) > new Date()) ? 'Upcoming' : 'Active'}
                                        </span>
                                    </div>
                                    <div className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                                        Duration: {exam.duration_minutes} mins <br/>
                                        {exam.scheduled_for && <span style={{color: 'var(--primary-color)'}}>Scheduled: {new Date(exam.scheduled_for).toLocaleString()}</span>}
                                    </div>
                                    <Link to={`/admin/exam/${exam.id}`} className="btn btn-outline w-full" style={{ fontSize: '0.875rem', padding: '0.5rem' }}>
                                        Manage Questions <ArrowRight size={14} />
                                    </Link>
                                </div>
                            ))}
                            {examsByOrg[org.id]?.length === 0 && (
                                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', padding: '1rem' }}>No exams created yet.</div>
                            )}
                        </div>
                    </div>
                ))}
                {orgs.length === 0 && (
                    <div className="text-center p-8" style={{ color: 'var(--text-muted)' }}>
                        You haven't created any organizations yet. Use the form above to get started.
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;
