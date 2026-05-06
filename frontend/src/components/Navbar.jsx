import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, LogOut, User } from 'lucide-react';

const Navbar = () => {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    
    // Parse user safely
    let user = null;
    try {
        user = JSON.parse(localStorage.getItem('user'));
    } catch (e) { }

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('user');
        navigate('/login');
    };

    if (!token) return null; // Don't show navbar if not logged in

    return (
        <nav className="navbar">
            <div className="container navbar-inner">
                <Link to={role === 'admin' ? '/admin' : '/student'} className="navbar-brand">
                    <ShieldAlert size={28} />
                    <span>ExamProctor</span>
                </Link>
                <div className="flex items-center gap-6">
                    {role === 'admin' && (
                        <div className="flex gap-4 font-semibold text-sm">
                            <Link to="/admin" style={{ color: 'var(--text-color)', textDecoration: 'none' }}>Dashboard</Link>
                            <Link to="/admin/monitor/all" style={{ color: 'var(--success-color)', textDecoration: 'none' }}>Live Monitoring</Link>
                        </div>
                    )}
                    <div className="flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                        <User size={18} />
                        <span style={{ fontWeight: 500 }}>{user?.username} ({role})</span>
                    </div>
                    <button onClick={handleLogout} className="btn" style={{ padding: '0.5rem', background: '#fee2e2', color: '#dc2626' }} title="Logout">
                        <LogOut size={18} />
                    </button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
