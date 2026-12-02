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
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="app-shell">
      {serverStarting && (
        <div
          className="server-banner"
        >
          <span className="server-spinner" aria-hidden="true" />
          O servidor está iniciando. O primeiro acesso pode levar até 50 segundos.
        </div>
      )}

      <nav className="app-nav">
        <Link className="app-brand" to="/">🏋️ Gym Management</Link>
        {user ? (
          <>
            <Link className="app-nav-link" to="/dashboard">Painel</Link>
            <button className="app-nav-link app-logout" onClick={handleLogout}>Sair</button>
          </>
        ) : (
          <>
            <Link className="app-nav-link" to="/login">Entrar</Link>
            <Link className="app-nav-link" to="/register">Criar conta</Link>
          </>
        )}
      </nav>
      <Routes>
        <Route path="/" element={user ? <Dashboard /> : <div className="welcome-panel"><p className="eyebrow">GESTÃO SIMPLES DA SUA ACADEMIA</p><h1>Treinos e matrículas, em um só lugar.</h1><p className="muted">Acesse sua conta para acompanhar os alunos, treinos disponíveis e matrículas.</p><Link className="button button-primary" to="/login">Acessar painel</Link></div>} />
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
