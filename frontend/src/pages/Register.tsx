import React, { useState } from 'react';
import api, { getApiErrorMessage } from '../api';
import { useNavigate } from 'react-router-dom';

type RegisterProps = {
  setUser: (token: string | null) => void;
};

function Register({ setUser }: RegisterProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await api.post<{ token: string; email: string; role: string }>('/auth/register', { email, password });
      const token = response.data.token;
      localStorage.setItem('token', token);
      localStorage.setItem('userEmail', response.data.email);
      localStorage.setItem('userRole', response.data.role);
      setUser(token);
      navigate('/dashboard');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Não foi possível criar a conta.'));
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
      <div className="auth-icon" aria-hidden="true">🏋️</div>
      <h2>Criar conta</h2>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="register-email">E-mail</label>
          <input id="register-email" autoComplete="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="register-password">Senha (mínimo de 6 caracteres)</label>
          <input id="register-password" autoComplete="new-password" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button className="button button-primary" type="submit">Criar conta</button>
      </form>
      </section>
    </main>
  );
}

export default Register;
