import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, ArrowRight } from 'lucide-react';

const ResultWaiting = () => {
    const navigate = useNavigate();

    return (
        <div className="container mt-4 text-center">
            <div className="card" style={{ maxWidth: 600, margin: '0 auto', padding: '3rem 2rem' }}>
                <CheckCircle size={64} color="var(--success-color)" style={{ margin: '0 auto 1.5rem auto' }} />
                <h1 className="mb-4">Your exam has been completed successfully.</h1>
                <p className="mb-6 text-muted" style={{ fontSize: '1.25rem' }}>
                    Your exam has been submitted.<br/>
                    Please return to the dashboard and wait for the results.
                </p>
                <button className="btn btn-primary" onClick={() => navigate('/student')}>
                    Back to Dashboard <ArrowRight size={18} style={{ marginLeft: '0.5rem' }}/>
                </button>
            </div>
        </div>
    );
};

export default ResultWaiting;
