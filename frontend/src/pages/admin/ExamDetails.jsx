import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api';
import { ArrowLeft, PlusCircle, HelpCircle, X, Camera, AlertTriangle } from 'lucide-react';

const ExamDetails = () => {
    const { examId } = useParams();
    const [questions, setQuestions] = useState([]);
    // Question Form State
    const [questionText, setQuestionText] = useState('');
    const [optA, setOptA] = useState('');
    const [optB, setOptB] = useState('');
    const [optC, setOptC] = useState('');
    const [optD, setOptD] = useState('');
    const [correctOpt, setCorrectOpt] = useState('A');

    // Results State
    const [activeTab, setActiveTab] = useState('questions');
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [editingResultId, setEditingResultId] = useState(null);
    const [editScore, setEditScore] = useState('');
    
    // Proctoring Modal State
    const [showProctorModal, setShowProctorModal] = useState(false);
    const [proctoringData, setProctoringData] = useState(null);

    useEffect(() => {
        if (activeTab === 'questions') {
            fetchQuestions();
        } else if (activeTab === 'results') {
            fetchResults();
        }
    }, [examId, activeTab]);

    const fetchQuestions = async () => {
        setIsLoading(true);
        try {
            const res = await api.get(`/exams/${examId}/questions`);
            setQuestions(res.data);
        } catch (err) {
            console.error('Failed to fetch questions', err);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchResults = async () => {
        setIsLoading(true);
        try {
            const res = await api.get(`/exams/${examId}/results`);
            setResults(res.data);
        } catch (err) {
            console.error('Failed to fetch results', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddQuestion = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/exams/${examId}/questions`, {
                question_text: questionText,
                option_a: optA,
                option_b: optB,
                option_c: optC,
                option_d: optD,
                correct_option: correctOpt
            });
            // Reset form
            setQuestionText('');
            setOptA('');
            setOptB('');
            setOptC('');
            setOptD('');
            setCorrectOpt('A');
            // Refresh 
            fetchQuestions();
        } catch (err) {
            alert('Failed to add question');
        }
    };

    const handleUpdateMarks = async (resultId, e) => {
        e.preventDefault();
        try {
            await api.put(`/exams/results/${resultId}`, { score: parseInt(editScore) });
            setEditingResultId(null);
            fetchResults();
        } catch (err) {
            alert('Failed to update marks');
        }
    };

    const handlePublishResults = async () => {
        if (!window.confirm('Are you sure you want to publish the results? Students will be able to see their marks.')) return;
        try {
            await api.put(`/exams/${examId}/results/publish`);
            fetchResults();
            alert('Results published successfully');
        } catch (err) {
            alert('Failed to publish results');
        }
    };

    const handleViewProctoring = async (attemptId) => {
        setShowProctorModal(true);
        setProctoringData(null);
        try {
            const res = await api.get(`/proctoring/attempt/${attemptId}`);
            setProctoringData(res.data);
        } catch (err) {
            console.error('Failed to load proctoring data', err);
            alert('Failed to load proctoring data');
            setShowProctorModal(false);
        }
    };

    return (
        <div className="container mt-4">
            <Link to="/admin" className="btn btn-outline mb-4" style={{ display: 'inline-flex', padding: '0.5rem 1rem' }}>
                <ArrowLeft size={18} /> Back to Dashboard
            </Link>

            <div className="card mb-6 p-0 flex gap-4" style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottom: '1px solid var(--border-color)', padding: '1rem' }}>
                <button 
                    className={`text-lg transition-colors ${activeTab === 'questions' ? 'font-bold' : ''}`}
                    style={{ color: activeTab === 'questions' ? 'var(--primary-color)' : 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                    onClick={() => setActiveTab('questions')}
                >
                    Manage Questions
                </button>
                <button 
                    className={`text-lg transition-colors ${activeTab === 'results' ? 'font-bold' : ''}`}
                    style={{ color: activeTab === 'results' ? 'var(--primary-color)' : 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                    onClick={() => setActiveTab('results')}
                >
                    Marks & Results
                </button>
            </div>

            {isLoading ? (
                <div className="text-center p-8 text-muted">Loading...</div>
            ) : activeTab === 'questions' ? (
                <>
                    <div className="card mb-6">
                <div className="flex items-center gap-2 mb-4">
                    <HelpCircle size={24} color="var(--primary-color)" />
                    <h2 style={{ marginBottom: 0 }}>Add New Question</h2>
                </div>
                
                <form onSubmit={handleAddQuestion}>
                    <div className="form-group">
                        <label className="form-label">Question Text</label>
                        <textarea 
                            className="form-input" 
                            rows="3"
                            value={questionText}
                            onChange={e => setQuestionText(e.target.value)}
                            required
                        ></textarea>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                        <div>
                            <label className="form-label">Option A</label>
                            <input type="text" className="form-input" value={optA} onChange={e => setOptA(e.target.value)} required />
                        </div>
                        <div>
                            <label className="form-label">Option B</label>
                            <input type="text" className="form-input" value={optB} onChange={e => setOptB(e.target.value)} required />
                        </div>
                        <div>
                            <label className="form-label">Option C</label>
                            <input type="text" className="form-input" value={optC} onChange={e => setOptC(e.target.value)} required />
                        </div>
                        <div>
                            <label className="form-label">Option D</label>
                            <input type="text" className="form-input" value={optD} onChange={e => setOptD(e.target.value)} required />
                        </div>
                    </div>

                    <div className="form-group" style={{ maxWidth: '200px' }}>
                        <label className="form-label">Correct Option</label>
                        <select className="form-input" value={correctOpt} onChange={e => setCorrectOpt(e.target.value)}>
                            <option value="A">A</option>
                            <option value="B">B</option>
                            <option value="C">C</option>
                            <option value="D">D</option>
                        </select>
                    </div>

                    <button type="submit" className="btn btn-primary">
                        <PlusCircle size={18} /> Add Question
                    </button>
                </form>
            </div>

            <div className="card">
                <h2 className="mb-4">Current Questions ({questions.length})</h2>
                <div className="flex-col gap-4">
                    {questions.map((q, idx) => (
                        <div key={q.id} style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', background: '#f9fafb', marginBottom: '1rem' }}>
                            <div className="font-semibold mb-2">Q{idx + 1}. {q.question_text}</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.875rem' }}>
                                <div style={{ color: q.correct_option === 'A' ? 'var(--success-color)' : 'inherit', fontWeight: q.correct_option === 'A' ? 600 : 400 }}>A) {q.option_a}</div>
                                <div style={{ color: q.correct_option === 'B' ? 'var(--success-color)' : 'inherit', fontWeight: q.correct_option === 'B' ? 600 : 400 }}>B) {q.option_b}</div>
                                <div style={{ color: q.correct_option === 'C' ? 'var(--success-color)' : 'inherit', fontWeight: q.correct_option === 'C' ? 600 : 400 }}>C) {q.option_c}</div>
                                <div style={{ color: q.correct_option === 'D' ? 'var(--success-color)' : 'inherit', fontWeight: q.correct_option === 'D' ? 600 : 400 }}>D) {q.option_d}</div>
                            </div>
                        </div>
                    ))}
                    {questions.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No questions added yet.</p>}
                </div>
            </div>
            </>
            ) : (
                <div className="card">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="mb-0">Student Attempts</h2>
                        <button className="btn btn-primary" onClick={handlePublishResults}>
                            Publish All Results
                        </button>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                                    <th style={{ padding: '0.75rem 1rem' }}>Student</th>
                                    <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                                    <th style={{ padding: '0.75rem 1rem' }}>Warnings</th>
                                    <th style={{ padding: '0.75rem 1rem' }}>Score</th>
                                    <th style={{ padding: '0.75rem 1rem' }}>Result</th>
                                    <th style={{ padding: '0.75rem 1rem' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {results.length === 0 && (
                                    <tr><td colSpan="6" className="text-center p-4 text-muted">No attempts found for this exam.</td></tr>
                                )}
                                {results.map(r => (
                                    <tr key={r.attempt_id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '1rem' }} className="font-semibold">{r.student_name}</td>
                                        <td style={{ padding: '1rem' }}>
                                            <span style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', backgroundColor: r.exam_status === 'Completed' ? '#dcfce7' : '#fef9c3', color: r.exam_status === 'Completed' ? '#166534' : '#854d0e' }}>
                                                {r.exam_status}
                                            </span>
                                            {r.is_published && <span style={{ marginLeft: 6, fontSize: '0.75rem', color: 'var(--primary-color)' }}>(Published)</span>}
                                        </td>
                                        <td style={{ padding: '1rem', color: r.warnings > 0 ? 'var(--danger-color)' : 'var(--text-muted)' }}>
                                            {r.warnings > 0 ? `${r.warnings} Warnings` : 'Clean'}
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            {editingResultId === r.result_id ? (
                                                <form onSubmit={(e) => handleUpdateMarks(r.result_id, e)} className="flex gap-2">
                                                    <input type="number" className="form-input p-1 w-16" value={editScore} onChange={e => setEditScore(e.target.value)} required min="0" max={r.total_marks} />
                                                    <span className="mt-2">/ {r.total_marks}</span>
                                                    <button type="submit" className="btn btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>Save</button>
                                                    <button type="button" className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => setEditingResultId(null)}>Cancel</button>
                                                </form>
                                            ) : (
                                                r.result_id ? `${r.score} / ${r.total_marks}` : 'N/A'
                                            )}
                                        </td>
                                        <td style={{ padding: '1rem', fontWeight: 'bold', color: r.pass_status === 'Pass' ? 'var(--success-color)' : (r.pass_status === 'Fail' ? 'var(--danger-color)' : 'inherit') }}>
                                            {r.result_id ? r.pass_status : '-'}
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <div className="flex gap-2">
                                                {r.result_id && editingResultId !== r.result_id && (
                                                    <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => { setEditingResultId(r.result_id); setEditScore(r.score); }}>
                                                        Edit Marks
                                                    </button>
                                                )}
                                                <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', color: '#4f46e5', borderColor: '#4f46e5' }} onClick={() => handleViewProctoring(r.attempt_id)}>
                                                    View Logs
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showProctorModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
                        <button 
                            className="btn btn-outline" 
                            style={{ position: 'absolute', top: '1rem', right: '1rem', padding: '0.5rem', border: 'none' }} 
                            onClick={() => setShowProctorModal(false)}
                        >
                            <X size={24} />
                        </button>
                        <h2 className="mb-4">Proctoring Summary</h2>
                        {!proctoringData ? (
                            <div className="text-center p-8 text-muted">Loading logs...</div>
                        ) : (
                            <div>
                                <div className="mb-4 p-4" style={{ backgroundColor: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
                                    <p className="mb-1"><strong>Student:</strong> {proctoringData.attempt.username}</p>
                                    <p className="mb-0"><strong>Total Logs:</strong> {proctoringData.logs.length}</p>
                                </div>
                                <h3 className="mb-4 text-lg">Activity Timeline</h3>
                                {proctoringData.logs.length === 0 ? (
                                    <p className="text-muted">No proctoring logs recorded for this attempt.</p>
                                ) : (
                                    <div className="flex-col gap-4">
                                        {proctoringData.logs.map(log => (
                                            <div key={log.id} style={{ padding: '1rem', borderLeft: `4px solid ${log.log_type === 'warning' ? 'var(--danger-color)' : 'var(--primary-color)'}`, background: '#f9fafb', borderRadius: '4px' }}>
                                                <div className="flex justify-between mb-2">
                                                    <strong style={{ color: log.log_type === 'warning' ? 'var(--danger-color)' : 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                        {log.log_type === 'warning' ? <AlertTriangle size={16} /> : <Camera size={16} />} 
                                                        {log.log_type.toUpperCase()}
                                                    </strong>
                                                    <span className="text-muted text-sm">{new Date(log.created_at).toLocaleString()}</span>
                                                </div>
                                                {log.log_type === 'warning' ? (
                                                    <p className="mb-0 text-sm">{log.log_data}</p>
                                                ) : (
                                                    <img src={log.log_data} alt="Snapshot" style={{ width: '200px', borderRadius: '8px', border: '1px solid #ccc' }} />
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ExamDetails;
