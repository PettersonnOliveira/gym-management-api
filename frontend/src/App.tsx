import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { API_BASE } from './api';

function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<string | null>(localStorage.getItem('token'));
  const [serverStarting, setServerStarting] = useState(false);

  useEffect(() => {
    let aborted = false;

    const bannerTimeout = setTimeout(() => {
      if (!aborted) {
        setServerStarting(true);
      }
    }, 2500);

    fetch(`${API_BASE || ''}/health`)
      .then(() => {
        if (!aborted) {
          clearTimeout(bannerTimeout);
          setServerStarting(false);
        }
      })
      .catch(() => {
        if (!aborted) {
          clearTimeout(bannerTimeout);
          setServerStarting(true);
        }
      });

    return () => {
      aborted = true;
      clearTimeout(bannerTimeout);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/login');
  };

  return (
    <div>
      {serverStarting && (
        <div
          style={{
            background: '#fff3cd',
            color: '#856404',
            padding: '0.75rem 1rem',
            textAlign: 'center',
            fontSize: '0.9rem',
            borderBottom: '1px solid #ffeeba',
          }}
        >
          ⏳ O servidor está iniciando. O primeiro acesso pode levar até 50 segundos.
        </div>
      )}

      <nav style={{ padding: '1rem', borderBottom: '1px solid #ccc' }}>
        <Link to="/" style={{ marginRight: '1rem' }}>Home</Link>
        {user ? (
          <>
            <Link to="/dashboard" style={{ marginRight: '1rem' }}>Dashboard</Link>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" style={{ marginRight: '1rem' }}>Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </nav>
      <Routes>
        <Route path="/" element={<h2>Welcome to Gym Management</h2>} />
        <Route path="/register" element={<Register setUser={setUser} />} />
        <Route path="/login" element={<Login setUser={setUser} />} />
        <Route
          path="/dashboard"
          element={user ? <Dashboard /> : <Login setUser={setUser} />}
        />
      </Routes>
    </div>
  );
}

export default App;
